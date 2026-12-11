# Controller APIs

> **Remember:** Controller APIs group related endpoints into classes marked `[ApiController]` that inherit **`ControllerBase`**. Attributes define routes, model binding fills parameters, and `ActionResult<T>` lets you return data or status codes.

## Setup

```csharp
builder.Services.AddControllers();
var app = builder.Build();
app.MapControllers();
```

## A controller

```csharp
[ApiController]
[Route("api/[controller]")]          // → /api/products
public class ProductsController(IProductService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ProductDto>>> GetAll()
        => Ok(await service.GetAllAsync());

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProductDto>> Get(int id)
    {
        var product = await service.GetAsync(id);
        return product is null ? NotFound() : Ok(product);
    }

    [HttpPost]
    public async Task<ActionResult<ProductDto>> Create(CreateProductDto dto)
    {
        var created = await service.CreateAsync(dto);
        return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
    }
}
```

`[ApiController]` gives you: automatic **400** responses for invalid models, binding inference (`[FromBody]` for complex types), and problem-details error responses.

## Attribute routing

```csharp
[Route("api/orders")]
public class OrdersController : ControllerBase
{
    [HttpGet]                         // GET  /api/orders
    [HttpGet("{id:int}")]             // GET  /api/orders/5
    [HttpGet("{id:int}/items")]       // GET  /api/orders/5/items
    [HttpPost]                        // POST /api/orders
    [HttpPut("{id:int}")]             // PUT  /api/orders/5
    [HttpDelete("{id:int}")]          // DELETE /api/orders/5
}
```

**Route constraints**: `{id:int}`, `{slug:alpha}`, `{id:guid}`, `{page:int:min(1)}`, `{name?}` (optional), `{*path}` (catch-all).

`[controller]` and `[action]` are tokens replaced with the controller/action names.

## Model binding sources

| Attribute | Reads from | Example |
|---|---|---|
| `[FromRoute]` | URL segment | `/orders/{id}` |
| `[FromQuery]` | Query string | `?page=2&size=20` |
| `[FromBody]` | Request body (JSON) | Only **one** per action |
| `[FromHeader]` | Headers | `X-Api-Version` |
| `[FromForm]` | Form data / files | `IFormFile` uploads |
| `[FromServices]` | DI container | Inject into one action |

With `[ApiController]`, complex types are inferred as `[FromBody]` and simple types as route/query.

```csharp
[HttpGet]
public IActionResult Search([FromQuery] string? q, [FromQuery] int page = 1) { ... }
```

## DTOs (Data Transfer Objects)

Don't expose EF entities directly. Use DTOs for input and output:

- **Security:** stops **over-posting** (clients setting fields like `IsAdmin`).
- **Stability:** change the database without breaking the API contract.
- **Shape:** return exactly what the client needs.

```csharp
public record CreateUserDto(string Name, string Email);
public record UserDto(int Id, string Name);
```

## Validation

### Data annotations

```csharp
public class CreateProductDto
{
    [Required, StringLength(100)]
    public string Name { get; set; } = "";

    [Range(0.01, 10_000)]
    public decimal Price { get; set; }

    [EmailAddress] public string? ContactEmail { get; set; }
    [RegularExpression("^[A-Z]{3}$")] public string? Code { get; set; }
}
```

With `[ApiController]`, an invalid model automatically returns **400 Bad Request** with a `ValidationProblemDetails` body. Without it, check `ModelState.IsValid` yourself. [Input Validation](/notes/dotnet/input-validation) covers cross-field rules, business rules and which status code to return.

### FluentValidation (popular library)

```csharp
public class CreateProductValidator : AbstractValidator<CreateProductDto>
{
    public CreateProductValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Price).GreaterThan(0);
    }
}
```

## Returning results

| Helper | Status |
|---|---|
| `Ok(value)` | 200 |
| `Created(...)` / `CreatedAtAction(...)` | 201 + `Location` header |
| `Accepted()` | 202 |
| `NoContent()` | 204 |
| `BadRequest()` / `ValidationProblem()` | 400 |
| `Unauthorized()` | 401 |
| `Forbid()` | 403 |
| `NotFound()` | 404 |
| `Conflict()` | 409 |
| `Problem()` | 500 (ProblemDetails) |

`ActionResult<T>` lets you return either a `T` (200) or any result helper, and documents the type for OpenAPI. Minimal APIs use `Results.Ok(...)` or `TypedResults.Ok(...)`.

## REST conventions

| Action | Method | Route | Success |
|---|---|---|---|
| List | GET | `/api/products` | 200 |
| Get one | GET | `/api/products/5` | 200 / 404 |
| Create | POST | `/api/products` | 201 |
| Replace | PUT | `/api/products/5` | 200 / 204 |
| Partial update | PATCH | `/api/products/5` | 200 / 204 |
| Delete | DELETE | `/api/products/5` | 204 |

- Use **nouns** (plural) not verbs: `/orders`, not `/getOrders`.
- Nest for relationships: `/customers/5/orders`.
- Support **paging**, **filtering**, **sorting** via query string.

## Versioning

Common strategies: URL segment (`/api/v1/...`), query string (`?api-version=1.0`), header (`X-Api-Version`), or media type. The `Asp.Versioning` package supports all of them. See [API Versioning](/notes/dotnet/api-versioning) for versioned controllers and deprecation.

## OpenAPI / Swagger

```csharp
builder.Services.AddOpenApi();   // .NET 9+ built-in document generation
app.MapOpenApi();                // /openapi/v1.json
```

Use Swagger UI or Scalar to browse and try endpoints.

## Quick recap

- `[ApiController]` + `ControllerBase`; `AddControllers()` and `MapControllers()`.
- Attribute routes + constraints; `[FromBody]` once per action.
- DTOs in and out — never bind directly to entities.
- `[ApiController]` = automatic 400 on invalid models; return the right status codes.
