# Dependency Injection & Middleware

> **Remember:** **DI** means classes *ask* for what they need (in the constructor) instead of creating it. **Middleware** is a chain of components that each get a chance to handle the request.

## Why dependency injection?

```csharp
// Without DI — tightly coupled, hard to test
public class OrderService { private readonly SqlRepo _repo = new SqlRepo(); }

// With DI — depends on an abstraction, easy to swap/mock
public class OrderService(IOrderRepository repo) { }
```

Benefits: **loose coupling**, **testability** (inject mocks), **single place to configure** lifetimes.

## Service lifetimes

```csharp
builder.Services.AddTransient<IEmailSender, SmtpEmailSender>();
builder.Services.AddScoped<IOrderRepository, OrderRepository>();
builder.Services.AddSingleton<ICache, MemoryCache>();
```

| Lifetime | One instance per… | Typical use |
|---|---|---|
| **Transient** | Every time it's requested | Lightweight, stateless services |
| **Scoped** | HTTP request | `DbContext`, unit-of-work, per-request data |
| **Singleton** | Application lifetime | Caches, config, `HttpClient` factories — must be thread-safe |

> **Gotcha (captive dependency):** Never inject a **scoped** service into a **singleton**. The singleton lives forever, so it would hold one request's `DbContext` forever. ASP.NET Core throws in Development to catch this.

To use scoped services inside a singleton/background service, create a scope:

```csharp
using var scope = serviceProvider.CreateScope();
var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
```

### Other registrations

```csharp
builder.Services.AddKeyedSingleton<IStorage, S3Storage>("s3");   // keyed services (.NET 8)
builder.Services.AddHttpClient<IGitHubClient, GitHubClient>();  // typed HttpClient
builder.Services.AddHostedService<CleanupWorker>();             // background service
```

> **Tip:** Don't `new HttpClient()` per request — it can exhaust sockets. Use `IHttpClientFactory` / `AddHttpClient`.

## Middleware pipeline

Each middleware can **do work before**, **call the next one**, and **do work after**. The first registered runs first on the way in and last on the way out.

```text
Request →  [ExceptionHandler] → [HTTPS] → [Routing] → [CORS] → [AuthN] → [AuthZ] → [Endpoint]
Response ← ...................................................................... ←
```

```csharp
app.Use(async (context, next) =>
{
    var sw = Stopwatch.StartNew();
    await next(context);                         // call the rest of the pipeline
    logger.LogInformation("{Path} took {Ms}ms", context.Request.Path, sw.ElapsedMilliseconds);
});

app.Run(async ctx => await ctx.Response.WriteAsync("Terminal")); // ends the pipeline
```

- `app.Use` — can call `next` (pass through).
- `app.Run` — terminal, never calls next.
- `app.Map("/path", ...)` — branch the pipeline.

### Recommended order

1. Exception handler / HSTS
2. HTTPS redirection
3. Static files
4. Routing
5. CORS
6. Authentication
7. Authorization
8. Custom middleware
9. Endpoints

> **Warning:** `UseAuthentication()` must come **before** `UseAuthorization()`, or the user will never be identified when authorisation is checked.

### A class-based middleware

```csharp
public class CorrelationIdMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context)
    {
        var id = context.Request.Headers["X-Correlation-Id"].FirstOrDefault() ?? Guid.NewGuid().ToString();
        context.Response.Headers["X-Correlation-Id"] = id;
        await next(context);
    }
}
app.UseMiddleware<CorrelationIdMiddleware>();
```

## Filters (controllers)

Filters run inside the MVC part of the pipeline, around actions:

**Authorization → Resource → Action → (action runs) → Exception → Result**

Use filters for things tied to controllers/actions (e.g. validation, auditing); use middleware for everything-cross-cutting (logging, headers).

## Global error handling

```csharp
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
app.UseExceptionHandler();

public class GlobalExceptionHandler(ILogger<GlobalExceptionHandler> log) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext ctx, Exception ex, CancellationToken ct)
    {
        log.LogError(ex, "Unhandled");
        ctx.Response.StatusCode = 500;
        await ctx.Response.WriteAsJsonAsync(new ProblemDetails { Title = "Server error" }, ct);
        return true;
    }
}
```

**ProblemDetails** (RFC 9457) is the standard JSON error shape: `type`, `title`, `status`, `detail`, `instance`.

## Quick recap

- Register services with Transient / Scoped / Singleton; inject via constructors.
- No scoped-into-singleton (captive dependency).
- Middleware order matters: AuthN before AuthZ, exception handler first.
- Use `IHttpClientFactory`, ProblemDetails and a global exception handler.
