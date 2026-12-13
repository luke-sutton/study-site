# Dependency Injection & Middleware

> **Remember:** With **dependency injection (DI)**, a controller *asks* for what it needs in its constructor and ASP.NET Core supplies it. Register each service with a **lifetime**: **Transient** (new every time), **Scoped** (one per request: `DbContext`) or **Singleton** (one for the app). **Middleware** is the chain every request passes through, in the order you add it; **filters** wrap individual controller actions.

## Why dependency injection?

A controller needs other objects: something to load products, send email, write logs. It could create them itself:

```csharp
// Without DI: tied to one class, hard to test
public class ProductsController : Controller
{
    private readonly ProductService _products = new ProductService(new AppDbContext(/* ?? */));
}
```

With DI it just **asks** for them, usually as an interface:

```csharp
// With DI: depends on an abstraction; ASP.NET Core creates and passes it in
public class ProductsController(IProductService products) : Controller
{
    public async Task<IActionResult> Index() => View(await products.GetAllAsync());
}
```

(`ProductsController(IProductService products)` is a C# **primary constructor**: the parameter is available in every method.)

Benefits:

- **Loose coupling**: swap the real service for another without touching the controller.
- **Testability**: pass in a fake in unit tests (see [Testing](/notes/dotnet-mvc/testing)).
- **One place** (`Program.cs`) decides which class is used and how long it lives.

## Registering services

```csharp
var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllersWithViews();                  // MVC itself
builder.Services.AddScoped<IProductService, ProductService>(); // "when asked for IProductService, make a ProductService"
builder.Services.AddSingleton<IClock, SystemClock>();
builder.Services.AddTransient<IPriceCalculator, PriceCalculator>();
```

When a request for `/Products` arrives, MVC creates `ProductsController`, sees it needs an `IProductService`, creates a `ProductService` (and anything **it** needs, such as `AppDbContext`), and passes it in. This happens for every constructor parameter, all the way down.

> **Gotcha:** If you forget to register a service, the request fails with `InvalidOperationException: Unable to resolve service for type 'IProductService' while attempting to activate 'ProductsController'`. Read the message: it names the missing registration.

## Service lifetimes

| Lifetime | One instance per… | Typical use |
|---|---|---|
| **Transient** | Every time it's asked for | Small, stateless helpers |
| **Scoped** | HTTP request | `DbContext`, services that use it, per-request data |
| **Singleton** | Whole application | Caches, settings, clients that are safe to share; **must be thread-safe** |

This small program shows the difference:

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

Within one request (scope) you get the same object; another request gets a new one.

> **Gotcha (captive dependency):** Never inject a **scoped** service into a **singleton**. The singleton lives for ever, so it would keep one request's `DbContext` for the life of the app. In Development, ASP.NET Core checks this and throws `Cannot consume scoped service 'AppDbContext' from singleton 'ReportCache'`. A singleton that needs scoped services creates a scope itself (see [Background Services](/notes/dotnet-mvc/background-services)).

> **Tip:** If you register the same interface twice, the **last** registration wins when one is asked for. Asking for `IEnumerable<IGreeting>` gives you all of them.

## Other ways to receive services

```csharp
// In one action only
public IActionResult Report([FromServices] IReportBuilder reports) => View(reports.Build());

// In a view (handy for small things like settings shown in the layout)
@inject IOptions<ShopOptions> ShopSettings
<footer>@ShopSettings.Value.Name</footer>
```

Constructor injection is the normal choice. `[FromServices]` suits a service that only one action uses; `@inject` should stay rare, because views are meant to display data the controller prepared.

### `HttpClient` and other registrations

```csharp
builder.Services.AddHttpClient<IWeatherClient, WeatherClient>();  // typed HttpClient, pooled for you
builder.Services.AddHostedService<CleanupWorker>();              // background service
```

> **Tip:** Don't `new HttpClient()` for every request: it can run out of sockets. Use `AddHttpClient` (`IHttpClientFactory`).

## The middleware pipeline

Every request passes through a chain of **middleware** components, in the order they're added in `Program.cs`. Each one can do work **before** calling the next, **call the next**, and do work **after** it returns. The response travels back out in reverse order.

```text
Request ─▶ [Exception handler] ─▶ [HTTPS redirect] ─▶ [Routing] ─▶ [Authentication] ─▶ [Authorization] ─▶ [MVC: controller + view]
Response ◀────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

The MVC template's order, with where extra pieces go:

```csharp
var app = builder.Build();

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");  // 1. catches exceptions from everything after it
    app.UseHsts();
}
app.UseHttpsRedirection();                   // 2. http:// → https://
app.UseRouting();                            // 3. works out which controller action matches

app.UseAuthentication();                     // 4. who is the user? (reads the sign-in cookie)
app.UseAuthorization();                      // 5. are they allowed? ([Authorize])

app.MapStaticAssets();                       // CSS, JS and images from wwwroot/
app.MapControllerRoute(name: "default", pattern: "{controller=Home}/{action=Index}/{id?}");
app.Run();
```

> **Warning:** `UseAuthentication()` must come **before** `UseAuthorization()`, or the user isn't known yet when `[Authorize]` is checked. And the exception handler goes **first**: middleware only catches exceptions from what runs **after** it.

### Writing middleware

Inline, with `app.Use`:

```csharp
app.Use(async (context, next) =>
{
    context.Response.Headers["X-Frame-Options"] = "DENY";   // before: add a security header
    await next(context);                                    // the rest of the pipeline
    // after: the response is on its way back
});
```

As a class, which is easier to test and can use DI:

```csharp
public class RequestTimingMiddleware(RequestDelegate next, ILogger<RequestTimingMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        var timer = Stopwatch.StartNew();
        await next(context);                           // the rest of the pipeline
        logger.LogInformation("{Method} {Path} took {Ms} ms",
            context.Request.Method, context.Request.Path, timer.ElapsedMilliseconds);
    }
}

app.UseMiddleware<RequestTimingMiddleware>();
```

| Method | Does |
|---|---|
| `app.Use(...)` | Adds middleware that can call `next` (pass the request on) |
| `app.Run(...)` | Adds **terminal** middleware: it never calls `next` |
| `app.UseWhen(condition, ...)` | Runs some middleware only for matching requests |

A middleware that writes a response and **doesn't** call `next` **short-circuits** the pipeline: nothing after it runs. That's how the static files middleware returns `site.css` without ever reaching a controller.

## Filters: middleware for controller actions

**Filters** run inside MVC, around a controller action. They know which controller and action is running, and can see the model and the result. Built-in attributes such as `[Authorize]` and `[ValidateAntiForgeryToken]` are filters.

```text
Authorization filters → Resource filters → Action filters → (action runs) → Exception filters → Result filters → (view renders)
```

A custom action filter:

```csharp
public class LogActionTimeFilter(ILogger<LogActionTimeFilter> logger) : IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var timer = Stopwatch.StartNew();
        await next();                                  // runs the action
        logger.LogInformation("{Action} took {Ms} ms",
            context.ActionDescriptor.DisplayName, timer.ElapsedMilliseconds);
    }
}

// Register it for every action
builder.Services.AddControllersWithViews(options => options.Filters.Add<LogActionTimeFilter>());
```

| Use middleware for… | Use a filter for… |
|---|---|
| Everything, including static files and non-MVC requests | Only controller actions |
| Security headers, request logging, exception handling | Checks that need the action, its parameters or `ModelState` |

## Handling errors

The template shows different error pages per environment:

| Environment | What an unhandled exception shows |
|---|---|
| Development | The **developer exception page**: the exception, stack trace and request details (added automatically) |
| Production | `UseExceptionHandler("/Home/Error")` re-runs the request as `/Home/Error`, which shows the friendly `Views/Shared/Error.cshtml` with status **500** |

```csharp
app.UseStatusCodePagesWithReExecute("/Home/Status/{0}");  // friendly pages for 404, 403… as well
```

> **Warning:** Never show stack traces to real users: they reveal file paths, library versions and sometimes data. Keep the developer page for Development only (see [Configuration & Environment Variables](/notes/dotnet-mvc/configuration-and-environment-variables)).

## Quick recap

- Controllers ask for services in their constructor; register them in `Program.cs` with `builder.Services`.
- **Transient** = every time, **Scoped** = per request (`DbContext`), **Singleton** = whole app. No scoped services inside singletons.
- `[FromServices]` for one action, `@inject` for rare view needs; `AddHttpClient` instead of `new HttpClient()`.
- Middleware runs in the order added: exception handler first, `UseAuthentication` before `UseAuthorization`.
- `app.Use` can call `next`; `app.Run` ends the pipeline; not calling `next` short-circuits.
- Filters wrap controller actions (`[Authorize]`, custom `IAsyncActionFilter`); register globally with `options.Filters.Add`.
