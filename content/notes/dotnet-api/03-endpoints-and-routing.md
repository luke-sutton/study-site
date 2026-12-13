# Endpoints & Routing

> **Remember:** An endpoint is an **HTTP method + route** mapped to code. With **Minimal APIs** that's `app.MapGet("/products/{id:int}", …)`, grouped with `MapGroup` in one file per feature; with **controllers** it's a method with `[HttpGet("{id:int}")]` in an `[ApiController]` class. Parameters fill themselves from the **route**, **query string**, **JSON body** and **DI**. Pick one style per project.

## Cheat sheet

| I want to… | Minimal API | Controller |
|---|---|---|
| Set the project up | `dotnet new webapi` | `dotnet new webapi --use-controllers` (`AddControllers()` + `MapControllers()`) |
| Add an endpoint | `app.MapGet("/hello", () => "Hello!")` | `[HttpGet]` method in a `[Route("hello")]` controller |
| Create, update, delete | `MapPost`, `MapPut`, `MapPatch`, `MapDelete` | `[HttpPost]`, `[HttpPut]`, `[HttpPatch]`, `[HttpDelete]` |
| Share a prefix | `var products = app.MapGroup("/products")` | `[Route("api/products")]` on the class |
| One file per feature | `MapProductEndpoints()` extension method | One controller class per resource |
| Put an id in the URL | `"/{id:int}"` + `int id` | `[HttpGet("{id:int}")]` + `int id` |
| Read `?search=lamp&page=2` | `string? search, int page = 1` | Same |
| Read `?tag=a&tag=b` | `string[] tag` | `[FromQuery] string[] tag` |
| Accept JSON | A record parameter `CreateProduct dto` | Same |
| Read a header | `[FromHeader(Name = "X-Tenant")] string tenant` | Same |
| Many parameters | `[AsParameters] ProductQuery query` | `[FromQuery] ProductQuery query` |
| Use a service | A parameter: `ProductStore store` | The constructor (or `[FromServices]`) |
| 201 with a link to the new item | `TypedResults.CreatedAtRoute(p, "GetProduct", new { id })` | `CreatedAtAction(nameof(Get), new { id }, p)` |
| Require sign-in for a set | `.RequireAuthorization()` on the group | `[Authorize]` on the class |
| A shared check before some endpoints | `.AddEndpointFilter<MaxItemsFilter>()` | `[MaxItems(100)]` action filter attribute |
| Describe it in OpenAPI | `.WithName()`, `.WithSummary()`, `.WithTags()` | `[EndpointName]`, `[EndpointSummary]`, `[Tags]` |
| Try it out | The `.http` file the template made | Same |

## Add an endpoint

Map an **HTTP method + route** to code.

**Minimal API:** a `Map…` call in `Program.cs`, after `builder.Build()` and before `app.Run()`:

```csharp
// Program.cs
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddOpenApi();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();                  // the API description at /openapi/v1.json
}

app.UseHttpsRedirection();

app.MapGet("/hello", () => "Hello!");                                    // text/plain
app.MapGet("/products/1", () => new Product(1, "Desk lamp", 24.99m));   // JSON

app.Run();

public record Product(int Id, string Name, decimal Price);
```

**Controller:** a class in `Controllers/`, plus two lines in `Program.cs` (`dotnet new webapi --use-controllers` adds them for you):

```csharp
// Program.cs
builder.Services.AddControllers();   // find the controller classes
// …
app.MapControllers();                // map their routes
```

```csharp
// Controllers/HelloController.cs
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("hello")]
public class HelloController : ControllerBase
{
    [HttpGet]                          // GET /hello
    public string Get() => "Hello!";
}
```

Either way, returning a `string` sends text and any other object is sent as **JSON** with camelCase names: `{"id":1,"name":"Desk lamp","price":24.99}`.

To try it, run `dotnet watch` (it restarts when you save) and open the **`.http` file** the template created. VS Code (with C# Dev Kit), Visual Studio and Rider show a **Send request** link above each request:

```text
# ShopApi.http
@ShopApi_HostAddress = http://localhost:5096

GET {{ShopApi_HostAddress}}/products/1
Accept: application/json

###
```

> **Gotcha:** A controller class must end in **`Controller`** and inherit **`ControllerBase`** (not `Controller`, which adds HTML views an API doesn't need). Without `AddControllers()` and `MapControllers()`, its routes silently return 404.

## Add a full set of endpoints for a resource

Most features need **list, get one, create, update and delete**. With no database yet, a singleton keeps the products in memory ([Database with EF Core](/notes/dotnet-api/database-with-ef-core) replaces it). Both versions below use it:

```csharp
// ProductStore.cs
public record Product(int Id, string Name, decimal Price);
public record CreateProduct(string Name, decimal Price);   // what a caller may send

public class ProductStore
{
    private readonly List<Product> _items = [new(1, "Desk lamp", 24.99m)];
    private readonly Lock _lock = new();   // a singleton is used by many requests at once

    public List<Product> All() { lock (_lock) return [.. _items]; }
    public Product? Find(int id) { lock (_lock) return _items.FirstOrDefault(p => p.Id == id); }

    public Product Add(string name, decimal price)
    {
        lock (_lock)
        {
            var product = new Product(_items.Count == 0 ? 1 : _items.Max(p => p.Id) + 1, name, price);
            _items.Add(product);
            return product;
        }
    }

    public bool Update(int id, string name, decimal price)
    {
        lock (_lock)
        {
            var index = _items.FindIndex(p => p.Id == id);
            if (index < 0) return false;
            _items[index] = new Product(id, name, price);
            return true;
        }
    }

    public bool Remove(int id) { lock (_lock) return _items.RemoveAll(p => p.Id == id) > 0; }
}
```

**Minimal API:** one `Map…` per method, under one prefix with **`MapGroup`**:

```csharp
// Program.cs
using Microsoft.AspNetCore.Http.HttpResults;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<ProductStore>();
var app = builder.Build();

var products = app.MapGroup("/products");   // every route below starts with /products

products.MapGet("/", (ProductStore store) => TypedResults.Ok(store.All()));

products.MapGet("/{id:int}", Results<Ok<Product>, NotFound> (int id, ProductStore store) =>
    store.Find(id) is { } p ? TypedResults.Ok(p) : TypedResults.NotFound())
    .WithName("GetProduct");

products.MapPost("/", (CreateProduct dto, ProductStore store) =>
{
    var product = store.Add(dto.Name, dto.Price);
    return TypedResults.CreatedAtRoute(product, "GetProduct", new { id = product.Id });
});

products.MapPut("/{id:int}", Results<NoContent, NotFound> (int id, CreateProduct dto, ProductStore store) =>
    store.Update(id, dto.Name, dto.Price) ? TypedResults.NoContent() : TypedResults.NotFound());

products.MapDelete("/{id:int}", Results<NoContent, NotFound> (int id, ProductStore store) =>
    store.Remove(id) ? TypedResults.NoContent() : TypedResults.NotFound());

app.Run();
```

**Controller:** one method (an **action**) per endpoint:

```csharp
// Controllers/ProductsController.cs
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("api/[controller]")]                       // [controller] → "Products": /api/products
public class ProductsController(ProductStore store) : ControllerBase
{
    [HttpGet]                                     // GET /api/products
    public ActionResult<List<Product>> GetAll() => store.All();

    [HttpGet("{id:int}")]                         // GET /api/products/5
    public ActionResult<Product> Get(int id) =>
        store.Find(id) is { } product ? product : NotFound();

    [HttpPost]                                    // POST /api/products
    public ActionResult<Product> Create(CreateProduct dto)
    {
        var product = store.Add(dto.Name, dto.Price);
        return CreatedAtAction(nameof(Get), new { id = product.Id }, product);
    }

    [HttpPut("{id:int}")]                         // PUT /api/products/5
    public IActionResult Update(int id, CreateProduct dto) =>
        store.Update(id, dto.Name, dto.Price) ? NoContent() : NotFound();

    [HttpDelete("{id:int}")]                      // DELETE /api/products/5
    public IActionResult Delete(int id) => store.Remove(id) ? NoContent() : NotFound();
}
```

```csharp
// Program.cs
builder.Services.AddSingleton<ProductStore>();
builder.Services.AddControllers();
// …
app.MapControllers();
```

```text
GET    /products                                → 200  [{"id":1,"name":"Desk lamp","price":24.99}]
POST   /products   {"name":"Pen","price":1.5}   → 201  Location: http://localhost:5096/products/2
GET    /products/2                              → 200  {"id":2,"name":"Pen","price":1.5}
PUT    /products/2 {"name":"Pen","price":2}     → 204
DELETE /products/2                              → 204
GET    /products/2                              → 404
```

The controller gives the same answers under `/api/products`, except its `Location` comes from the class name: `…/api/Products/2`.

`Results<Ok<Product>, NotFound>` and `ActionResult<Product>` both say "a product, or a status code", so the OpenAPI document knows what can come back. [Requests & Responses](/notes/dotnet-api/requests-and-responses) covers status codes in full.

> **Note:** `CreateProduct` is a **DTO** (data transfer object): a type made for one request, separate from what you store. It decides exactly which fields a caller can set, so nobody can send their own `id`.

## Move endpoints into their own file

`Program.cs` gets long quickly.

**Minimal API:** give each feature an **extension method** that maps its endpoints, with **named static methods** instead of big lambdas:

```csharp
// Features/Products/ProductEndpoints.cs
using Microsoft.AspNetCore.Http.HttpResults;

namespace ShopApi.Features.Products;

public static class ProductEndpoints
{
    public static RouteGroupBuilder MapProductEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/products").WithTags("Products");

        group.MapGet("/", GetAll);
        group.MapGet("/{id:int}", GetById).WithName("GetProduct");
        group.MapPost("/", Create);
        group.MapDelete("/{id:int}", Delete);
        return group;
    }

    public static Ok<List<Product>> GetAll(ProductStore store) => TypedResults.Ok(store.All());

    public static Results<Ok<Product>, NotFound> GetById(int id, ProductStore store) =>
        store.Find(id) is { } p ? TypedResults.Ok(p) : TypedResults.NotFound();

    public static CreatedAtRoute<Product> Create(CreateProduct dto, ProductStore store)
    {
        var product = store.Add(dto.Name, dto.Price);
        return TypedResults.CreatedAtRoute(product, "GetProduct", new { id = product.Id });
    }

    public static Results<NoContent, NotFound> Delete(int id, ProductStore store) =>
        store.Remove(id) ? TypedResults.NoContent() : TypedResults.NotFound();
}
```

```csharp
// Program.cs
using ShopApi.Features.Products;

builder.Services.AddSingleton<ProductStore>();
// …
app.MapProductEndpoints();
```

Named methods are easier to read, show up clearly in stack traces, and can be **unit tested** by calling them directly ([Testing](/notes/dotnet-api/testing)).

**Controller:** controllers are already one file per resource (`Controllers/ProductsController.cs`), found automatically by `MapControllers()`. What tends to grow instead is each action: keep them thin by moving the work into a service ([Services & Dependency Injection](/notes/dotnet-api/services-and-dependency-injection)).

[Folder Structure](/notes/dotnet-api/folder-structure) shows where the rest of a feature's files go.

## Put an id in the URL

`{name}` in a route captures that part of the URL into the parameter with the **same name**, converted to its type.

**Minimal API:**

```csharp
// GET /orders/42/lines/3
app.MapGet("/orders/{orderId:int}/lines/{lineNo:int}", (int orderId, int lineNo) =>
    $"Order {orderId}, line {lineNo}");
```

**Controller:** the class's `[Route]` is the prefix; the action's `[Http…]` template is added to it:

```csharp
[ApiController]
[Route("orders")]
public class OrdersController : ControllerBase
{
    [HttpGet("{orderId:int}/lines/{lineNo:int}")]   // GET /orders/42/lines/3
    public string GetLine(int orderId, int lineNo) => $"Order {orderId}, line {lineNo}";
}
```

If a value can't be converted (`abc` for an `int` with no `:int` constraint), both styles return **400**; the controller's response also says which value was wrong.

> **Tip:** `[Route("api/[controller]")]` follows the class name; writing the path out (`[Route("api/orders")]`) means renaming the class can't change your public URLs.

## Only match the right kind of value

A **route constraint** after a colon limits what a route matches. The syntax is the same in `Map…` routes and controller attributes:

| Route | Matches | Doesn't match |
|---|---|---|
| `{id}` | `5`, `lamp` | (nothing) |
| `{id:int}` | `5` | `lamp` (404) |
| `{id:guid}` | `3f2a…` | `5` |
| `{page:int:min(1)}` | `2` | `0` |
| `{term?}` | the segment, or nothing | |
| `{*path}` | `a/b/c.txt` (catch-all) | |

Constraints let two routes share a shape: `/products/{id:int}` and `/products/{slug}` can both exist, and `/products/5` goes to the first.

> **Gotcha:** Constraints decide whether a route **matches**; they aren't validation. `/products/lamp` with `{id:int}` gives a bare 404, not a helpful 400. Check values with [Input Validation](/notes/dotnet-api/input-validation).

## Read the query string

A simple parameter (`int`, `string`, `bool`, `DateOnly`, an `enum`…) that isn't in the route is read from the **query string**. The name must match (case doesn't matter).

**Minimal API:**

```csharp
// GET /products/search?term=lamp&page=2&tag=desk&tag=office
app.MapGet("/products/search", (string? term, string[] tag, int page = 1) =>
    $"'{term}', page {page}, tags: {string.Join(", ", tag)}");
// 'lamp', page 2, tags: desk, office
```

**Controller:**

```csharp
[HttpGet("search")]   // GET /api/products/search?term=lamp&page=2&tag=desk&tag=office
public string Search(string? term, [FromQuery] string[] tag, int page = 1) =>
    $"'{term}', page {page}, tags: {string.Join(", ", tag)}";
```

> **Gotcha:** In a controller, an array or list with no attribute is read from the **body**, so `string[] tag` on a `GET` fails with **415**. Add `[FromQuery]`.

Required or optional:

| Parameter, value missing | Minimal API | Controller |
|---|---|---|
| `string? term` / `int page = 1` | `null` / `1` | `null` / `1` |
| `string term` (non-nullable) | 400 | 400 ("The term field is required.") |
| `int page` (no default) | **400** | **`0`**: no error |
| `string[] tag` | Empty array | Empty array (with `[FromQuery]`) |

For a different name in the URL, use `[FromQuery(Name = "q")] string? term` in either style.

## Accept JSON in the request body

A parameter of a **class or record** type is read from the **JSON body**, in both styles:

```csharp
// Minimal API.   POST /products   Content-Type: application/json   {"name":"Pen","price":1.5}
app.MapPost("/products", (CreateProduct dto, ProductStore store) => …);
```

```csharp
// Controller.    POST /api/products
[HttpPost]
public ActionResult<Product> Create(CreateProduct dto) => …;
```

- Property names match case-insensitively: `"name"` fills `Name`.
- Only **one** parameter can come from the body. To accept several things, put them in one DTO.
- An empty body or JSON that doesn't fit gives a **400** (with details of each problem from a controller).

> **Gotcha:** The request must have `Content-Type: application/json`, or both styles return **415 Unsupported Media Type**. `fetch` with a JSON body needs the header set by hand; `HttpClient.PostAsJsonAsync` sets it for you.

## Read a header or a value from somewhere specific

When the automatic choice isn't what you want, say where a value comes from. The attributes work in both styles:

```csharp
// Minimal API.   GET /reports?from=2026-03-01   X-Tenant: acme
app.MapGet("/reports", (
    [FromHeader(Name = "X-Tenant")] string tenant,
    [FromQuery(Name = "from")] DateOnly start,
    HttpContext context,               // the whole request and response
    CancellationToken ct) =>           // cancelled if the caller disconnects
    $"{tenant} from {start}");
```

```csharp
// Controller
[HttpGet("/reports")]                  // a leading / ignores the class's [Route] prefix
public string Reports(
    [FromHeader(Name = "X-Tenant")] string tenant,
    [FromQuery(Name = "from")] DateOnly start,
    CancellationToken ct) =>
    $"{tenant} from {start}";          // HttpContext is a property of ControllerBase
```

| Attribute | Reads from |
|---|---|
| `[FromRoute]` | A `{route}` value |
| `[FromQuery]` | The query string |
| `[FromHeader]` | A request header |
| `[FromBody]` | The JSON body |
| `[FromForm]` | Form fields and uploaded files (`IFormFile`) |
| `[FromServices]` | Dependency injection |

### Many parameters in one type

A long parameter list is easier to read as one record. In a Minimal API use **`[AsParameters]`**; in a controller, **`[FromQuery]`** on a record or class:

```csharp
public record ProductQuery(string? Term, int Page = 1, int PageSize = 20, string Sort = "name");

// Minimal API.   GET /products/list?term=lamp&pageSize=50
app.MapGet("/products/list", ([AsParameters] ProductQuery query) => TypedResults.Ok(query));

// Controller.    GET /api/products/list?term=lamp&pageSize=50
[HttpGet("list")]
public ProductQuery List([FromQuery] ProductQuery query) => query;

// Both: {"term":"lamp","page":1,"pageSize":50,"sort":"name"}
```

> **Gotcha:** For `[AsParameters]`, put defaults in a **record's constructor** as above. A class with `public int Page { get; set; } = 1;` makes `Page` required, and leaving it out gives a 400.

## Use a service in an endpoint

A registered service is filled in from dependency injection.

**Minimal API:** add it as a parameter:

```csharp
builder.Services.AddSingleton<ProductStore>();
builder.Services.AddScoped<IEmailSender, SmtpEmailSender>();

app.MapPost("/products/{id:int}/notify", (int id, ProductStore store, IEmailSender email) => …);
```

**Controller:** take it in the **constructor** (a primary constructor keeps it short). A new controller is created for every request:

```csharp
public class ProductsController(ProductStore store, IEmailSender email) : ControllerBase
{
    // use store and email in any action
}
```

For a service only one action needs, `[FromServices] IEmailSender email` as an action parameter also works. [Services & Dependency Injection](/notes/dotnet-api/services-and-dependency-injection) covers registering services and their lifetimes.

## Link to another endpoint

Build links from the route rather than typing URLs, so they stay right if the route changes.

**Minimal API:** give the endpoint a **name**, then link to it by name:

```csharp
products.MapGet("/{id:int}", GetById).WithName("GetProduct");

// 201 Created with Location: http://localhost:5096/products/2
return TypedResults.CreatedAtRoute(product, "GetProduct", new { id = product.Id });

// Anywhere else: LinkGenerator is a built-in service
app.MapGet("/products/{id:int}/share", (int id, LinkGenerator links, HttpContext context) =>
    links.GetUriByName(context, "GetProduct", new { id }));   // "http://localhost:5096/products/5"
```

**Controller:** link to an **action** by its method name:

```csharp
// 201 Created with Location: http://localhost:5096/api/Products/2
return CreatedAtAction(nameof(Get), new { id = product.Id }, product);

// Anywhere else in a controller
[HttpGet("{id:int}/share")]
public string? Share(int id) => Url.ActionLink(nameof(Get), values: new { id });
```

The capital `P` comes from the class name. Add `builder.Services.AddRouting(o => o.LowercaseUrls = true);` for lower-case generated links.

## Apply settings to a set of endpoints

**Minimal API:** settings on a **group** apply to every endpoint in it, including groups inside it:

```csharp
var api = app.MapGroup("/api/v1");

var admin = api.MapGroup("/admin")
    .RequireAuthorization("AdminOnly")   // every endpoint needs the AdminOnly policy
    .WithTags("Admin");                  // grouped together in the OpenAPI document

admin.MapGet("/users", …);               // GET /api/v1/admin/users, admins only
```

**Controller:** attributes on the **class** apply to every action in it:

```csharp
[ApiController]
[Route("api/v1/admin/users")]
[Authorize(Policy = "AdminOnly")]
[Tags("Admin")]
public class AdminUsersController : ControllerBase
{
    [HttpGet] public string List() => "users";   // GET /api/v1/admin/users, admins only
}
```

The same pattern works for rate limiting (`.RequireRateLimiting("fixed")` / `[EnableRateLimiting("fixed")]`), CORS (`.RequireCors("Frontend")` / `[EnableCors("Frontend")]`) and output caching (`.CacheOutput()` / `[OutputCache]`). [Sign-in & Security](/notes/dotnet-api/sign-in-and-security) sets up the policies.

## Run a check before some endpoints

Code that should run before certain endpoints, with access to their arguments, goes in a **filter**.

**Minimal API:** an **endpoint filter**:

```csharp
// Features/Products/MaxItemsFilter.cs
public class MaxItemsFilter : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var items = context.GetArgument<List<CreateProduct>>(0);   // the endpoint's first argument
        if (items.Count > 100)
            return TypedResults.Problem("Import at most 100 products at a time.", statusCode: StatusCodes.Status400BadRequest);

        return await next(context);   // carry on to the endpoint
    }
}

products.MapPost("/import", (List<CreateProduct> items, ProductStore store) =>
{
    foreach (var item in items) store.Add(item.Name, item.Price);
    return TypedResults.Ok(items.Count);
})
.AddEndpointFilter<MaxItemsFilter>();
```

**Controller:** an **action filter** attribute. Setting `context.Result` stops the action running:

```csharp
// Filters/MaxItemsAttribute.cs
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

public class MaxItemsAttribute(int max) : ActionFilterAttribute
{
    public override void OnActionExecuting(ActionExecutingContext context)
    {
        if (context.ActionArguments["items"] is List<CreateProduct> items && items.Count > max)
        {
            context.Result = new ObjectResult(new ProblemDetails
            {
                Title = $"Import at most {max} products at a time.",
                Status = 400,
            }) { StatusCode = 400 };
        }
    }
}

[HttpPost("import")]
[MaxItems(100)]
public int Import(List<CreateProduct> items) { … }
```

Filters run **after** parameters are bound, so a request already rejected (415, or a 400 for a missing value) never reaches them. For something every request needs (logging, headers), use [middleware](/notes/dotnet-api/middleware) instead.

## Describe endpoints in the OpenAPI document

The template's `AddOpenApi()` / `MapOpenApi()` publish a description of every endpoint at `/openapi/v1.json`, which tools such as Scalar, Swagger UI and client generators read. Both styles can add a name, summary, tags and extra responses:

```csharp
// Minimal API
app.MapPost("/orders", CreateOrder)
   .WithName("CreateOrder")               // operation id; also used for links
   .WithSummary("Places a new order")
   .WithTags("Orders")
   .ProducesProblem(StatusCodes.Status400BadRequest);
```

```csharp
// Controller
[HttpPost]
[EndpointName("CreateOrder")]
[EndpointSummary("Places a new order")]
[Tags("Orders")]
[ProducesResponseType<Order>(StatusCodes.Status201Created)]
[ProducesResponseType(StatusCodes.Status400BadRequest)]
public IActionResult Create(CreateOrder dto) { … }
```

With `TypedResults` / `Results<…>` or `ActionResult<T>`, the success response is described already: the return type says what comes back.

## How it works

### How a request finds its endpoint

```text
GET /products/5
  → routing compares the path with every route template (and its constraints)
  → keeps the ones whose HTTP method matches
  → the most specific wins: /products/new beats /products/{slug}; {id:int} beats {id}
  → binds the parameters → runs filters → runs the endpoint → writes the result
```

Minimal API endpoints and controller actions go through the same routing, so both can live in one app (handy while moving an old API across).

| Result of matching | Response |
|---|---|
| No route matches the path | **404 Not Found** |
| The path matches, but not for this method | **405 Method Not Allowed**, with an `Allow` header listing the methods that work |
| Two routes match equally well | An `AmbiguousMatchException` (500). The build warns you first (`ASP0022`): make one more specific |

### Where parameters come from

| Parameter | Minimal API | Controller (`[ApiController]`) |
|---|---|---|
| Name matches a `{route}` value | Route | Route |
| Simple type (`int`, `string`, `DateOnly`…) | Query string | Query string |
| Array or list of simple types | Query string | **Body** (add `[FromQuery]`) |
| Other class or record | JSON body | JSON body |
| Registered service | DI | Constructor (or `[FromServices]`) |
| `HttpContext`, `CancellationToken`, `ClaimsPrincipal` | Provided | `CancellationToken` provided; `HttpContext` and `User` are properties |
| Missing required value | 400 | 400, except value types like `int`, which become `0` |

### What `[ApiController]` adds

Without it, a controller doesn't return 400 for invalid input automatically, reads complex types from form fields instead of the body, and sends empty bodies for errors. Always put it on API controllers. [Input Validation](/notes/dotnet-api/input-validation) shows its automatic 400s.

### Minimal APIs or controllers?

| | Minimal APIs | Controllers |
|---|---|---|
| Shape | Lambdas or static methods mapped in code | Classes with attribute-routed methods |
| Code needed | Less | More |
| Grouping | `MapGroup` + extension methods | One class per resource |
| Services | Endpoint parameters | Constructor |
| Results | `TypedResults`, `Results<A, B>` | `ControllerBase` helpers, `ActionResult<T>` |
| Shared checks | Endpoint filters | Action filters |
| Default in `dotnet new webapi` | Yes | With `--use-controllers` |

Both are fully supported and equally fast in practice. Pick **one style per project**, and follow the existing style when you join one.

## Quick recap

- Minimal API: `MapGet`/`MapPost`/`MapPut`/`MapPatch`/`MapDelete`, `MapGroup` for prefixes and settings, one `MapXEndpoints` extension per feature.
- Controller: `[ApiController]` + `ControllerBase`, `[Route]` on the class, `[HttpGet("{id:int}")]` on actions, `AddControllers()` + `MapControllers()`.
- Route values (`{id:int}`), query string, one JSON body (needs `Content-Type: application/json`), services; `[FromHeader]`, `[FromQuery(Name = …)]`, `[AsParameters]` / `[FromQuery]` records.
- Controller gotchas: arrays need `[FromQuery]`; a missing `int` becomes `0`, not a 400.
- Constraints only decide matching (404); a wrong method gives 405.
- Links: `WithName` + `CreatedAtRoute` / `LinkGenerator`, or `CreatedAtAction` / `Url.ActionLink`.
- Groups vs class attributes for auth, tags and more; endpoint filters vs action filters for shared checks.
