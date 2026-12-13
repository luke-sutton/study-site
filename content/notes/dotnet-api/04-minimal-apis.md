# Minimal APIs

> **Remember:** A Minimal API maps an **HTTP method + route** straight to a **lambda or method**: `app.MapGet("/products/{id:int}", …)`. Parameters are filled in automatically from the **route**, **query string**, **JSON body** and **DI**. Return **`TypedResults`** for the right status codes, and organise endpoints with **`MapGroup`** and one file per feature.

## Mapping endpoints

There's one `Map…` method per HTTP method:

```csharp
app.MapGet("/products", () => "List products");            // read
app.MapPost("/products", () => "Create a product");        // create
app.MapPut("/products/{id}", (int id) => $"Replace {id}");  // replace
app.MapPatch("/products/{id}", (int id) => $"Update {id}"); // partial update
app.MapDelete("/products/{id}", (int id) => $"Delete {id}");// remove
```

A request is matched by **method and path** together: `GET /products` and `POST /products` run different code. A path that matches no endpoint returns **404**; a path that matches but with the wrong method returns **405 Method Not Allowed**.

## Route parameters and constraints

`{name}` in the route captures that part of the URL. A **constraint** after a colon limits what matches:

| Route | Matches | Doesn't match |
|---|---|---|
| `/products/{id}` | `/products/5`, `/products/lamp` | `/products` |
| `/products/{id:int}` | `/products/5` | `/products/lamp` (404) |
| `/orders/{id:guid}` | `/orders/3f2a…` | `/orders/5` |
| `/products/{page:int:min(1)}` | `/products/2` | `/products/0` |
| `/search/{term?}` | `/search` and `/search/lamp` | |
| `/files/{*path}` | `/files/a/b/c.txt` (catch-all) | |

> **Gotcha:** Constraints decide whether a route **matches**; they're not validation. `/products/lamp` with `{id:int}` gives a 404, not a 400 with a helpful message. Use them to tell routes apart, and [Input Validation](/notes/dotnet-api/input-validation) for checking values.

## Where parameters come from

Minimal APIs look at each parameter and work out where to read it from:

| Parameter | Read from | Example |
|---|---|---|
| Name matches a route value | Route | `{id}` → `int id` |
| Simple type (`int`, `string`, `bool`, `DateOnly`…) not in the route | Query string | `?page=2` → `int page` |
| Registered service | Dependency injection | `ProductStore store` |
| Other class or record | JSON request body | `CreateProduct dto` |
| `HttpContext`, `HttpRequest`, `CancellationToken`, `ClaimsPrincipal` | Provided automatically | |

```csharp
app.MapGet("/products", (ProductStore store, string? search, int page = 1) =>
    store.Search(search, page));
// GET /products?search=lamp&page=2
```

- A non-nullable parameter without a default is **required**: `GET /sum?a=2` with `(int a, int b)` returns **400** because `b` is missing.
- Make it optional with `?` (`string? search`) or a default (`int page = 1`).
- Only **one** parameter can come from the body.

Say where a value comes from explicitly when the guess isn't what you want:

```csharp
app.MapGet("/reports", ([FromHeader(Name = "X-Tenant")] string tenant, [FromQuery(Name = "from")] DateOnly start) =>
    $"{tenant} from {start}");
```

`[FromRoute]`, `[FromQuery]`, `[FromHeader]`, `[FromBody]`, `[FromServices]` and `[FromForm]` all exist. `[AsParameters]` binds a whole class of parameters at once, which keeps long parameter lists tidy.

> **Gotcha:** A JSON body must be sent with the header `Content-Type: application/json`. Without it the endpoint returns **415 Unsupported Media Type**. `fetch` and `HttpClient`'s `PostAsJsonAsync` set it for you; hand-written `curl` commands often don't.

## Returning results

What you return decides the response:

| Return | Response |
|---|---|
| A `string` | 200, `text/plain` |
| Any other object | 200, JSON (camelCase names) |
| An `IResult` from `Results` or `TypedResults` | Whatever status and body it describes |

```csharp
TypedResults.Ok(product)                       // 200 with JSON
TypedResults.Created($"/products/{id}", product) // 201 + Location header
TypedResults.NoContent()                       // 204, no body
TypedResults.BadRequest(error)                 // 400
TypedResults.NotFound()                        // 404
TypedResults.Conflict(error)                   // 409
TypedResults.Problem("Payment failed", statusCode: 502) // Problem Details JSON
```

`Results.Ok(...)` does the same as `TypedResults.Ok(...)` but returns the general `IResult` type. **`TypedResults`** returns specific types (`Ok<Product>`, `NotFound`), which the OpenAPI document and unit tests can see. When an endpoint can return more than one result, list them in the return type:

```csharp
app.MapGet("/products/{id:int}", Results<Ok<Product>, NotFound> (int id, ProductStore store) =>
    store.Find(id) is { } product
        ? TypedResults.Ok(product)
        : TypedResults.NotFound());
```

`Results<…>` and `TypedResults` live in `Microsoft.AspNetCore.Http.HttpResults` (add `using Microsoft.AspNetCore.Http.HttpResults;`).

## A complete CRUD example

With no database yet ([Entity Framework Core](/notes/dotnet-api/entity-framework-core) comes later), a singleton keeps the products in memory:

```csharp
using Microsoft.AspNetCore.Http.HttpResults;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddSingleton<ProductStore>();
var app = builder.Build();

var products = app.MapGroup("/products");   // every route below starts with /products

products.MapGet("/", (ProductStore store) => TypedResults.Ok(store.All()));

products.MapGet("/{id:int}", Results<Ok<Product>, NotFound> (int id, ProductStore store) =>
    store.Find(id) is { } p ? TypedResults.Ok(p) : TypedResults.NotFound());

products.MapPost("/", (CreateProduct dto, ProductStore store) =>
{
    var product = store.Add(dto.Name, dto.Price);
    return TypedResults.Created($"/products/{product.Id}", product);
});

products.MapPut("/{id:int}", Results<NoContent, NotFound> (int id, CreateProduct dto, ProductStore store) =>
    store.Update(id, dto.Name, dto.Price) ? TypedResults.NoContent() : TypedResults.NotFound());

products.MapDelete("/{id:int}", Results<NoContent, NotFound> (int id, ProductStore store) =>
    store.Remove(id) ? TypedResults.NoContent() : TypedResults.NotFound());

app.Run();

public record Product(int Id, string Name, decimal Price);
public record CreateProduct(string Name, decimal Price);

public class ProductStore
{
    private readonly List<Product> _items = [new(1, "Desk lamp", 24.99m)];
    private readonly Lock _lock = new();   // a singleton is shared by every request at once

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

```text
POST /products  {"name":"Pen","price":1.5}  → 201  Location: /products/2  {"id":2,"name":"Pen","price":1.5}
GET  /products/2                            → 200  {"id":2,"name":"Pen","price":1.5}
PUT  /products/2  {"name":"Pen","price":2}  → 204
DELETE /products/2                          → 204
GET  /products/2                            → 404
```

> **Note:** `CreateProduct` is a **DTO** (data transfer object): a small type made for one request, separate from what you store. It decides exactly which fields a caller may send. [Input Validation](/notes/dotnet-api/input-validation) adds rules to it.

## Organising endpoints

`Program.cs` gets long quickly. Move each feature's endpoints into an **extension method**, and use **named static methods** instead of big lambdas:

```csharp
// Features/Products/ProductEndpoints.cs
public static class ProductEndpoints
{
    public static RouteGroupBuilder MapProductEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/products").WithTags("Products");

        group.MapGet("/", GetAll);
        group.MapGet("/{id:int}", GetById).WithName("GetProduct");
        return group;
    }

    public static Ok<List<Product>> GetAll(ProductStore store) => TypedResults.Ok(store.All());

    public static Results<Ok<Product>, NotFound> GetById(int id, ProductStore store) =>
        store.Find(id) is { } p ? TypedResults.Ok(p) : TypedResults.NotFound();
}

// Program.cs
app.MapProductEndpoints();
```

Named methods are easier to read, show up clearly in stack traces, and can be **unit tested** by calling them directly. A group can also carry shared settings, such as `.RequireAuthorization()` for every endpoint in it (see [Security & Authentication](/notes/dotnet-api/security-and-authentication)).

## Describing endpoints for OpenAPI

The OpenAPI document (`/openapi/v1.json`) is built from your endpoints. Add details with extension methods:

```csharp
app.MapPost("/orders", CreateOrder)
   .WithName("CreateOrder")                       // operation id; also used to build links
   .WithSummary("Places a new order")
   .WithTags("Orders")
   .Produces<Order>(StatusCodes.Status201Created)
   .ProducesProblem(StatusCodes.Status400BadRequest);
```

With `TypedResults` and `Results<…>`, most `Produces` lines are unnecessary: the return type already says what can come back.

## Endpoint filters

An **endpoint filter** runs code before and after one endpoint (or every endpoint in a group), with access to its arguments. It's the Minimal API version of a controller's action filter.

```csharp
public class MaxItemsFilter : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var items = context.GetArgument<List<CreateProduct>>(0);   // the endpoint's first argument
        if (items.Count > 100)
            return TypedResults.Problem("Import at most 100 products at a time.", statusCode: StatusCodes.Status400BadRequest);

        return await next(context);   // run the endpoint (and any later filters)
    }
}

products.MapPost("/import", (List<CreateProduct> items, ProductStore store) =>
{
    foreach (var item in items) store.Add(item.Name, item.Price);
    return TypedResults.Ok(items.Count);
})
.AddEndpointFilter<MaxItemsFilter>();
```

Filters run **after** the parameters are bound, so they can read and check them; a request the framework already rejected (a 415 or a 400 for a missing value) never reaches them.

Use middleware for things that apply to **every** request (logging, headers); use a filter for things tied to particular endpoints and their arguments.

## Minimal APIs or controllers?

Both are fully supported and equally fast in practice. Minimal APIs need less code and suit new APIs and small services; controllers group actions into classes with attributes, which some teams prefer for big APIs. See [Controller APIs](/notes/dotnet-api/controller-apis), and pick **one style** per project.

## Quick recap

- `MapGet` / `MapPost` / `MapPut` / `MapPatch` / `MapDelete` map a method + route to code.
- Route values (`{id:int}`), query strings, a JSON body and services bind to parameters automatically; non-nullable parameters without a default are required.
- Constraints only decide matching: a non-matching value gives 404.
- Return `TypedResults` (`Ok`, `Created`, `NoContent`, `NotFound`…) and declare `Results<A, B>` when there are several outcomes.
- `MapGroup` for shared prefixes and settings; extension methods and named static methods per feature.
- OpenAPI metadata with `WithName`, `WithSummary`, `WithTags`; endpoint filters for per-endpoint logic.
