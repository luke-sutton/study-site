# Controller APIs

> **Remember:** A controller API groups related endpoints into a class marked **`[ApiController]`** that inherits **`ControllerBase`**. **Attributes** set the routes (`[Route]`, `[HttpGet("{id:int}")]`), parameters are filled by **model binding**, and actions return **`ActionResult<T>`** so they can send data or a status code. Register them with `AddControllers()` and `MapControllers()`.

## Why controllers?

Controllers are the older, class-based way to build ASP.NET Core APIs. They do the same job as [Minimal APIs](/notes/dotnet-api/minimal-apis), with a different shape:

- each **resource** gets a class (`ProductsController`), and each endpoint is a method (an **action**),
- routes, HTTP methods and other settings are **attributes** on the class and methods,
- **filters** add behaviour around actions.

Lots of existing .NET APIs use controllers, so you'll meet them at work even if you start new projects with Minimal APIs.

## Setting up

Create a project with controllers:

```bash
dotnet new webapi --use-controllers -o ShopApi
```

It adds a `Controllers/` folder, and `Program.cs` registers and maps them:

```csharp
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();            // find and register controller classes
builder.Services.AddSingleton<ProductStore>();

var app = builder.Build();
app.UseHttpsRedirection();
app.UseAuthorization();
app.MapControllers();                         // map their attribute routes
app.Run();
```

## A controller

```csharp
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("api/[controller]")]                   // [controller] → "Products", so /api/products
public class ProductsController(ProductStore store) : ControllerBase
{
    [HttpGet]                                 // GET /api/products
    public ActionResult<List<Product>> GetAll() => store.All();

    [HttpGet("{id:int}")]                     // GET /api/products/5
    public ActionResult<Product> Get(int id)
    {
        var product = store.Find(id);
        if (product is null) return NotFound();
        return product;                       // 200 with JSON
    }

    [HttpPost]                                // POST /api/products
    public ActionResult<Product> Create(CreateProduct dto)
    {
        var product = store.Add(dto.Name, dto.Price);
        return CreatedAtAction(nameof(Get), new { id = product.Id }, product);   // 201 + Location
    }

    [HttpDelete("{id:int}")]                  // DELETE /api/products/5
    public IActionResult Delete(int id) => store.Remove(id) ? NoContent() : NotFound();
}
```

(`ProductStore`, `Product` and `CreateProduct` are the in-memory store and records from [Minimal APIs](/notes/dotnet-api/minimal-apis).)

- The class name must end in **`Controller`**; `[controller]` in the route is replaced by the name without it (`Products`). URLs aren't case-sensitive, so `/api/products` works too.
- Services come in through the **constructor**. A new controller is created for **every request**.
- Inherit from **`ControllerBase`**, not `Controller`: `Controller` adds support for HTML views, which an API doesn't need.

## Attribute routing

The class's `[Route]` is the prefix; each action's `[Http…]` attribute adds to it:

```csharp
[ApiController]
[Route("api/orders")]
public class OrdersController : ControllerBase
{
    [HttpGet]                       public IActionResult List() => Ok();          // GET    /api/orders
    [HttpGet("{id:int}")]           public IActionResult Get(int id) => Ok();     // GET    /api/orders/5
    [HttpGet("{id:int}/items")]     public IActionResult Items(int id) => Ok();   // GET    /api/orders/5/items
    [HttpPost]                      public IActionResult Create() => Ok();        // POST   /api/orders
    [HttpPut("{id:int}")]           public IActionResult Replace(int id) => Ok(); // PUT    /api/orders/5
    [HttpDelete("{id:int}")]        public IActionResult Remove(int id) => Ok();  // DELETE /api/orders/5
}
```

Route templates and constraints (`{id:int}`, `{id:guid}`, `{slug?}`) work exactly as in Minimal APIs. Writing `[Route("api/[controller]")]` keeps the URL in step with the class name; writing it out (`"api/orders"`) means renaming the class can't change your public URLs.

## Model binding: where parameters come from

| Attribute | Reads from | Example |
|---|---|---|
| `[FromRoute]` | A route value | `{id}` in `/orders/{id}` |
| `[FromQuery]` | The query string | `?page=2&pageSize=20` |
| `[FromBody]` | The JSON request body (only **one** per action) | A DTO |
| `[FromHeader]` | A request header | `X-Correlation-Id` |
| `[FromForm]` | Form fields and uploaded files | `IFormFile` |
| `[FromServices]` | Dependency injection, for one action only | A service used by one action |

With `[ApiController]` you rarely write them: complex types are read from the **body**, and simple types from the **route** (if the name matches) or the **query string**.

```csharp
[HttpGet("search")]   // GET /api/products/search?q=lamp&page=2
public ActionResult<List<Product>> Search(string? q, int page = 1) => store.Search(q, page);
```

## Returning results

`ControllerBase` has a helper method for each common response:

| Helper | Status |
|---|---|
| `Ok(value)` (or just `return value;` with `ActionResult<T>`) | 200 |
| `CreatedAtAction(nameof(Get), new { id }, value)` | 201 + `Location` header |
| `Accepted()` | 202 |
| `NoContent()` | 204 |
| `BadRequest()` / `ValidationProblem()` | 400 |
| `Unauthorized()` | 401 |
| `Forbid()` | 403 |
| `NotFound()` | 404 |
| `Conflict()` | 409 |
| `Problem(detail, statusCode: 500)` | Problem Details JSON |

| Return type | Use when |
|---|---|
| **`ActionResult<T>`** | The action returns a `T` **or** a status code. You can `return product;` directly, and OpenAPI knows the type |
| `IActionResult` | There's no single body type (e.g. `NoContent()` or `NotFound()`) |
| `T` on its own | It always succeeds with 200 |

`CreatedAtAction` builds the `Location` header from another action's route, so it stays correct if the route changes: after `POST /api/products` the header is `Location: http://localhost:5256/api/Products/2`. The capital `P` comes from the class name; add `builder.Services.AddRouting(o => o.LowercaseUrls = true);` if you'd like generated links in lower case.

### Async actions

Anything that waits on a database or another service should be `async`, and can take a `CancellationToken` that fires if the caller gives up:

```csharp
[HttpGet("{id:int}")]
public async Task<ActionResult<Product>> Get(int id, CancellationToken ct)
{
    var product = await service.FindAsync(id, ct);
    return product is null ? NotFound() : product;
}
```

## What `[ApiController]` adds

| Behaviour | Without it |
|---|---|
| **Automatic 400** with `ValidationProblemDetails` when the model is invalid, before your action runs | You must check `ModelState.IsValid` yourself |
| **Binding inference**: complex types from the body, no `[FromBody]` needed | Complex types bind from form fields and the query string |
| **Problem Details** bodies for error results: `NotFound()` returns JSON with `type`, `title`, `status` and `traceId` | An empty body |
| **Attribute routing is required** | Conventional routes also allowed |

[Input Validation](/notes/dotnet-api/input-validation) shows the automatic 400 in action.

## Filters

A **filter** runs code around actions, like an [endpoint filter](/notes/dotnet-api/minimal-apis) for Minimal APIs. They run in this order around each action:

**Authorization → Resource → Action → (the action runs) → Exception → Result**

An action filter that times every action:

```csharp
public class TimingFilter(ILogger<TimingFilter> logger) : IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var started = Stopwatch.GetTimestamp();
        var executed = await next();   // run the action
        logger.LogInformation("{Action} took {Ms} ms, status {Status}",
            context.ActionDescriptor.DisplayName,
            Stopwatch.GetElapsedTime(started).TotalMilliseconds,
            (executed.Result as IStatusCodeActionResult)?.StatusCode);
    }
}

// For every controller:
builder.Services.AddControllers(o => o.Filters.Add<TimingFilter>());

// Or for one controller or action:
[ServiceFilter<TimingFilter>]   // also register it: builder.Services.AddScoped<TimingFilter>();
```

Use a filter for behaviour tied to actions and their arguments; use [middleware](/notes/dotnet-api/dependency-injection-and-middleware) for anything that applies to every request.

## REST conventions

| Action | Method | Route | Success |
|---|---|---|---|
| List | GET | `/api/products` | 200 |
| Get one | GET | `/api/products/5` | 200 (404 if missing) |
| Create | POST | `/api/products` | 201 + `Location` |
| Replace | PUT | `/api/products/5` | 200 or 204 |
| Partial update | PATCH | `/api/products/5` | 200 or 204 |
| Delete | DELETE | `/api/products/5` | 204 |

- Use **plural nouns**, not verbs: `/api/orders`, not `/api/getOrders`.
- Nest for relationships: `/api/customers/5/orders`.
- Accept and return **DTOs**, never your database entities (see [Input Validation](/notes/dotnet-api/input-validation) for why).
- Paging, filtering and sorting go in the query string ([APIs & Real-time](/notes/dotnet-api/apis-and-real-time)).

## Quick recap

- `[ApiController]` + `ControllerBase`; `AddControllers()` and `MapControllers()`; names end in `Controller`.
- `[Route("api/[controller]")]` on the class, `[HttpGet("{id:int}")]` etc. on actions.
- Binding: complex types from the body, simple types from route or query; `[FromHeader]`, `[FromServices]` when needed; one body per action.
- Return `ActionResult<T>`; use `Ok`, `CreatedAtAction`, `NoContent`, `NotFound`, `Problem`…
- `[ApiController]` gives automatic 400s, binding inference and Problem Details errors.
- Filters (`IAsyncActionFilter`) wrap actions; register globally or with `[ServiceFilter<T>]`.
