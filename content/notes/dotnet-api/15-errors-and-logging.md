# Errors & Logging

> **Remember:** Turn every error into **Problem Details** JSON: `AddProblemDetails()`, `UseExceptionHandler()` (first in the pipeline) and `UseStatusCodePages()`. Map your own exceptions with an **`IExceptionHandler`**, but return normal outcomes (not found, conflict) as results rather than throwing. Log with **`ILogger<T>`** and **message templates** (`"Order {OrderId} placed"`), set levels per category in configuration, log an exception **once**, and never log secrets or personal data.

## Cheat sheet

| I want to… | Minimal API | Controller |
|---|---|---|
| JSON errors instead of HTML or stack traces | `AddProblemDetails()` + `app.UseExceptionHandler()` + `app.UseStatusCodePages()` | Same (`[ApiController]` already gives JSON 4xx bodies) |
| Return an error myself | `TypedResults.Problem("…", statusCode: 409)` | `Problem("…", statusCode: 409)` |
| Turn my exception into a status code | An `IExceptionHandler` + `AddExceptionHandler<T>()` | Same |
| Stop bad requests (400, 413) becoming 500s | A `BadHttpRequestException` handler (below) | Same |
| Add extra fields to every error | `AddProblemDetails(o => o.CustomizeProblemDetails = ctx => …)` | Same |
| Write a log message | `ILogger<Program> logger` parameter | `ILogger<OrdersController> logger` in the constructor |
| Log with searchable fields | `logger.LogInformation("Order {OrderId} placed", id)` | Same |
| Log an exception | `logger.LogError(ex, "Couldn't send email for {OrderId}", id)` | Same |
| Hide noisy framework logs | `"Logging": { "LogLevel": { "Microsoft.AspNetCore": "Warning" } }` | Same |
| See EF Core's SQL | `"Microsoft.EntityFrameworkCore.Database.Command": "Information"` | Same |
| Change a level on a server | `Logging__LogLevel__Default=Debug` | Same |
| Add context to several messages | `using (logger.BeginScope(…))` | Same |
| JSON logs | `builder.Logging.AddJsonConsole()` | Same |
| One log line per request | `AddHttpLogging(…)` + `app.UseHttpLogging()` | Same |
| Files, Seq, Elasticsearch… | Serilog (`builder.Host.UseSerilog(…)`) | Same |

## Return errors as Problem Details

When something fails, an API should return **JSON** with the right status, never an HTML page or a stack trace. ASP.NET Core uses the **Problem Details** standard (RFC 9457): an object with `type`, `title`, `status`, `detail` and `instance`.

```csharp
// Program.cs
builder.Services.AddProblemDetails();   // use Problem Details for error responses

var app = builder.Build();

app.UseExceptionHandler();              // unhandled exceptions → 500 Problem Details (put it first)
app.UseStatusCodePages();               // empty 4xx/5xx responses (e.g. 404, 401) → Problem Details too
```

An exception now returns:

```json
{
  "type": "https://tools.ietf.org/html/rfc9110#section-15.6.1",
  "title": "An error occurred while processing your request.",
  "status": 500,
  "traceId": "00-6d1c4b…-a3f2…-00"
}
```

The `traceId` lets you find the matching log entry, and nothing about the exception leaks to the caller.

In **Development**, ASP.NET Core also adds the **developer exception page** (the exception message and stack trace), but `UseExceptionHandler()` catches exceptions before it can. To see the details on your machine and the safe version everywhere else, add the handler only outside Development:

```csharp
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler();
}
```

| Style | Without these lines | With them |
|---|---|---|
| Minimal API | `NotFound()` sends an empty body; an exception sends a bare 500 | Problem Details for both |
| Controller (`[ApiController]`) | `NotFound()` already sends Problem Details; an exception sends a bare 500 | Problem Details for both |

> **Gotcha:** Middleware only catches exceptions from the parts of the pipeline added **after** it. That's why `UseExceptionHandler()` goes first.

## Keep 400 and 413 errors from turning into 500s

When a request can't be read (bad JSON, a missing `[JsonRequired]` property, a body over `[RequestSizeLimit]`), ASP.NET Core throws a **`BadHttpRequestException`** that carries the right status code. `UseExceptionHandler()` treats it like any other exception and sends **500**. Minimal APIs handle it themselves in Production, but controllers don't, and neither does Development. Add a handler that keeps the exception's own status:

```csharp
// Infrastructure/Errors/BadRequestExceptionHandler.cs
using Microsoft.AspNetCore.Diagnostics;

public class BadRequestExceptionHandler(IProblemDetailsService problemDetails) : IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext context, Exception exception, CancellationToken ct)
    {
        if (exception is not BadHttpRequestException bad) return false;   // Microsoft.AspNetCore.Http

        context.Response.StatusCode = bad.StatusCode;                     // 400, 413…
        return await problemDetails.TryWriteAsync(new ProblemDetailsContext
        {
            HttpContext = context,
            ProblemDetails = { Detail = bad.Message },
        });
    }
}

// Program.cs
builder.Services.AddExceptionHandler<BadRequestExceptionHandler>();
```

```text
POST /api/comments   (body over [RequestSizeLimit(100)])
  without the handler → 500 "An error occurred while processing your request."
  with the handler    → 413 "Content Too Large", detail "Request body too large. The max request body size is 100 bytes."
```

## Return an error yourself

For outcomes you expect (a duplicate, a payment declined), return a result rather than throwing:

```csharp
// Minimal API
return TypedResults.Problem(
    title: "Payment declined",
    detail: "The card was declined by the bank.",
    statusCode: StatusCodes.Status402PaymentRequired);

// Controller
return Problem(
    title: "Payment declined",
    detail: "The card was declined by the bank.",
    statusCode: StatusCodes.Status402PaymentRequired);
```

Validation errors have their own shape, `ValidationProblemDetails`: see [Input Validation](/notes/dotnet-api/input-validation).

## Turn your own exceptions into status codes

When an exception should mean a particular status (a `KeyNotFoundException` → 404), implement **`IExceptionHandler`**. It works for both styles:

```csharp
// Infrastructure/Errors/NotFoundExceptionHandler.cs
using Microsoft.AspNetCore.Diagnostics;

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

// Program.cs
builder.Services.AddExceptionHandler<NotFoundExceptionHandler>();
```

Several handlers run in the order they're registered until one returns `true`.

> **Tip:** Exceptions are for the unexpected. For "no product with that id", return a 404 from the endpoint ([Requests & Responses](/notes/dotnet-api/requests-and-responses)): it's faster, clearer, and shows in the return type.

## Add extra fields to every error

```csharp
builder.Services.AddProblemDetails(o => o.CustomizeProblemDetails = ctx =>
{
    ctx.ProblemDetails.Instance = $"{ctx.HttpContext.Request.Method} {ctx.HttpContext.Request.Path}";
    ctx.ProblemDetails.Extensions["service"] = "shop-api";
});
```

## Write a log message

Ask for an **`ILogger<T>`**; the `T` becomes the **category** (usually the class name), so you can see where each message came from.

**Minimal API:** a parameter (`ILogger<Program>`, or any category type):

```csharp
app.MapPost("/orders", (CreateOrder dto, ILogger<Program> logger) =>
{
    logger.LogInformation("New order from {CustomerId}", dto.CustomerId);
    return TypedResults.Accepted("/orders/pending");
});
```

**Controller** (or any service): the constructor:

```csharp
[ApiController]
[Route("api/orders")]
public class OrdersController(ILogger<OrdersController> logger) : ControllerBase
{
    [HttpPost]
    public IActionResult Create(CreateOrder dto)
    {
        logger.LogInformation("New order from {CustomerId}", dto.CustomerId);
        return Accepted();
    }
}
```

| Level | Method | Use it for | Example |
|---|---|---|---|
| `Trace` | `LogTrace` | Very detailed steps, normally off | "Cache key computed: product:42" |
| `Debug` | `LogDebug` | Information useful while developing | "Found 3 matching discounts" |
| `Information` | `LogInformation` | Normal events worth recording | "Order 1042 placed" |
| `Warning` | `LogWarning` | Something unexpected, but the app carried on | "Payment API slow (2.4 s), retrying" |
| `Error` | `LogError` | An operation failed | "Couldn't send confirmation email" |
| `Critical` | `LogCritical` | The app (or a key part) can't work | "Database unreachable" |

## Log with searchable fields

Write **message templates**, not interpolated strings:

```csharp
// ✗ Interpolation: the log is just one flat string
logger.LogInformation($"Order {orderId} placed by {userId}");

// ✓ Template: the message AND the named values are stored
logger.LogInformation("Order {OrderId} placed by {UserId}", orderId, userId);
```

With a template, a log tool such as Seq, Application Insights or Elasticsearch stores `OrderId` and `UserId` as **fields**, so you can search for every log where `OrderId = 1042` across all servers. This is **structured logging**.

> **Gotcha:** The names in `{ }` are matched to the arguments **by position**, not by name. `"{OrderId} {UserId}", userId, orderId` stores them the wrong way round.

## Log an exception

Pass the exception as the **first** argument, so the stack trace is kept with your message:

```csharp
try
{
    await emailSender.SendAsync(order);
}
catch (SmtpException ex)
{
    logger.LogError(ex, "Couldn't send confirmation for order {OrderId}", order.Id);
}
```

> **Tip:** Log an exception **once**, where you handle it. If every layer catches, logs and re-throws, one failure appears five times. Unhandled exceptions are logged for you by `UseExceptionHandler()`.

## Choose what gets logged

Levels are set per **category** in `appsettings.json`; the most specific match wins, and anything below the level costs almost nothing:

```json
{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning",
      "Microsoft.EntityFrameworkCore.Database.Command": "Information",
      "ShopApi.Features.Payments": "Debug"
    }
  }
}
```

- `Microsoft.AspNetCore: Warning` hides the framework's chatty per-request messages.
- `Microsoft.EntityFrameworkCore.Database.Command: Information` logs the **SQL** EF Core runs. Useful in `appsettings.Development.json`, too noisy for production.
- Change a level on a server with an environment variable: `Logging__LogLevel__Default=Debug` ([Configuration & Environments](/notes/dotnet-api/configuration-and-environments)).

## Add context to several messages

A **scope** attaches the same values to every message logged inside it:

```csharp
using (logger.BeginScope(new Dictionary<string, object> { ["OrderId"] = order.Id }))
{
    logger.LogInformation("Charging card");
    logger.LogInformation("Reserving stock");
    // both messages carry OrderId
}
```

ASP.NET Core already adds a scope for each request with its **`TraceId`** (a correlation id). Search for one `TraceId` and you see everything that happened during that request.

> **Note:** The simple console logger hides scopes by default. JSON output, Serilog and Application Insights include them.

## Send logs somewhere useful

The default builder writes to the **console** and the debug window; Docker and Azure App Service both collect console output.

```csharp
builder.Logging.ClearProviders();
builder.Logging.AddJsonConsole();   // one JSON object per line: easy for log tools to read
```

**Serilog** adds many destinations ("sinks"): files, Seq, Elasticsearch, Application Insights:

```csharp
// dotnet add package Serilog.AspNetCore
builder.Host.UseSerilog((context, config) => config
    .ReadFrom.Configuration(context.Configuration)   // levels and sinks from appsettings.json
    .Enrich.FromLogContext()
    .WriteTo.Console());

var app = builder.Build();
app.UseSerilogRequestLogging();   // one tidy line per request: method, path, status, time
```

You still write `ILogger<T>` calls; Serilog just handles where they go. For larger systems, **OpenTelemetry** sends logs with **traces** and **metrics** to a monitoring tool ([Build & Deploy](/notes/dotnet-api/build-and-deploy)).

## Log one line per request

The framework's **HTTP logging** writes one entry per request. Choose the fields; bodies are off by default for good reason:

```csharp
using Microsoft.AspNetCore.HttpLogging;

builder.Services.AddHttpLogging(o =>
{
    o.LoggingFields = HttpLoggingFields.RequestMethod | HttpLoggingFields.RequestPath
                    | HttpLoggingFields.ResponseStatusCode | HttpLoggingFields.Duration;
    o.CombineLogs = true;   // one entry per request instead of two
});

var app = builder.Build();
app.UseHttpLogging();
```

Its messages use the category `Microsoft.AspNetCore.HttpLogging.HttpLoggingMiddleware` at `Information`, so raise that category if `Microsoft.AspNetCore` is at `Warning`.

## Log faster on hot paths

For code that runs thousands of times a second, a **source generator** writes optimised logging code:

```csharp
public static partial class LogMessages
{
    [LoggerMessage(Level = LogLevel.Information, Message = "Order {OrderId} placed")]
    public static partial void OrderPlaced(ILogger logger, int orderId);
}

LogMessages.OrderPlaced(logger, order.Id);
```

Normal `LogInformation` calls are fine for most code.

## How it works

### Why logging matters

When something goes wrong in production you can't attach a debugger. **Logs** are the record of what the app did. Good logs answer "what happened to order 1042 at 14:03?" in a minute; bad logs (or none) turn it into a day of guessing.

### Where an error goes

```text
exception in an endpoint or action
  → IExceptionHandlers you registered (in order; first to return true wins)
  → UseExceptionHandler's default: log it, 500 Problem Details
an empty 4xx/5xx result (NotFound(), 401 from authorisation)
  → UseStatusCodePages: Problem Details body
```

Controllers can also use **exception filters** (`IExceptionFilter`), which only see exceptions from actions. `IExceptionHandler` sees everything, so prefer it.

### What not to log

Logs are copied, kept for months and read by many people. Treat them as **public-ish**.

| Never log | Why |
|---|---|
| Passwords, tokens, API keys, connection strings | Anyone who can read the logs can use them |
| Full card numbers, bank details | Breaks PCI DSS rules |
| Personal data you don't need (addresses, dates of birth, health data) | GDPR: you must protect and be able to delete it |
| Whole request or response bodies by default | They often contain all of the above |

Log an **id** instead (`UserId`, `OrderId`) and look the details up when you need them. See [Logging & Monitoring](/notes/security/logging-monitoring-and-incident-response) in Security.

## Quick recap

- `AddProblemDetails()` + `UseExceptionHandler()` (first) + `UseStatusCodePages()` give JSON errors for both styles.
- `TypedResults.Problem` / `Problem()` for expected failures; `IExceptionHandler` for your own exceptions, and one for `BadHttpRequestException` so 400s and 413s don't become 500s.
- `ILogger<T>`: a parameter in Minimal APIs, the constructor in controllers and services.
- Levels: Trace, Debug, **Information**, **Warning**, **Error**, Critical, set per category in `Logging:LogLevel`.
- Message templates (`{OrderId}`), never `$"…"`; exceptions as the first argument, logged once.
- Scopes and the request `TraceId` tie messages together; JSON console, Serilog or OpenTelemetry for real storage.
- No secrets or unnecessary personal data in logs.
