# Middleware

> **Remember:** **Middleware** is the chain of steps every request passes through before it reaches an endpoint, in the order you add them in `Program.cs`. Each one can work **before** calling `next`, and **after** it returns; one that doesn't call `next` **short-circuits** the request. Put the **exception handler first** and **authentication before authorisation**. It works the same for Minimal APIs and controllers; use **filters** for logic tied to particular endpoints.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Run a few lines for every request | `app.Use(async (context, next) => { …; await next(context); … })` |
| Write proper middleware | A class with `InvokeAsync(HttpContext context)` + `app.UseMiddleware<T>()` |
| Stop a request early | Write the response and **don't** call `next` |
| Add a header to every response | Set `context.Response.Headers[…]` (before `next`, or in `OnStarting`) |
| Only for some paths | `app.UseWhen(ctx => ctx.Request.Path.StartsWithSegments("/admin"), b => b.Use…())` |
| Use a scoped service in middleware | Add it as an `InvokeAsync` parameter, not to the constructor |
| Get the order right | Exception handler → HTTPS → CORS → authentication → authorisation → rate limiter → endpoints |
| Only for certain endpoints | A filter instead: endpoint filter (Minimal API) or action filter (controller) |
| Time out slow requests | `AddRequestTimeouts()` + `app.UseRequestTimeouts()` + `.WithRequestTimeout(…)` / `[RequestTimeout]` |
| Compress responses | `AddResponseCompression()` + `app.UseResponseCompression()` |

## Run code for every request

**`app.Use`** adds a step to the pipeline. Code before `await next(context)` runs on the way in; code after runs on the way out:

```csharp
// Program.cs, after builder.Build()
using System.Diagnostics;

app.Use(async (context, next) =>
{
    var started = Stopwatch.GetTimestamp();
    await next(context);                                // run the rest of the pipeline
    var ms = Stopwatch.GetElapsedTime(started).TotalMilliseconds;
    app.Logger.LogInformation("{Method} {Path} → {Status} in {Ms} ms",
        context.Request.Method, context.Request.Path, context.Response.StatusCode, ms);
});
```

The same middleware runs for Minimal API endpoints and controller actions alike.

## Write a middleware class

For anything bigger than a few lines, write a class with an **`InvokeAsync`** method:

```csharp
// Infrastructure/Middleware/CorrelationIdMiddleware.cs
public class CorrelationIdMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext context)
    {
        var id = context.Request.Headers["X-Correlation-Id"].FirstOrDefault() ?? Guid.NewGuid().ToString();
        context.Response.Headers["X-Correlation-Id"] = id;   // echo it back so callers can quote it
        await next(context);
    }
}

// Program.cs
app.UseMiddleware<CorrelationIdMiddleware>();
```

Middleware is created **once** (like a singleton). To use a scoped service, such as the `DbContext`, add it as an extra `InvokeAsync` parameter, not to the constructor:

```csharp
public async Task InvokeAsync(HttpContext context, ShopDb db)   // resolved per request
```

## Put middleware in the right order

The order you add middleware is the order it runs. A typical API:

```csharp
var app = builder.Build();

app.UseExceptionHandler();      // 1. catches errors from everything after it
app.UseHttpsRedirection();      // 2. HTTP → HTTPS
app.UseCors();                  // 3. which other websites may call the API
app.UseAuthentication();        // 4. who is calling?
app.UseAuthorization();         // 5. are they allowed?
app.UseRateLimiter();           // 6. custom and other middleware
app.UseMiddleware<CorrelationIdMiddleware>();

app.MapProductEndpoints();      // 7. endpoints (Minimal API)…
app.MapControllers();           //    …or controllers

app.Run();
```

> **Warning:** `UseAuthentication()` must come **before** `UseAuthorization()`. Otherwise the user hasn't been identified yet when permissions are checked, so every protected endpoint returns 401.

> **Gotcha:** Middleware only catches exceptions from the parts of the pipeline added **after** it. That's why `UseExceptionHandler()` goes first.

You don't add routing yourself: `WebApplication` adds it automatically around your endpoints. CORS and authentication are set up in [Sign-in & Security](/notes/dotnet-api/sign-in-and-security); the exception handler in [Errors & Logging](/notes/dotnet-api/errors-and-logging).

## Stop a request early

A middleware that writes the response and **doesn't** call `next` **short-circuits**: nothing after it runs, including the endpoint:

```csharp
app.Use(async (context, next) =>
{
    if (app.Configuration.GetValue<bool>("MaintenanceMode"))
    {
        context.Response.StatusCode = StatusCodes.Status503ServiceUnavailable;
        await context.Response.WriteAsJsonAsync(new { message = "Back soon." });
        return;                                         // no next: the request stops here
    }
    await next(context);
});
```

## Add a header to every response

Set headers **before** calling `next`. Once the endpoint starts writing the body, headers can't change:

```csharp
app.Use(async (context, next) =>
{
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    await next(context);
});
```

To set a header **after** the endpoint has decided something (a value it stored), register a callback with `context.Response.OnStarting(() => { …; return Task.CompletedTask; })`, which runs just before the headers are sent.

> **Gotcha:** Changing `Response.Headers` after `await next(context)` throws "Headers are read-only, response has already started" if the endpoint wrote a body.

## Run middleware only for some paths

**`UseWhen`** branches the pipeline for matching requests, then rejoins it:

```csharp
app.UseWhen(
    context => context.Request.Path.StartsWithSegments("/admin"),
    admin => admin.UseMiddleware<AuditMiddleware>());
```

For checks tied to particular endpoints and their arguments, a **filter** is usually better (next section).

## Choose between middleware and a filter

| | Middleware | Endpoint filter (Minimal API) | Action filter (controller) |
|---|---|---|---|
| Runs for | Every request (or a path branch) | The endpoints or groups you attach it to | The actions, controllers or app you attach it to |
| Knows which endpoint? | Only through `context.GetEndpoint()` | Yes | Yes |
| Can read bound arguments? | No (just the raw request) | Yes: `context.GetArgument<T>(0)` | Yes: `context.ActionArguments["name"]` |
| Good for | Logging, headers, correlation ids, exception handling | Validation or checks for some endpoints | The same, for controllers |

Filters are shown in [Endpoints & Routing](/notes/dotnet-api/endpoints-and-routing#run-a-check-before-some-endpoints).

## Time out slow requests

```csharp
builder.Services.AddRequestTimeouts(o => o.DefaultPolicy = new() { Timeout = TimeSpan.FromSeconds(30) });

app.UseRequestTimeouts();

// Minimal API
app.MapGet("/reports/big", async (ReportService reports, CancellationToken ct) => await reports.BuildAsync(ct))
   .WithRequestTimeout(TimeSpan.FromMinutes(2));

// Controller
[HttpGet("big")]
[RequestTimeout(120_000)]   // milliseconds
public Task<Report> Big(CancellationToken ct) => reports.BuildAsync(ct);
```

When the time is up, the request's `CancellationToken` is cancelled, so pass it to the database and other calls. The timeout doesn't apply while debugging.

## How it works

Every request passes through the chain, and the response passes back through it in reverse:

```text
Request  → [Exception handler] → [HTTPS redirect] → [CORS] → [Authentication] → [Authorisation] → Endpoint
Response ←        …           ←        …         ←   …    ←        …         ←        …        ←
```

With two `Use` calls, the first is **outermost**:

```csharp
app.Use(async (context, next) => { Console.Write("A1 "); await next(context); Console.Write("A2 "); });
app.Use(async (context, next) => { Console.Write("B1 "); await next(context); Console.Write("B2 "); });
app.MapGet("/", () => { Console.Write("Endpoint "); return "Done"; });

// One request prints: A1 B1 Endpoint B2 A2
```

| Method | Adds |
|---|---|
| `app.Use(…)` | Middleware that usually calls `next` |
| `app.UseMiddleware<T>()` | A middleware class |
| `app.Run(…)` | A final step that never calls `next` |
| `app.UseWhen(…)` | A branch for some requests, which rejoins the main pipeline |
| `app.Map("/path", …)` | A separate branch for a path prefix, which doesn't rejoin |
| `app.UseHttpsRedirection()`, `UseCors()`… | Built-in middleware |

## Quick recap

- Middleware runs in the order added: work before `next`, the rest of the pipeline, work after. Not calling `next` short-circuits.
- `app.Use` for a few lines; a class with `InvokeAsync` + `UseMiddleware<T>()` for more; scoped services as `InvokeAsync` parameters.
- Order: exception handler → HTTPS → CORS → authentication → authorisation → others → endpoints.
- Set headers before `next` (or in `OnStarting`); `UseWhen` for some paths.
- The same pipeline serves Minimal APIs and controllers; filters are for per-endpoint logic.
- Request timeouts cancel the `CancellationToken`: `WithRequestTimeout` / `[RequestTimeout]`.
