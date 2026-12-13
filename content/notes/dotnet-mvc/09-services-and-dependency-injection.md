# Services & Dependency Injection

> **Remember:** Put business logic and data access in **service classes**, not controllers, and let **dependency injection (DI)** create them. Register each one in `Program.cs` with a **lifetime**: transient (every time), **scoped** (one per request; `DbContext`) or singleton (one for the app, must be thread-safe). Controllers ask for services in their **constructor**; `[FromServices]` suits one action and `@inject` a view. Never inject a scoped service into a singleton.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Add a service | `builder.Services.AddScoped<IProductService, ProductService>();` before `builder.Build()` |
| Use it in a controller | The constructor: `public class ProductsController(IProductService products) : Controller` |
| Use it in one action only | A parameter: `[FromServices] IReportBuilder reports` |
| Use it in a view | `@inject IOptions<ShopOptions> Shop` |
| Use it in a view component or filter | The constructor, like a controller |
| One per request | `AddScoped` |
| One for the whole app | `AddSingleton` (thread-safe only) |
| A new one every time | `AddTransient` |
| Use a scoped service from a singleton | Inject `IServiceScopeFactory`, `CreateScope()`, resolve inside it |
| Register a feature's services together | An `AddProducts(this IServiceCollection services)` extension method |
| Choose between implementations by name | `AddKeyedScoped<IFileStore, BlobFileStore>("blob")` + `[FromKeyedServices("blob")]` |
| Fix "Unable to resolve service for type…" | Register that type, with the same interface the constructor asks for |

## Add a service and use it

Move business rules and database code out of controllers into a **service**, register it, and ask for it:

```csharp
// Services/IProductService.cs
public interface IProductService
{
    Task<List<ProductSummary>> GetAllAsync();
    Task<ProductDetails?> GetAsync(int id);
}

// Services/ProductService.cs
public class ProductService(AppDbContext db) : IProductService
{
    public Task<List<ProductSummary>> GetAllAsync() =>
        db.Products.AsNoTracking()
            .OrderBy(p => p.Name)
            .Select(p => new ProductSummary(p.Id, p.Name, p.Price, p.Category.Name))
            .ToListAsync();

    public Task<ProductDetails?> GetAsync(int id) =>
        db.Products.Where(p => p.Id == id)
            .Select(p => new ProductDetails(p.Id, p.Name, p.Price, p.Category.Name))
            .FirstOrDefaultAsync();
}
```

```csharp
// Program.cs: register before builder.Build()
builder.Services.AddControllersWithViews();
builder.Services.AddScoped<IProductService, ProductService>();   // "when asked for IProductService, make a ProductService"
```

```csharp
// Controllers/ProductsController.cs
public class ProductsController(IProductService products) : Controller
{
    public async Task<IActionResult> Index() => View(await products.GetAllAsync());
}
```

`ProductsController(IProductService products)` is a C# **primary constructor**: the parameter is available in every method. When a request for `/Products` arrives, MVC creates the controller, sees it needs an `IProductService`, creates a `ProductService` (and the `AppDbContext` **it** needs), and passes it in.

> **Gotcha:** If you forget to register a service, the request fails with `InvalidOperationException: Unable to resolve service for type 'IProductService' while attempting to activate 'ProductsController'`. The message names the missing registration.

## Use a service in one action or a view

```csharp
// One action only
public IActionResult Report([FromServices] IReportBuilder reports) => View(reports.Build());
```

```cshtml
@* A view (handy for small things such as settings shown in the layout) *@
@using Microsoft.Extensions.Options
@inject IOptions<ShopOptions> ShopSettings

<footer>@ShopSettings.Value.Name</footer>
```

Constructor injection is the normal choice. `@inject` should stay rare: views are meant to show data the controller prepared.

## Choose a lifetime

```csharp
builder.Services.AddTransient<IPriceCalculator, PriceCalculator>();
builder.Services.AddScoped<IProductService, ProductService>();
builder.Services.AddSingleton<IClock, SystemClock>();
```

| Lifetime | One instance per… | Typical use |
|---|---|---|
| **Transient** | Every time it's asked for | Small, stateless helpers |
| **Scoped** | HTTP request | `DbContext`, services that use it, per-request data |
| **Singleton** | Whole application | Caches, settings, clients that are safe to share; **must be thread-safe** |

If you're not sure, **scoped** is the safe default for a service that uses the database.

> **Gotcha (captive dependency):** Never inject a **scoped** service into a **singleton**. The singleton lives for ever, so it would keep one request's `DbContext` for the life of the app. In Development, ASP.NET Core checks this and throws `Cannot consume scoped service 'AppDbContext' from singleton 'ReportCache'`.

## Use a scoped service from a singleton

A singleton, such as a [background service](/notes/dotnet-mvc/background-jobs-files-and-email), creates a **scope** and resolves inside it:

```csharp
public class NightlyReport(IServiceScopeFactory scopeFactory)
{
    public async Task RunAsync(CancellationToken ct)
    {
        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        // … use db; it's disposed with the scope
    }
}
```

## Swap an implementation behind an interface

Ask for an **interface**, and one registration line decides which class everyone gets:

```csharp
if (builder.Environment.IsDevelopment())
    builder.Services.AddSingleton<IEmailSender, ConsoleEmailSender>();   // just logs the email
else
    builder.Services.AddSingleton<IEmailSender, SmtpEmailSender>();
```

Interfaces are worth it for things that talk to the **outside world** (email, files, payments, other APIs), because those are what tests fake.

## Register a feature's services in one place

```csharp
// Services/Products/ProductServices.cs
public static class ProductServices
{
    public static IServiceCollection AddProducts(this IServiceCollection services)
    {
        services.AddScoped<IProductService, ProductService>();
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

public class FilesController([FromKeyedServices("blob")] IFileStore store) : Controller { … }
```

## How it works

### Why dependency injection?

```csharp
// Without DI: tied to one class, hard to test
public class ProductsController : Controller
{
    private readonly ProductService _products = new ProductService(new AppDbContext(/* ?? */));
}

// With DI: depends on an abstraction; ASP.NET Core creates and passes it in
public class ProductsController(IProductService products) : Controller { … }
```

- **Loose coupling:** swap the real service for another without touching the controller.
- **Testability:** pass in a fake in unit tests ([Testing](/notes/dotnet-mvc/testing)).
- **One place** (`Program.cs`) decides which class is used and how long it lives.

### Scopes in action

```csharp
var services = new ServiceCollection();
services.AddScoped<Counter>();
var provider = services.BuildServiceProvider();

using var scope1 = provider.CreateScope();   // ASP.NET Core makes one scope per request
var a = scope1.ServiceProvider.GetRequiredService<Counter>();
var b = scope1.ServiceProvider.GetRequiredService<Counter>();

using var scope2 = provider.CreateScope();
var c = scope2.ServiceProvider.GetRequiredService<Counter>();

Console.WriteLine($"{a == b} {a == c}");     // True False

class Counter { }
```

Within one request (scope) you get the same object; another request gets a new one. When the request ends, the scope is disposed, and so is every scoped service in it.

> **Tip:** If you register the same interface twice, the **last** registration wins when one is asked for. Asking for `IEnumerable<IGreeting>` gives you all of them.

### Other registrations you'll meet

```csharp
builder.Services.AddDbContext<AppDbContext>(…);                    // scoped DbContext (Database with EF Core)
builder.Services.AddHttpClient<IWeatherClient, WeatherClient>();   // a typed HttpClient, pooled for you
builder.Services.AddHostedService<CleanupWorker>();                // a background service
builder.Services.Configure<ShopOptions>(builder.Configuration.GetSection("Shop"));   // options (Configuration)
```

> **Tip:** Don't `new HttpClient()` for every call: it can run out of sockets. Use `AddHttpClient` (`IHttpClientFactory`); see [Calling Other APIs](/notes/dotnet-api/calling-other-apis) in .NET API.

## Quick recap

- Business rules and data access go in services; register them on `builder.Services` before `Build()`.
- Controllers, view components and filters ask in their constructor; `[FromServices]` for one action; `@inject` (rarely) in views.
- **Transient** = every time, **Scoped** = per request (`DbContext`), **Singleton** = whole app and thread-safe. No scoped services inside singletons; use `IServiceScopeFactory`.
- Interfaces for outside-world services; keyed services for several implementations; one `AddFeature()` extension per feature.
