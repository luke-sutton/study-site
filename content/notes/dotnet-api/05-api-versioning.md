# API Versioning

> **Remember:** Once other people use your API, a **breaking change** (renaming, removing or changing the meaning of something) breaks their apps. **Version** it so old clients keep working: `/api/v1/…` and `/api/v2/…` run side by side. The **Asp.Versioning** packages do the plumbing. Only add a version for **breaking** changes, share the business logic between versions, and **deprecate** old ones on a published date.

## Cheat sheet

| I want to… | Minimal API | Controller |
|---|---|---|
| Install | `dotnet add package Asp.Versioning.Http` | `dotnet add package Asp.Versioning.Mvc` |
| Turn it on | `builder.Services.AddApiVersioning(…)` | `AddApiVersioning(…).AddMvc()` |
| Put the version in the URL | `MapGroup("/api/v{version:apiVersion}/products")` | `[Route("api/v{version:apiVersion}/products")]` |
| Declare versions | `app.NewVersionedApi("Products")` + `.HasApiVersion(2)` | `[ApiVersion(1)]`, `[ApiVersion(2)]` on the class |
| An action only in one version | A separate group per version | `[MapToApiVersion(2)]` on the action |
| Mark a version as old | `.HasDeprecatedApiVersion(1)` | `[ApiVersion(1, Deprecated = true)]` |
| Tell clients which versions exist | `ReportApiVersions = true` | Same |
| Default to v1 when none is given | `AssumeDefaultVersionWhenUnspecified = true` | Same |
| Decide if I need a new version | See [Is it a breaking change?](/notes/dotnet-api/api-versioning#is-it-a-breaking-change) | Same |

## Turn on versioning

Add the package for your style, then register it in `Program.cs`:

```bash
dotnet add package Asp.Versioning.Http   # Minimal API
dotnet add package Asp.Versioning.Mvc    # controllers
```

```csharp
// Program.cs
using Asp.Versioning;

builder.Services.AddApiVersioning(options =>
{
    options.DefaultApiVersion = new ApiVersion(1);
    options.AssumeDefaultVersionWhenUnspecified = true; // no version given → treat as v1
    options.ReportApiVersions = true;                  // add version headers to responses
    options.ApiVersionReader = ApiVersionReader.Combine(
        new UrlSegmentApiVersionReader(),
        new HeaderApiVersionReader("X-Api-Version"));
})
.AddMvc();   // controllers only
```

## Add a second version of an endpoint

**Minimal API:** a **versioned API** with a group per version. Both groups use the same route template; `{version:apiVersion}` picks between them:

```csharp
var products = app.NewVersionedApi("Products");

var v1 = products.MapGroup("/api/v{version:apiVersion}/products").HasDeprecatedApiVersion(1);
v1.MapGet("/{id:int}", (int id) => new { id, name = "Desk lamp", price = 24.99 });

var v2 = products.MapGroup("/api/v{version:apiVersion}/products").HasApiVersion(2);
v2.MapGet("/{id:int}", (int id) =>
    new { id, name = "Desk lamp", price = new { amount = 24.99, currency = "GBP" } });
```

**Controller:** declare the versions on the class, and map each action to its version:

```csharp
[ApiController]
[ApiVersion(1, Deprecated = true)]
[ApiVersion(2)]
[Route("api/v{version:apiVersion}/products")]
public class ProductsController : ControllerBase
{
    [HttpGet("{id:int}")]
    [MapToApiVersion(1)]
    public IActionResult GetV1(int id) => Ok(new { id, name = "Desk lamp", price = 24.99 });

    [HttpGet("{id:int}")]
    [MapToApiVersion(2)]
    public IActionResult GetV2(int id) =>
        Ok(new { id, name = "Desk lamp", price = new { amount = 24.99, currency = "GBP" } });
}
```

```text
GET /api/v1/products/1   → {"id":1,"name":"Desk lamp","price":24.99}
GET /api/v2/products/1   → {"id":1,"name":"Desk lamp","price":{"amount":24.99,"currency":"GBP"}}
GET /api/v3/products/1   → 404 Not Found
```

Actions **without** `[MapToApiVersion]` belong to every version the controller declares. When most actions are the same in both versions, keep **one** controller and split only the actions that differ; when almost everything changes, a separate `V2` folder can be clearer.

## Share the logic between versions

A new version should change the **contract** (the DTOs and routes), not copy your business logic. Both versions call the same service and map the result to their own DTO:

```csharp
// Minimal API
v1.MapGet("/{id:int}", async (int id, ProductService service) =>
    await service.FindAsync(id) is { } p ? Results.Ok(ProductV1.From(p)) : Results.NotFound());

v2.MapGet("/{id:int}", async (int id, ProductService service) =>
    await service.FindAsync(id) is { } p ? Results.Ok(ProductV2.From(p)) : Results.NotFound());

// Controller
[HttpGet("{id:int}"), MapToApiVersion(1)]
public async Task<ActionResult<ProductV1>> GetV1(int id) =>
    await service.FindAsync(id) is { } p ? ProductV1.From(p) : NotFound();
```

## Retire an old version

With `ReportApiVersions = true`, every response tells clients what's available:

```text
api-supported-versions: 2
api-deprecated-versions: 1
```

A good retirement plan:

1. **Announce** the new version and the date the old one stops (changelog, email, docs).
2. Mark the old version **deprecated**; you can also send a `Sunset` header with the date.
3. **Measure** who still calls it: log the version with each request.
4. Contact the remaining callers, then **remove** it on the date.

> **Note:** Support at least the **current and previous** version. More than that gets expensive: every bug fix and security patch must be checked in each one.

## Publish an OpenAPI document per version

Each version should have its own document (`/openapi/v1.json`, `/openapi/v2.json`), so clients see exactly what their version offers. Add the **`Asp.Versioning.Mvc.ApiExplorer`** package, which groups endpoints by version for the OpenAPI generator, and register one document per version:

```csharp
builder.Services.AddApiVersioning(…).AddApiExplorer(o => o.GroupNameFormat = "'v'V");
builder.Services.AddOpenApi("v1");
builder.Services.AddOpenApi("v2");
```

## How it works

### Why version an API?

Your Vue front end, a mobile app that people haven't updated for months, and a partner's integration might all call the same API. You can deploy a new front end the same day as the API, but you **can't** force everyone else to update. Versioning lets you change the API without breaking the callers you don't control.

### Is it a breaking change?

| Change | Breaking? | Why |
|---|---|---|
| Add a new endpoint | No | Old clients don't call it |
| Add an **optional** field to a request | No | Old clients just don't send it |
| Add a field to a response | Usually no | Well-written clients ignore unknown fields |
| Remove or rename a field | **Yes** | Clients reading it get nothing |
| Change a field's type (`price: 24.99` → `price: { amount, currency }`) | **Yes** | Clients can't read the new shape |
| Make an optional request field **required** | **Yes** | Old requests now fail validation |
| Change what a value means (pence instead of pounds) | **Yes** | Quietly wrong data, the worst kind |
| Change a status code or error format | **Yes** | Client error handling stops working |

> **Tip:** The best version is the one you don't need. Prefer **adding** over changing: add `priceDetails` next to `price` rather than replacing it.

### Ways to say which version

| Strategy | Example | Good | Not so good |
|---|---|---|---|
| **URL segment** | `GET /api/v2/products/1` | Obvious, easy to test in a browser, easy to route and cache | The URL of a resource changes between versions |
| Query string | `GET /api/products/1?api-version=2.0` | Easy to add; URL path stays the same | Easy to forget; optional by nature |
| Header | `X-Api-Version: 2.0` | Clean URLs | Hidden; harder to test and to cache |
| Media type | `Accept: application/json;v=2.0` | "Most RESTful" | The hardest for clients to get right |

**URL segment** versioning is the most common choice and the easiest to learn. Whatever you pick, be **consistent** across the whole API.

## Quick recap

- Version an API when clients you don't control rely on it, and only for breaking changes (removing, renaming, retyping, newly required, changed meaning).
- `Asp.Versioning.Http` (Minimal API) or `.Mvc` (controllers); `AddApiVersioning` with a default version and `ReportApiVersions`.
- Minimal API: `NewVersionedApi()` + groups with `HasApiVersion` / `HasDeprecatedApiVersion`. Controller: `[ApiVersion]` on the class, `[MapToApiVersion]` on actions.
- URL segment (`/api/v{version:apiVersion}/…`) is the clearest strategy.
- Share business logic; only DTOs and routes differ. Deprecate, announce a date, measure, remove.
