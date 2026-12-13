# Requests & Responses

> **Remember:** Return the right **status code** with `TypedResults` (Minimal APIs) or `ControllerBase` helpers (controllers), and list every outcome in the return type (`Results<Ok<T>, NotFound>` / `ActionResult<T>`). Errors are **Problem Details** JSON. ASP.NET Core reads and writes JSON with **web defaults** (camelCase, case-insensitive); a bare `JsonSerializer` call doesn't. Shape JSON with **DTOs**, return lists a **page** at a time, and configure JSON once for the whole API.

## Cheat sheet

| I want to… | Minimal API | Controller |
|---|---|---|
| 200 with JSON | `TypedResults.Ok(product)` (or just `return product`) | `return product;` / `Ok(product)` |
| 201 + `Location` | `TypedResults.Created($"/products/{id}", p)` / `CreatedAtRoute(…)` | `CreatedAtAction(nameof(Get), new { id }, p)` |
| 204, no body | `TypedResults.NoContent()` | `NoContent()` |
| 400 / 404 / 409 | `TypedResults.BadRequest()`, `NotFound()`, `Conflict()` | `BadRequest()`, `NotFound()`, `Conflict()` |
| An error as Problem Details | `TypedResults.Problem("…", statusCode: 502)` | `Problem("…", statusCode: 502)` |
| Say "a product or 404" | `Results<Ok<Product>, NotFound>` | `ActionResult<Product>` |
| Return a page of a list | `Skip((page - 1) * size).Take(size)` + a `PagedResult<T>` | Same |
| Send a file | `TypedResults.File(bytes, "text/csv", "orders.csv")` | `File(bytes, "text/csv", "orders.csv")` |
| Set a response header | `context.Response.Headers["X-Total-Count"] = "42"` | `Response.Headers["X-Total-Count"] = "42"` |
| Enums as strings, skip nulls | `ConfigureHttpJsonOptions(o => …)` | `AddControllers().AddJsonOptions(o => …)` |
| Rename / hide a property | `[JsonPropertyName("x")]` / `[JsonIgnore]` (better: a DTO) | Same |
| Require a property in the JSON | `[JsonRequired]` or a `required` member | Same |
| Serialise JSON myself | `JsonSerializer.Serialize(x, new JsonSerializerOptions(JsonSerializerDefaults.Web))` | Same |
| Let people browse and try the API | Scalar: `app.MapScalarApiReference()` | Same |

## Return the right status code

**Minimal API:** return a **`TypedResults`** value:

```csharp
TypedResults.Ok(product)                          // 200 with JSON
TypedResults.Created($"/products/{id}", product)  // 201 + Location header
TypedResults.Accepted($"/jobs/{jobId}")           // 202: started, not finished
TypedResults.NoContent()                          // 204, no body
TypedResults.BadRequest(error)                    // 400
TypedResults.Unauthorized()                       // 401
TypedResults.Forbid()                             // 403
TypedResults.NotFound()                           // 404
TypedResults.Conflict(error)                      // 409
TypedResults.Problem("Payment failed", statusCode: 502)   // Problem Details JSON
```

`Results.Ok(…)` does the same as `TypedResults.Ok(…)` but returns the general `IResult` type. **`TypedResults`** returns specific types (`Ok<Product>`, `NotFound`), which the OpenAPI document and unit tests can see. Add `using Microsoft.AspNetCore.Http.HttpResults;` for the result types.

**Controller:** `ControllerBase` has a helper for each:

```csharp
return Ok(product);                                           // 200 (or just: return product;)
return CreatedAtAction(nameof(Get), new { id = p.Id }, p);    // 201 + Location
return Accepted();                                            // 202
return NoContent();                                           // 204
return BadRequest(error);                                     // 400
return Unauthorized();                                        // 401
return Forbid();                                              // 403
return NotFound();                                            // 404
return Conflict(error);                                       // 409
return Problem("Payment failed", statusCode: 502);            // Problem Details JSON
```

With `[ApiController]`, error helpers such as `NotFound()` send a Problem Details body (`type`, `title`, `status`, `traceId`); a Minimal API's `TypedResults.NotFound()` sends an empty body unless you add `AddProblemDetails()` and `UseStatusCodePages()` ([Errors & Logging](/notes/dotnet-api/errors-and-logging)).

| Code | Use it when |
|---|---|
| **200 OK** | A read, or an update that returns the new data |
| **201 Created** | A new resource was made; send its URL in `Location` |
| **202 Accepted** | The work was queued and will finish later |
| **204 No Content** | It worked and there's nothing to return (update, delete) |
| **400 Bad Request** | The request is malformed or fails validation |
| **401 Unauthorized** | The caller isn't signed in |
| **403 Forbidden** | Signed in, but not allowed |
| **404 Not Found** | No such resource |
| **409 Conflict** | It clashes with the current state (duplicate, edited by someone else) |
| **422 Unprocessable Content** | Valid shape, but a business rule says no (some APIs use 400 for this too) |
| **429 Too Many Requests** | Rate limit hit |
| **500 Internal Server Error** | A bug; never send this on purpose |

## Return one of several results

An endpoint that can answer "here it is" **or** "not found" should say so in its return type, so the compiler checks it and OpenAPI documents both.

**Minimal API:** `Results<…>` lists each possible result:

```csharp
app.MapGet("/products/{id:int}", Results<Ok<Product>, NotFound> (int id, ProductStore store) =>
    store.Find(id) is { } product
        ? TypedResults.Ok(product)
        : TypedResults.NotFound());
```

**Controller:** `ActionResult<T>` means "a `T`, or any status code":

```csharp
[HttpGet("{id:int}")]
public ActionResult<Product> Get(int id) =>
    store.Find(id) is { } product ? product : NotFound();
```

| Controller return type | Use when |
|---|---|
| **`ActionResult<T>`** | The action returns a `T` **or** a status code. You can `return product;` directly |
| `IActionResult` | There's no single body type (`NoContent()` or `NotFound()`) |
| `T` on its own | It always succeeds with 200 |

### Async endpoints

Anything that waits on a database or another service should be `async` and take the request's `CancellationToken`, which fires if the caller gives up:

```csharp
// Minimal API
app.MapGet("/products/{id:int}", async Task<Results<Ok<Product>, NotFound>> (int id, ProductService service, CancellationToken ct) =>
    await service.FindAsync(id, ct) is { } p ? TypedResults.Ok(p) : TypedResults.NotFound());

// Controller
[HttpGet("{id:int}")]
public async Task<ActionResult<Product>> Get(int id, CancellationToken ct) =>
    await service.FindAsync(id, ct) is { } p ? p : NotFound();
```

## Return a list one page at a time

Never return a whole table: one day it has a million rows. Return a page, with enough information to ask for the next one:

```csharp
// Features/Products/PagedResult.cs
public record PagedResult<T>(IReadOnlyList<T> Items, int Page, int PageSize, int TotalCount);
```

**Minimal API:**

```csharp
app.MapGet("/api/products", async (ShopDb db, int page = 1, int pageSize = 20) =>
{
    page = Math.Max(page, 1);
    pageSize = Math.Clamp(pageSize, 1, 100);                     // never trust the client's page size

    var query = db.Products.AsNoTracking().OrderBy(p => p.Id);   // paging needs a stable order
    var items = await query
        .Skip((page - 1) * pageSize)
        .Take(pageSize)
        .Select(p => new ProductDto(p.Id, p.Name, p.Price))
        .ToListAsync();

    return TypedResults.Ok(new PagedResult<ProductDto>(items, page, pageSize, await query.CountAsync()));
});
```

**Controller:** the same body in an action:

```csharp
[HttpGet]
public async Task<PagedResult<ProductDto>> List(int page = 1, int pageSize = 20)
{
    page = Math.Max(page, 1);
    pageSize = Math.Clamp(pageSize, 1, 100);

    var query = db.Products.AsNoTracking().OrderBy(p => p.Id);
    var items = await query.Skip((page - 1) * pageSize).Take(pageSize)
        .Select(p => new ProductDto(p.Id, p.Name, p.Price)).ToListAsync();

    return new PagedResult<ProductDto>(items, page, pageSize, await query.CountAsync());
}
```

```text
GET /api/products?page=2&pageSize=2  →  {"items":[{"id":3,…},{"id":4,…}],"page":2,"pageSize":2,"totalCount":5}
```

**Cursor (keyset) paging** asks for "the 20 after id 4180" (`WHERE Id > @lastId ORDER BY Id`) instead of "skip 40,000 rows". It stays fast on huge tables and doesn't skip or repeat rows when new ones are added, but clients can't jump to page 37.

## Filter and sort with the query string

Filters and sorting are optional query parameters. Build the query up step by step; EF Core turns it into one SQL statement:

```csharp
// GET /api/products?search=lamp&maxPrice=50&sort=-price
var query = db.Products.AsNoTracking();

if (!string.IsNullOrWhiteSpace(search)) query = query.Where(p => p.Name.Contains(search));
if (maxPrice is not null) query = query.Where(p => p.Price <= maxPrice);

query = sort switch                                  // only allow the sorts you expect
{
    "price" => query.OrderBy(p => p.Price),
    "-price" => query.OrderByDescending(p => p.Price),
    _ => query.OrderBy(p => p.Name),
};
```

With many filters, put them in a record and bind it with `[AsParameters]` (Minimal API) or `[FromQuery]` (controller): see [Endpoints & Routing](/notes/dotnet-api/endpoints-and-routing#many-parameters-in-one-type).

> **Warning:** Never build `ORDER BY` from a raw query value (`OrderBy(sort)` with dynamic LINQ or string SQL). Map the allowed values, as above.

## Send a file

**Minimal API:**

```csharp
app.MapGet("/orders/export", async (OrderService orders) =>
{
    byte[] csv = await orders.ExportCsvAsync();
    return TypedResults.File(csv, "text/csv", "orders.csv");   // the file name makes it a download
});

app.MapGet("/photos/{name}", (string name) =>
    TypedResults.PhysicalFile(Path.Combine("/var/photos", Path.GetFileName(name)), "image/jpeg"));
```

**Controller:**

```csharp
[HttpGet("export")]
public async Task<IActionResult> Export()
{
    byte[] csv = await orders.ExportCsvAsync();
    return File(csv, "text/csv", "orders.csv");
}
```

For big files, pass a `Stream` instead of a `byte[]`, so the whole file isn't loaded into memory. Uploads and file storage are in [Background Jobs, Files & Email](/notes/dotnet-api/background-jobs-files-and-email).

> **Warning:** `Path.GetFileName(name)` stops a request for `../../etc/passwd` escaping the folder.

## Set a response header

```csharp
// Minimal API: ask for HttpContext (or HttpResponse)
app.MapGet("/api/orders", (HttpResponse response, OrderService orders) =>
{
    var list = orders.All();
    response.Headers["X-Total-Count"] = list.Count.ToString();
    return TypedResults.Ok(list);
});

// Controller: Response is a property
[HttpGet]
public List<Order> List()
{
    var list = orders.All();
    Response.Headers["X-Total-Count"] = list.Count.ToString();
    return list;
}
```

A browser front end on another site can only read custom headers listed in CORS `WithExposedHeaders("X-Total-Count")` ([Sign-in & Security](/notes/dotnet-api/sign-in-and-security)).

## Configure JSON for the whole API

Configure JSON once, in `Program.cs`. The two styles use different methods with the same options:

```csharp
using System.Text.Json.Serialization;

// Minimal API
builder.Services.ConfigureHttpJsonOptions(o =>
{
    o.SerializerOptions.Converters.Add(new JsonStringEnumConverter());               // "Home" instead of 0
    o.SerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull; // leave out nulls
});

// Controller
builder.Services.AddControllers().AddJsonOptions(o =>
{
    o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
    o.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
});
```

A product is now returned as:

```json
{ "id": 1, "name": "Desk lamp", "price": 24.99, "category": "Home" }
```

> **Gotcha:** In an app with both Minimal API endpoints and controllers, each style only uses its own setting: configure both.

> **Note:** Enums as **strings** are easier to read and safer: adding a new value in the middle of the enum doesn't silently change what `2` means.

## Rename or hide a property in the JSON

```csharp
public class User
{
    public int Id { get; set; }

    [JsonPropertyName("email_address")]   // a different name in JSON
    public string Email { get; set; } = "";

    [JsonIgnore]                           // never written or read
    public string PasswordHash { get; set; } = "";

    public string DisplayName { get; set; } = "";
}
// {"id":7,"email_address":"ann@example.com","displayName":"Ann"}
```

| Attribute | Effect |
|---|---|
| `[JsonPropertyName("x")]` | Use `x` as the JSON name |
| `[JsonIgnore]` | Leave the property out (also `Condition = WhenWritingNull`) |
| `[JsonRequired]` | Fail if the property is **missing** from the JSON |
| `[JsonPropertyOrder(1)]` | Control the order of properties |
| `[JsonConverter(typeof(…))]` | Use a custom converter for this property or type |

> **Warning:** `[JsonIgnore]` on a class you also store in the database is a sticking plaster. The better fix is a **DTO** that simply doesn't have a `PasswordHash` property, so it can never leak by accident.

## Reject missing or unknown properties

By default, reading JSON is **forgiving**:

- A property **missing** from the JSON keeps its default (`0`, `false`, `null`). `{"email":"a@b.c"}` into a type with `bool AcceptTerms` gives `AcceptTerms = false`, without an error.
- An **extra** property that the type doesn't have is ignored.

Make it stricter when that matters:

```csharp
public class Signup
{
    public string Email { get; set; } = "";

    [JsonRequired]                     // missing → 400 Bad Request
    public bool AcceptTerms { get; set; }
}

builder.Services.ConfigureHttpJsonOptions(o =>
    o.SerializerOptions.UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow);   // unknown property → 400
```

`required` members in C# (`public required string Email { get; set; }`) are treated the same way as `[JsonRequired]`. Rules about **values** (an email that looks like one, a positive price) belong in [Input Validation](/notes/dotnet-api/input-validation).

## Send dates the right way

System.Text.Json writes dates in **ISO 8601** format, which every language can read:

```csharp
public record Event(string Title, DateTimeOffset StartsAt, DateOnly Day);
// {"title":"Launch","startsAt":"2026-03-01T09:30:00+00:00","day":"2026-03-01"}
```

- Use **`DateTimeOffset`** (or UTC `DateTime`) for moments in time, so the time zone isn't lost.
- Use **`DateOnly`** for dates without a time, such as a birthday.
- JavaScript's `JSON.parse` leaves dates as **strings**; the front end must convert them (see [Calling APIs](/notes/vue/calling-apis#turn-date-strings-into-dates) in Vue).

## Return different kinds of object in one list

If you return a `Shape[]` holding circles and squares, readers need to know which is which. Add a **type discriminator**:

```csharp
[JsonPolymorphic(TypeDiscriminatorPropertyName = "type")]
[JsonDerivedType(typeof(Circle), "circle")]
[JsonDerivedType(typeof(Square), "square")]
public abstract record Shape;
public record Circle(double Radius) : Shape;
public record Square(double Side) : Shape;

// [{"type":"circle","radius":2},{"type":"square","side":3}]
```

Only the types you list can be read back, which keeps it safe.

## Fix "a possible object cycle was detected"

Entities often point at each other ([Database with EF Core](/notes/dotnet-api/database-with-ef-core)): an `Order` has a `Customer`, and the `Customer` has a list of `Orders`. Serialising that loops for ever, so .NET throws **"A possible object cycle was detected"**.

- **Best fix:** return a DTO with only the fields the client needs. It also stops you leaking columns.
- **Quick fix:** `ReferenceHandler = ReferenceHandler.IgnoreCycles` in the JSON options.

## Serialise JSON yourself

Outside requests (writing a file, a cache, a message queue), call **`JsonSerializer`** directly. Pass the **web defaults**, or the names won't match what the API uses:

```csharp
using System.Text.Json;

var web = new JsonSerializerOptions(JsonSerializerDefaults.Web);   // in real code: one static field, reused

string json = JsonSerializer.Serialize(product, web);
// {"id":1,"name":"Desk lamp","price":24.99,"category":0,"notes":null}

Product? back = JsonSerializer.Deserialize<Product>(json, web);
```

> **Tip:** Create `JsonSerializerOptions` **once** and reuse it. Building a new one for every call is slow, because it caches type information internally.

### Faster: source generation

By default, System.Text.Json uses **reflection** to discover your properties at run time. A **source generator** does that work at compile time instead: faster start-up, less memory, and required for **Native AOT** apps.

```csharp
[JsonSerializable(typeof(Product))]
[JsonSerializable(typeof(List<Product>))]
public partial class AppJsonContext : JsonSerializerContext;

string json = JsonSerializer.Serialize(product, AppJsonContext.Default.Product);

// Use it for the whole API:
builder.Services.ConfigureHttpJsonOptions(o =>
    o.SerializerOptions.TypeInfoResolverChain.Insert(0, AppJsonContext.Default));
```

## Let people browse and try the API

The OpenAPI document (`/openapi/v1.json`) is read by tools rather than people. Add a page to browse and try it, such as **Scalar**:

```bash
dotnet add package Scalar.AspNetCore
```

```csharp
builder.Services.AddOpenApi();

var app = builder.Build();
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();               // /openapi/v1.json
    app.MapScalarApiReference();    // /scalar: browse and send requests
}
```

It works the same for both styles. Front ends can also **generate a typed client** from the document (for example with `openapi-typescript`), so their types always match the API.

## How it works

### Serialisation

**Serialisation** turns an object into text (usually JSON) to send or store; **deserialisation** turns the text back into an object. ASP.NET Core does both for every request: it deserialises the body into your DTO parameter and serialises whatever you return.

```text
Product object  ──serialise──▶  {"id":1,"name":"Desk lamp","price":24.99}  ──deserialise──▶  Product object
```

### Web defaults vs plain defaults

| | `JsonSerializer` on its own | ASP.NET Core (requests and responses) |
|---|---|---|
| Property names written as | `PascalCase` (`"Name"`) | **camelCase** (`"name"`) |
| Reading names | **Case-sensitive** | Case-**in**sensitive |
| Numbers in quotes (`"42"`) | Rejected | Accepted |

So `JsonSerializer.Deserialize<Product>("{\"id\":2,\"name\":\"Pen\"}")` with no options gives `Id = 0` and `Name = null`: the names don't match exactly, and **nothing fails**. That's why you pass `JsonSerializerDefaults.Web`.

### REST design checklist

| Concern | Recommendation |
|---|---|
| URLs | Plural nouns: `/api/orders`, `/api/orders/42/lines`; no verbs |
| Methods | GET read, POST create, PUT replace, PATCH partial update, DELETE remove |
| Status codes | 200, 201 + `Location`, 204, 400, 401, 403, 404, 409, 422, 429, 500 |
| Errors | **Problem Details** JSON (`type`, `title`, `status`, `detail`) everywhere |
| Filtering and sorting | Query string: `?status=paid&sort=-createdAt` |
| Paging | `?page=2&pageSize=20`, or a cursor `?after=abc123` for big tables |
| Versioning | `/api/v1/…` for breaking changes ([API Versioning](/notes/dotnet-api/api-versioning)) |
| Idempotency | GET, PUT and DELETE can be repeated safely; give POSTs that mustn't run twice (payments) an `Idempotency-Key` header |
| Bodies | Accept and return **DTOs**, never database entities |
| Documentation | An OpenAPI document and a page to try it |
| Caching | `ETag` / `Cache-Control`, output caching ([Caching & Performance](/notes/dotnet-api/caching-and-performance)) |

### Newtonsoft.Json

Older projects use **Newtonsoft.Json** (`JsonConvert.SerializeObject`). It has more features but is slower; System.Text.Json is the default for new code. Controllers can switch to it with `AddNewtonsoftJson()` if an old library depends on it.

> **Warning:** Never turn on Newtonsoft's `TypeNameHandling` (anything other than `None`) for data you don't control. It lets the JSON choose **which .NET type to create**, which attackers have used to run code on servers. This is **insecure deserialisation** (see [The OWASP Top 10](/notes/security/owasp-top-10)).

## Quick recap

- Minimal API: `TypedResults.Ok/Created/NoContent/NotFound/Problem…` and `Results<A, B>`; controller: `Ok()`, `CreatedAtAction()`, `NoContent()`, `NotFound()`, `Problem()` and `ActionResult<T>`.
- Make endpoints `async` and pass the `CancellationToken` on.
- Page lists with a capped page size and a stable order; filter and sort with allow-listed query values.
- `TypedResults.File` / `File()` for downloads; `Response.Headers` for headers.
- JSON: `ConfigureHttpJsonOptions` (Minimal API) or `AddJsonOptions` (controllers) for string enums and nulls; DTOs over `[JsonIgnore]`; `[JsonRequired]` and `UnmappedMemberHandling.Disallow` to be strict.
- `JsonSerializer` alone is PascalCase and case-sensitive: pass `JsonSerializerDefaults.Web`.
- ISO 8601 dates (`DateTimeOffset`, `DateOnly`); `[JsonPolymorphic]` for mixed lists; DTOs avoid cycles; source generation for speed.
