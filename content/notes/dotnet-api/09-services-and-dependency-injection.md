# Services & Dependency Injection

> **Remember:** Put business logic in **service classes** and let **dependency injection (DI)** create them. Register each service once on `builder.Services` with a **lifetime**: transient (every time), **scoped** (one per request; `DbContext`) or singleton (one for the app, must be thread-safe). Minimal API endpoints ask for services as **parameters**; controllers and other classes ask in their **constructor**. Never inject a scoped service into a singleton.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Add a service | `builder.Services.AddScoped<OrderService>();` before `builder.Build()` |
| Register behind an interface | `AddScoped<IOrderRepository, SqlOrderRepository>()` |
| Use it in a Minimal API endpoint | A parameter: `(OrderService orders) => …` |
| Use it in a controller | The constructor: `public class OrdersController(OrderService orders) : ControllerBase` |
| Use it in another service | The constructor: `public class OrderService(IOrderRepository repo)` |
| One per request | `AddScoped` |
| One for the whole app | `AddSingleton` (thread-safe only) |
| A new one every time | `AddTransient` |
| Use a scoped service from a singleton | Inject `IServiceScopeFactory`, `CreateScope()`, resolve inside it |
| Register a feature's services together | An `AddProducts(this IServiceCollection services)` extension method |
| Choose between implementations by name | `AddKeyedScoped<IFileStore, BlobFileStore>("blob")` + `[FromKeyedServices("blob")]` |
| Replace a service in tests | `services.RemoveAll<IEmailSender>(); services.AddSingleton<IEmailSender, FakeEmailSender>();` |
| Fix "Unable to resolve service for type…" | Register that type, with the same interface the constructor asks for |

## Add a service and use it

Move business logic out of endpoints into a **service class**, register it, and ask for it where you need it:

```csharp
// Features/Orders/OrderService.cs
public class OrderService(ShopDb db, TimeProvider clock)
{
    public async Task<Order> PlaceAsync(PlaceOrder dto, CancellationToken ct)
    {
        var order = new Order { CustomerId = dto.CustomerId, Total = dto.Total, PlacedAt = clock.GetUtcNow() };
        db.Orders.Add(order);
        await db.SaveChangesAsync(ct);
        return order;
    }
}
```

```csharp
// Program.cs: register before builder.Build()
builder.Services.AddScoped<OrderService>();
builder.Services.AddSingleton(TimeProvider.System);   // the built-in clock, easy to fake in tests
```

**Minimal API:** ask for it as a parameter:

```csharp
app.MapPost("/orders", async (PlaceOrder dto, OrderService orders, CancellationToken ct) =>
{
    var order = await orders.PlaceAsync(dto, ct);
    return TypedResults.Created($"/orders/{order.Id}", order);
});
```

**Controller:** ask for it in the constructor. A new controller is created for each request, so it can hold scoped services:

```csharp
[ApiController]
[Route("api/orders")]
public class OrdersController(OrderService orders) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Place(PlaceOrder dto, CancellationToken ct)
    {
        var order = await orders.PlaceAsync(dto, ct);
        return Created($"/api/orders/{order.Id}", order);
    }
}
```

The container builds the whole chain for you: asking for `OrderService` creates a `ShopDb` and gets the `TimeProvider` first, and passes them in.

> **Gotcha:** If something asks for a service that isn't registered, it fails when created: "Unable to resolve service for type 'IOrderRepository' while attempting to activate 'OrderService'". Check the `builder.Services` line exists and uses the **same type** the constructor asks for (the interface, not the class).

## Choose a lifetime

```csharp
builder.Services.AddTransient<IPriceFormatter, PriceFormatter>();
builder.Services.AddScoped<IOrderRepository, SqlOrderRepository>();
builder.Services.AddSingleton<IExchangeRates, CachedExchangeRates>();
```

| Lifetime | One instance per… | Typical use |
|---|---|---|
| **Transient** | Every time it's asked for | Small, stateless helpers |
| **Scoped** | HTTP request (shared by everything in that request) | `DbContext`, services that use it, the current user's data |
| **Singleton** | The whole app, for as long as it runs | Caches, clients that are safe to share, settings; must be **thread-safe** |

If you're not sure, **scoped** is the safe default for a service that uses the database.

> **Gotcha (captive dependency):** Never inject a **scoped** service into a **singleton**. The singleton lives for ever, so it would keep the first request's `DbContext` for ever. In Development, ASP.NET Core checks this and throws "Cannot consume scoped service … from singleton …".

## Swap an implementation behind an interface

Ask for an **interface**, and the registration decides which class you get. Changing one line swaps it everywhere:

```csharp
public interface IEmailSender
{
    Task SendAsync(string to, string subject, string body, CancellationToken ct = default);
}

if (builder.Environment.IsDevelopment())
    builder.Services.AddSingleton<IEmailSender, ConsoleEmailSender>();   // just logs the email
else
    builder.Services.AddSingleton<IEmailSender, SmtpEmailSender>();
```

Interfaces are worth it for things that talk to the **outside world** (email, files, payments, other APIs), because those are what tests need to fake. A plain business service with one implementation doesn't need one.

## Use a scoped service from a singleton

A singleton, such as a [background service](/notes/dotnet-api/background-jobs-files-and-email), can't take a scoped service in its constructor. Create a **scope** and resolve it inside:

```csharp
public class NightlyReport(IServiceScopeFactory scopeFactory)
{
    public async Task RunAsync(CancellationToken ct)
    {
        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ShopDb>();
        // … use db; it's disposed with the scope
    }
}
```

## Register a feature's services in one place

Keep `Program.cs` short: each feature gets an extension method, next to its endpoints or controller:

```csharp
// Features/Products/ProductServices.cs
namespace ShopApi.Features.Products;

public static class ProductServices
{
    public static IServiceCollection AddProducts(this IServiceCollection services)
    {
        services.AddScoped<ProductService>();
        services.AddScoped<IProductImageStore, BlobProductImageStore>();
        return services;
    }
}

// Program.cs
builder.Services.AddProducts();
```

## Choose between implementations by name

**Keyed services** register several implementations of one interface, each with a key:

```csharp
builder.Services.AddKeyedSingleton<IFileStore, BlobFileStore>("blob");
builder.Services.AddKeyedSingleton<IFileStore, LocalFileStore>("local");
```

```csharp
// Minimal API
app.MapPost("/files", ([FromKeyedServices("blob")] IFileStore store, IFormFile file) => …);

// Controller (or any class): in the constructor
public class FilesController([FromKeyedServices("blob")] IFileStore store) : ControllerBase { … }
```

## Get a service where you can't inject it

Inside a request, `HttpContext.RequestServices` resolves from the request's scope. At start-up (after `Build()`), use a scope from `app.Services`, for example to apply migrations:

```csharp
var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<ShopDb>();
    await db.Database.MigrateAsync();   // fine for development; see Build & Deploy for production
}
```

Use this sparingly: asking the container for things all over the code ("service locator") hides what a class depends on.

## How it works

### Why dependency injection?

Without DI, a class creates its own helpers, so it's tied to them and hard to test:

```csharp
// Without DI: OrderService always uses the real SQL repository
public class OrderService
{
    private readonly SqlOrderRepository _repo = new SqlOrderRepository();
}

// With DI: OrderService asks for "something that stores orders"
public class OrderService(IOrderRepository repo)
{
    // ASP.NET Core passes in whatever IOrderRepository is registered
}
```

- **Loose coupling:** swap the SQL repository for another one by changing one line of registration.
- **Testability:** a test can pass in a fake repository (see [Testing](/notes/dotnet-api/testing)).
- **One place** decides how long each object lives.

### Scopes

Each request gets its own **scope**. Two classes that both ask for a scoped `IOrderRepository` during one request share the same instance, and the next request gets a new one. When the request ends, the scope is disposed, and so is every scoped and transient service it created that implements `IDisposable`.

```text
Singleton  ──────────────────────────────────────────── (whole app)
Scoped       [ request 1 ]      [ request 2 ]      [ request 3 ]
Transient     •  •  •             •  •               •  •  •    (each time it's asked for)
```

A service may only depend on services that live **at least as long** as it does: singletons on singletons; scoped on scoped or singletons; transient on anything.

### Other registrations you'll meet

```csharp
builder.Services.AddDbContext<ShopDb>(…);                         // scoped DbContext (Database with EF Core)
builder.Services.AddHttpClient<WeatherClient>();                   // a typed HttpClient (Calling Other APIs)
builder.Services.AddHostedService<CleanupWorker>();                // a background service
builder.Services.Configure<EmailOptions>(builder.Configuration.GetSection("Email"));   // options (Configuration)
builder.Services.TryAddScoped<IClock, Clock>();                    // only if nothing is registered yet
```

## Quick recap

- Business logic goes in service classes; register them on `builder.Services` before `Build()`.
- Minimal API: services as endpoint parameters. Controllers and classes: constructor parameters.
- Lifetimes: transient (every time), **scoped** (per request; `DbContext`), singleton (whole app, thread-safe).
- No scoped service inside a singleton; create a scope with `IServiceScopeFactory` instead.
- Interfaces for outside-world services, so they can be swapped and faked; keyed services for several implementations.
- One `AddFeature()` extension per feature keeps `Program.cs` short.
