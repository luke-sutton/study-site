# Common Tasks

> **Remember:** A quick reference for everyday API jobs: map an endpoint with `app.MapGet`, group endpoints with `MapGroup` in their own file, bind route and query values to parameters, return `TypedResults`, validate DTOs, read settings with the options pattern, inject services, use EF Core, protect endpoints with `RequireAuthorization()`, log with `ILogger<T>`, call other APIs with a typed `HttpClient` and let browsers call you with CORS. Each section links to the page that explains it properly.

## Create an endpoint

An endpoint is a **route + HTTP method** mapped to a lambda or method with `app.MapGet`, `MapPost`, `MapPut` or `MapDelete`. Add it to `Program.cs` before `app.Run()`:

```csharp
app.MapGet("/hello", () => "Hello!");                                   // text
app.MapGet("/products/{id:int}", (int id) => new Product(id, "Desk lamp", 24.99m));   // JSON

record Product(int Id, string Name, decimal Price);
```

More in [Minimal APIs](/notes/dotnet-api/minimal-apis). For classes with attributes instead, see [Controller APIs](/notes/dotnet-api/controller-apis).

## Move endpoints into their own file

Group a feature's endpoints with an **extension method** and **`MapGroup`**, then call it from `Program.cs`:

```csharp
// Features/Products/ProductEndpoints.cs
public static class ProductEndpoints
{
    public static RouteGroupBuilder MapProductEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/products").WithTags("Products");   // shared prefix and settings
        group.MapGet("/", GetAll);
        group.MapGet("/{id:int}", GetById);
        return group;
    }

    static Ok<List<Product>> GetAll(ProductStore store) => TypedResults.Ok(store.All());

    static Results<Ok<Product>, NotFound> GetById(int id, ProductStore store) =>
        store.Find(id) is { } p ? TypedResults.Ok(p) : TypedResults.NotFound();
}

// Program.cs
app.MapProductEndpoints();
```

Where the file goes: [Folder Structure](/notes/dotnet-api/folder-structure).

## Read a value from the URL or query string

This is **parameter binding**: a parameter whose name matches a `{route}` value comes from the URL path; other simple parameters come from the query string:

```csharp
// GET /orders/42/lines?page=2
app.MapGet("/orders/{orderId:int}/lines", (int orderId, int page = 1) => $"Order {orderId}, page {page}");
```

> **Gotcha:** A non-nullable parameter with no default is **required**: leave out `?page=` on `(int page)` and the caller gets a 400. Use `int page = 1` or `int? page`.

More in [Minimal APIs](/notes/dotnet-api/minimal-apis).

## Accept JSON in a request

A parameter of a class or record type is read from the **JSON request body**. Use a **DTO** that has only the fields the caller may send:

```csharp
app.MapPost("/products", (CreateProduct dto, ProductStore store) =>
{
    var product = store.Add(dto.Name, dto.Price);
    return TypedResults.Created($"/products/{product.Id}", product);
});

public record CreateProduct(string Name, decimal Price);
```

> **Gotcha:** The caller must send `Content-Type: application/json`, or they get **415 Unsupported Media Type**.

More in [Serialisation & Deserialisation](/notes/dotnet-api/serialisation-and-deserialisation).

## Return the right status code

Return a **`TypedResults`** helper, and list the possible results in the return type when there's more than one:

```csharp
app.MapDelete("/products/{id:int}", Results<NoContent, NotFound> (int id, ProductStore store) =>
    store.Remove(id) ? TypedResults.NoContent() : TypedResults.NotFound());
```

| Situation | Helper | Status |
|---|---|---|
| Here's the data | `TypedResults.Ok(value)` | 200 |
| Created something | `TypedResults.Created(url, value)` | 201 + `Location` |
| Done, nothing to return | `TypedResults.NoContent()` | 204 |
| Bad input | `TypedResults.BadRequest(...)` / `ValidationProblem(...)` | 400 |
| Doesn't exist | `TypedResults.NotFound()` | 404 |
| Clashes with existing data | `TypedResults.Conflict(...)` | 409 |

Controllers use `Ok()`, `CreatedAtAction()`, `NotFound()` and friends instead ([Controller APIs](/notes/dotnet-api/controller-apis)).

## Reject invalid input

**Validation** with data annotations: put the rules on the DTO and, for Minimal APIs on .NET 10, turn validation on once. Invalid requests get a 400 with the errors before your code runs:

```csharp
builder.Services.AddValidation();
builder.Services.AddProblemDetails();

public record CreateProduct([Required, StringLength(100)] string Name, [Range(0.01, 10_000)] decimal Price);
```

> **Gotcha:** Make the DTO `public`. `AddValidation()` quietly skips non-public types, so an `internal` record is never checked.

Controllers with `[ApiController]` do this automatically. More in [Input Validation](/notes/dotnet-api/input-validation).

## Read a setting from configuration

Use the **options pattern**: put the setting in `appsettings.json`, bind its section to a class, and inject `IOptions<T>`:

```json
{ "Shipping": { "FreeOver": 200 } }
```

```csharp
builder.Services.AddOptions<ShippingOptions>()
    .Bind(builder.Configuration.GetSection("Shipping"))
    .ValidateDataAnnotations()
    .ValidateOnStart();

app.MapGet("/shipping", (IOptions<ShippingOptions> options) => new { freeOver = options.Value.FreeOver });

public class ShippingOptions
{
    [Range(0, 10_000)] public decimal FreeOver { get; set; }
}
```

On a server, override it with the environment variable `Shipping__FreeOver`. More in [Configuration & Environment Variables](/notes/dotnet-api/configuration-and-environment-variables).

## Use a service in an endpoint

**Dependency injection**: register the class once, then ask for it as a parameter (or in a class's constructor):

```csharp
builder.Services.AddScoped<PriceCalculator>();

app.MapGet("/price", (decimal total, PriceCalculator calculator) => calculator.Calculate(total));

public class PriceCalculator
{
    public decimal Calculate(decimal total) => total > 200 ? total * 0.9m : total;
}
```

> **Gotcha:** If the class isn't registered, Minimal APIs assume a class parameter is the **JSON body**, and a GET endpoint fails with "Body was inferred but the method does not allow inferred body parameters". Check the `builder.Services` line.

More in [Dependency Injection & Middleware](/notes/dotnet-api/dependency-injection-and-middleware).

## Save and load data with EF Core

**Entity Framework Core**: ask for the `DbContext`, query with LINQ and save with `SaveChangesAsync()`:

```csharp
app.MapGet("/products/{id:int}", async Task<Results<Ok<ProductDto>, NotFound>> (int id, ShopDb db) =>
    await db.Products
        .Where(p => p.Id == id)
        .Select(p => new ProductDto(p.Id, p.Name, p.Price))
        .FirstOrDefaultAsync() is { } dto ? TypedResults.Ok(dto) : TypedResults.NotFound());

app.MapPost("/products", async (CreateProduct input, ShopDb db) =>
{
    var product = new Product { Name = input.Name, Price = input.Price };
    db.Products.Add(product);
    await db.SaveChangesAsync();
    return TypedResults.Created($"/products/{product.Id}", new ProductDto(product.Id, product.Name, product.Price));
});
```

After changing an entity, add a migration: `dotnet ef migrations add AddProductStock` then `dotnet ef database update`. More in [Entity Framework Core](/notes/dotnet-api/entity-framework-core).

## Require the caller to be signed in

**Authorisation**: add `RequireAuthorization()` to an endpoint or a whole group (or `[Authorize]` on a controller). Callers without a valid token get 401:

```csharp
builder.Services.AddAuthentication().AddJwtBearer();   // settings from configuration
builder.Services.AddAuthorization();

var account = app.MapGroup("/account").RequireAuthorization();
account.MapGet("/orders", () => "Your orders");

app.MapDelete("/admin/products/{id:int}", (int id) => TypedResults.NoContent())
   .RequireAuthorization(p => p.RequireRole("Admin"));   // signed in but not Admin → 403
```

More in [Security & Authentication](/notes/dotnet-api/security-and-authentication).

## Find out who is calling

The signed-in caller is a **`ClaimsPrincipal`**: ask for one as a parameter (in a controller, use `User`):

```csharp
app.MapGet("/me", (ClaimsPrincipal user) => new
{
    id = user.FindFirstValue(ClaimTypes.NameIdentifier),
    isAdmin = user.IsInRole("Admin"),
}).RequireAuthorization();
```

> **Gotcha:** A JWT's `sub` claim arrives as `ClaimTypes.NameIdentifier`, so `user.FindFirstValue("sub")` is `null`.

More in [Security & Authentication](/notes/dotnet-api/security-and-authentication).

## Log something

**Logging**: ask for an `ILogger<T>` and use a **message template** with named placeholders:

```csharp
app.MapPost("/orders", (CreateOrder order, ILogger<Program> logger) =>
{
    logger.LogInformation("Order placed by customer {CustomerId}", order.CustomerId);
    return TypedResults.Accepted("/orders/1");
});

record CreateOrder(int CustomerId);
```

> **Gotcha:** Don't use `$"…{order.CustomerId}"` in log calls: the value is then just text, not a searchable field. And never log passwords or tokens.

More in [Logging](/notes/dotnet-api/logging).

## Call another API

Register a **typed `HttpClient`** with `AddHttpClient<T>` and use the JSON helpers:

```csharp
builder.Services.AddHttpClient<WeatherClient>(c => c.BaseAddress = new Uri("https://api.weather.example/"));

app.MapGet("/weather/{city}", async (string city, WeatherClient weather, CancellationToken ct) =>
    await weather.GetAsync(city, ct));

public class WeatherClient(HttpClient http)
{
    public Task<Forecast?> GetAsync(string city, CancellationToken ct) =>
        http.GetFromJsonAsync<Forecast>($"forecast/{Uri.EscapeDataString(city)}", ct);
}

public record Forecast(string City, int TemperatureC);
```

More in [APIs & Real-time](/notes/dotnet-api/apis-and-real-time), including retries with `AddStandardResilienceHandler()`.

## Return errors as JSON

**Problem Details**: register it and add the exception handler, so unhandled exceptions and empty error responses become JSON with no stack trace:

```csharp
builder.Services.AddProblemDetails();

var app = builder.Build();
app.UseExceptionHandler();   // first, so it catches errors from everything after it
app.UseStatusCodePages();
```

More in [Dependency Injection & Middleware](/notes/dotnet-api/dependency-injection-and-middleware).

## Let a front end on another site call the API

**CORS**: allow the front end's exact origin, and add the middleware:

```csharp
builder.Services.AddCors(o => o.AddPolicy("Frontend", p => p
    .WithOrigins("https://shop.example.com")
    .AllowAnyHeader()
    .AllowAnyMethod()));

var app = builder.Build();
app.UseCors("Frontend");
```

> **Gotcha:** CORS only matters to browsers. It doesn't stop other servers or `curl`, so it's no substitute for authentication.

More in [Security & Authentication](/notes/dotnet-api/security-and-authentication).

## Quick recap

- Endpoints: `app.MapGet/MapPost/…`; group a feature with `MapGroup` in an extension method.
- Route `{values}` and query strings bind to parameters; DTO parameters come from the JSON body.
- Return `TypedResults` (`Ok`, `Created`, `NoContent`, `NotFound`…); validate DTOs with `AddValidation()`.
- Settings via the options pattern; services via DI; data via EF Core with DTO projections.
- `RequireAuthorization()` and `ClaimsPrincipal` for signed-in callers; `ILogger<T>` with templates.
- Typed `HttpClient`s for other APIs; Problem Details for errors; CORS for browser front ends.
