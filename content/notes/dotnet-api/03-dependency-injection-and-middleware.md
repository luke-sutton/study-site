# Dependency Injection & Middleware

> **Remember:** With **dependency injection (DI)**, classes and endpoints **ask** for what they need and ASP.NET Core supplies it. You register each service once with a **lifetime**: transient, **scoped** (one per request) or singleton. **Middleware** is the chain of steps every request passes through, in the order you add them; put the **exception handler first** and **authentication before authorisation**.

## Why dependency injection?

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

Benefits:

- **Loose coupling:** swap the SQL repository for another one by changing one line of registration.
- **Testability:** a test can pass in a fake repository (see [Testing](/notes/dotnet-api/testing)).
- **One place** decides how long each object lives.

## Registering and using a service

Register services on `builder.Services` **before** `builder.Build()`:

```csharp
builder.Services.AddSingleton<IClock, SystemClock>();          // interface → implementation
builder.Services.AddScoped<IOrderRepository, SqlOrderRepository>();
builder.Services.AddScoped<OrderService>();                    // a class on its own is fine too

var app = builder.Build();

// Endpoints can ask for services as parameters
app.MapGet("/time", (IClock clock) => clock.Now);

app.Run();

public interface IClock { DateTimeOffset Now { get; } }
public class SystemClock : IClock { public DateTimeOffset Now => DateTimeOffset.UtcNow; }
```

Classes ask for services in their **constructor**. The container builds the whole chain for you: asking for `OrderService` creates an `IOrderRepository` first and passes it in.

> **Gotcha:** If a class asks for a service that isn't registered, the app fails when it's created: "Unable to resolve service for type 'IOrderRepository' while attempting to activate 'OrderService'". Check the `builder.Services` line is there and uses the same interface.

## Service lifetimes

```csharp
builder.Services.AddTransient<IPriceFormatter, PriceFormatter>();
builder.Services.AddScoped<IOrderRepository, SqlOrderRepository>();
builder.Services.AddSingleton<IClock, SystemClock>();
```

| Lifetime | One instance per… | Typical use |
|---|---|---|
| **Transient** | Every time it's asked for | Small, stateless helpers |
| **Scoped** | HTTP request (shared by everything in that request) | `DbContext`, the current user's data, unit of work |
| **Singleton** | The whole app, for as long as it runs | Caches, configuration, clients that are safe to share; must be **thread-safe** |

Each request gets its own **scope**, so two classes that both ask for a scoped `IOrderRepository` during one request share the same instance, and the next request gets a new one.

> **Gotcha (captive dependency):** Never inject a **scoped** service into a **singleton**. The singleton lives for ever, so it would keep the first request's `DbContext` for ever. In Development, ASP.NET Core checks this and throws "Cannot consume scoped service … from singleton …".

When a singleton (such as a [background service](/notes/dotnet-api/background-services)) needs a scoped service, it creates a scope itself:

```csharp
public class NightlyReport(IServiceScopeFactory scopeFactory)
{
    public async Task RunAsync()
    {
        using var scope = scopeFactory.CreateScope();
        var repo = scope.ServiceProvider.GetRequiredService<IOrderRepository>();
        // … use repo; it's disposed with the scope
    }
}
```

### Other registrations you'll meet

```csharp
builder.Services.AddHttpClient<WeatherClient>();                  // a typed HttpClient for calling other APIs
builder.Services.AddKeyedSingleton<IFileStore, BlobFileStore>("blob"); // several implementations, picked by key
builder.Services.AddHostedService<CleanupWorker>();               // a background service
```

> **Tip:** Don't write `new HttpClient()` for each call: it can run out of network sockets under load. Register a typed client with `AddHttpClient` instead (see [APIs & Real-time](/notes/dotnet-api/apis-and-real-time)).

## The middleware pipeline

Every request passes through a chain of **middleware** before it reaches an endpoint, and the response passes back through them in reverse. Each one can do work **before**, call the **next** one, and do work **after**:

```text
Request  → [Exception handler] → [HTTPS redirect] → [CORS] → [Authentication] → [Authorisation] → Endpoint
Response ←        …           ←        …         ←   …    ←        …         ←        …        ←
```

```csharp
app.Use(async (context, next) =>
{
    var started = Stopwatch.GetTimestamp();
    await next(context);                                // run the rest of the pipeline
    var ms = Stopwatch.GetElapsedTime(started).TotalMilliseconds;
    app.Logger.LogInformation("{Path} took {Ms} ms", context.Request.Path, ms);
});
```

- `app.Use(...)` adds middleware that usually calls `next`.
- A middleware that **doesn't** call `next` **short-circuits**: it writes the response itself and the endpoint never runs.
- `app.Run(...)` adds a final step that never calls `next`.
- Middleware added with `Use…` methods (`UseHttpsRedirection`, `UseAuthentication`) is just the built-in kind.

The order you add middleware is the order it runs. With two `Use` calls, the first is **outermost**:

```csharp
app.Use(async (context, next) => { Console.Write("A1 "); await next(context); Console.Write("A2 "); });
app.Use(async (context, next) => { Console.Write("B1 "); await next(context); Console.Write("B2 "); });
app.MapGet("/", () => { Console.Write("Endpoint "); return "Done"; });

// One request prints: A1 B1 Endpoint B2 A2
```

### A typical API order

```csharp
app.UseExceptionHandler();      // 1. catches errors from everything after it
app.UseHttpsRedirection();      // 2. HTTP → HTTPS
app.UseCors();                  // 3. which other websites may call the API
app.UseAuthentication();        // 4. who is calling?
app.UseAuthorization();         // 5. are they allowed?
app.UseRateLimiter();           // 6. custom and other middleware
app.MapGet("/products", …);     // 7. endpoints
```

> **Warning:** `UseAuthentication()` must come **before** `UseAuthorization()`. Otherwise, the user hasn't been identified yet when permissions are checked, so every protected endpoint returns 401.

You don't add routing yourself: `WebApplication` adds it automatically around your endpoints. CORS and authentication are covered in [Security & Authentication](/notes/dotnet-api/security-and-authentication).

### A middleware class

For anything bigger than a few lines, write a class with an `InvokeAsync` method:

```csharp
public class CorrelationIdMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context)
    {
        var id = context.Request.Headers["X-Correlation-Id"].FirstOrDefault() ?? Guid.NewGuid().ToString();
        context.Response.Headers["X-Correlation-Id"] = id;   // echo it back so callers can quote it
        await next(context);
    }
}

app.UseMiddleware<CorrelationIdMiddleware>();
```

Middleware is created **once** (like a singleton), so ask for scoped services as extra `InvokeAsync` parameters, not in the constructor.

## Handling errors: Problem Details

When an endpoint throws, an API should return a **JSON error** with a 500 status, not an HTML page or a stack trace. ASP.NET Core uses the **Problem Details** standard (RFC 9457) for this: a JSON object with `type`, `title`, `status`, `detail` and `instance`.

```csharp
builder.Services.AddProblemDetails();   // use Problem Details for error responses

var app = builder.Build();

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler();          // unhandled exceptions → 500 Problem Details
}
app.UseStatusCodePages();               // empty 4xx/5xx responses (e.g. 404) → Problem Details too
```

An exception in production now returns:

```json
{
  "type": "https://tools.ietf.org/html/rfc9110#section-15.6.1",
  "title": "An error occurred while processing your request.",
  "status": 500,
  "traceId": "00-6d1c4b…-a3f2…-00"
}
```

The `traceId` lets you find the matching log entry, and nothing about the exception leaks to the caller. In **Development**, ASP.NET Core uses the **developer exception page** instead: the same JSON shape, plus the exception message and stack trace, so you can debug. (Call `UseExceptionHandler()` without the `if` and you get the safe version everywhere.)

> **Gotcha:** Middleware only catches exceptions from the parts of the pipeline added **after** it. That's why `UseExceptionHandler()` goes first.

### Turning your own exceptions into status codes

Implement `IExceptionHandler` to choose the response for particular exceptions:

```csharp
public class NotFoundExceptionHandler(IProblemDetailsService problemDetails) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken ct)
    {
        if (exception is not KeyNotFoundException) return false;   // let the default handler deal with it

        context.Response.StatusCode = StatusCodes.Status404NotFound;
        return await problemDetails.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = context,
            ProblemDetails = { Title = "Not found", Detail = exception.Message },
        });
    }
}

builder.Services.AddExceptionHandler<NotFoundExceptionHandler>();
```

Exceptions are for the unexpected. For normal outcomes like "no product with that ID", return a 404 result from the endpoint ([Minimal APIs](/notes/dotnet-api/minimal-apis) shows how) rather than throwing.

## Quick recap

- DI: register services on `builder.Services`; endpoints get them as parameters, classes through their constructor.
- Lifetimes: transient (every time), **scoped** (per request; `DbContext`), singleton (whole app, thread-safe).
- No scoped service inside a singleton; create a scope with `IServiceScopeFactory` instead.
- Middleware runs in the order added: before `next`, the rest of the pipeline, after `next`. Not calling `next` short-circuits.
- Order: exception handler → HTTPS → CORS → authentication → authorisation → endpoints.
- `AddProblemDetails()` + `UseExceptionHandler()` + `UseStatusCodePages()` give JSON Problem Details errors; `IExceptionHandler` maps your own exceptions.
