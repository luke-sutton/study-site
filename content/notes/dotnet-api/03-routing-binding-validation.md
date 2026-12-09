# Routing, Model Binding & Validation

> **Remember:** **Routing** picks the endpoint, **model binding** turns request data into C# parameters, and **validation** checks those values before your code trusts them.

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

With `[ApiController]`, an invalid model automatically returns **400 Bad Request** with a `ValidationProblemDetails` body. Without it, check `ModelState.IsValid` yourself.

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

Common strategies: URL segment (`/api/v1/...`), query string (`?api-version=1.0`), header (`X-Api-Version`), or media type. The `Asp.Versioning` package supports all of them.

## OpenAPI / Swagger

```csharp
builder.Services.AddOpenApi();   // .NET 9+ built-in document generation
app.MapOpenApi();                // /openapi/v1.json
```

Use Swagger UI or Scalar to browse and try endpoints.

## Quick recap

- Attribute routes + constraints; `[FromBody]` once per action.
- DTOs in and out — never bind directly to entities.
- `[ApiController]` = auto 400 on invalid models.
- Return the right status codes; `CreatedAtAction` for POST.
