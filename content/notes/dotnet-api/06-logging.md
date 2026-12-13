# Logging

> **Remember:** Inject **`ILogger<T>`**, pick the right **level**, and write **message templates** (`"Order {OrderId} placed"`), not interpolated strings, so logs stay **structured** and searchable. Set levels per category in configuration, add **scopes** for shared context, and **never log secrets or personal data**.

## Why logging matters

When something goes wrong in production you can't attach a debugger. **Logs** are the record of what the app did: which requests came in, what decisions it made, and what failed. Good logs answer "what happened to order 1042 at 14:03?" in a minute; bad logs (or none) turn it into a day of guessing.

## Writing a log message

ASP.NET Core has logging built in. Ask for an `ILogger<T>` in any class; the `T` becomes the **category**, usually the class name, so you can see where each message came from.

```csharp
public class OrderService(ILogger<OrderService> logger)
{
    public void Place(int orderId, decimal total)
    {
        logger.LogInformation("Placing order {OrderId} for {Total}", orderId, total);
        // …
    }
}
```

In a Minimal API endpoint, ask for `ILogger<Program>` as a parameter:

```csharp
app.MapPost("/orders", (CreateOrder dto, ILogger<Program> logger) =>
{
    logger.LogInformation("New order from {CustomerId}", dto.CustomerId);
    return Results.Accepted();
});
```

## Log levels

| Level | Method | Use it for | Example |
|---|---|---|---|
| `Trace` | `LogTrace` | Very detailed steps, normally off | "Cache key computed: product:42" |
| `Debug` | `LogDebug` | Information useful while developing | "Found 3 matching discounts" |
| `Information` | `LogInformation` | Normal events worth recording | "Order 1042 placed" |
| `Warning` | `LogWarning` | Something unexpected, but the app carried on | "Payment API slow (2.4 s), retrying" |
| `Error` | `LogError` | An operation failed | "Couldn't send confirmation email" |
| `Critical` | `LogCritical` | The app (or a key part) can't work | "Database unreachable" |

A setting decides the **minimum** level that's written. With `Information`, the `Trace` and `Debug` calls cost almost nothing and write nothing.

## Message templates, not string interpolation

```csharp
// ✗ Interpolation: the log is just one flat string
logger.LogInformation($"Order {orderId} placed by {userId}");

// ✓ Template: the message AND the named values are stored
logger.LogInformation("Order {OrderId} placed by {UserId}", orderId, userId);
```

With a template, a log tool such as Seq, Application Insights or Elasticsearch stores `OrderId` and `UserId` as **fields**. You can then search for "every log where `OrderId = 1042`" across all servers. This is called **structured logging**.

> **Gotcha:** The names in `{ }` are matched to the arguments **by position**, not by name. `"{OrderId} {UserId}", userId, orderId` stores them the wrong way round.

## Logging exceptions

Pass the exception as the **first** argument. The full stack trace is kept alongside your message.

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

> **Tip:** Log an exception **once**, where you handle it. If every layer catches, logs and re-throws, one failure appears five times. Unhandled exceptions are logged for you by ASP.NET Core's exception handling middleware (see [Handling errors](/notes/dotnet-api/dependency-injection-and-middleware)).

## Configuring levels

Levels are set per **category** in `appsettings.json`. The most specific matching category wins.

```json
{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning",
      "Microsoft.EntityFrameworkCore.Database.Command": "Information",
      "MyShop.Payments": "Debug"
    }
  }
}
```

- `Microsoft.AspNetCore: Warning` hides the framework's chatty per-request messages.
- `Microsoft.EntityFrameworkCore.Database.Command: Information` logs the **SQL** that EF Core runs. Useful in `appsettings.Development.json`, too noisy for production.
- Because logging reads normal configuration, you can change a level on the server with an environment variable: `Logging__LogLevel__Default=Debug` (see [Configuration & Environment Variables](/notes/dotnet-api/configuration-and-environment-variables)).

## Scopes: context for a group of messages

A **scope** attaches the same values to every message logged inside it, so you don't have to repeat them.

```csharp
using (logger.BeginScope(new Dictionary<string, object> { ["OrderId"] = order.Id }))
{
    logger.LogInformation("Charging card");
    logger.LogInformation("Reserving stock");
    // both messages carry OrderId
}
```

ASP.NET Core already adds a scope for each request with its **`TraceId`** (also called a correlation ID). Search for one `TraceId` and you see everything that happened during that request, even across services when you use OpenTelemetry.

> **Note:** The simple console logger hides scopes by default. JSON output, Serilog and Application Insights all include them.

## Where logs go: providers

The default builder writes to the **console** and the **debug** window. Where they end up after that depends on the host (Docker and Azure App Service both collect console output).

```csharp
builder.Logging.ClearProviders();
builder.Logging.AddJsonConsole();   // one JSON object per line: easy for log tools to read
```

### Logging every request

The framework can log one entry per request with **HTTP logging**. Choose the fields; bodies are off by default for good reason (see "What not to log" below):

```csharp
builder.Services.AddHttpLogging(o =>
{
    o.LoggingFields = HttpLoggingFields.RequestMethod | HttpLoggingFields.RequestPath
                    | HttpLoggingFields.ResponseStatusCode | HttpLoggingFields.Duration;
    o.CombineLogs = true;   // one entry per request instead of one for the request and one for the response
});

var app = builder.Build();
app.UseHttpLogging();
```

Its messages use the category `Microsoft.AspNetCore.HttpLogging.HttpLoggingMiddleware` at `Information` level, so set that category to `Information` if `Microsoft.AspNetCore` is at `Warning`.

### Serilog (popular library)

**Serilog** adds many destinations ("sinks"): files, Seq, Elasticsearch, Application Insights, and more.

```csharp
builder.Host.UseSerilog((context, config) => config
    .ReadFrom.Configuration(context.Configuration)   // levels and sinks from appsettings.json
    .Enrich.FromLogContext()
    .WriteTo.Console());

var app = builder.Build();
app.UseSerilogRequestLogging();   // one tidy line per request: method, path, status, time
```

You still write `ILogger<T>` calls in your code. Serilog just handles where they go.

### OpenTelemetry

For larger systems, **OpenTelemetry** sends logs together with **traces** and **metrics** to a monitoring tool, so a slow request links to its logs. See [Deployment & DevOps](/notes/dotnet-api/deployment-and-devops).

## Faster logging with `[LoggerMessage]`

For hot paths (code that runs thousands of times a second), a **source generator** writes optimised logging code for you:

```csharp
public static partial class LogMessages
{
    [LoggerMessage(Level = LogLevel.Information, Message = "Order {OrderId} placed")]
    public static partial void OrderPlaced(ILogger logger, int orderId);
}

LogMessages.OrderPlaced(logger, order.Id);
```

It avoids extra memory allocations and gives every message a fixed shape. Normal `LogInformation` calls are fine for most code.

## What not to log

Logs are copied, kept for months and read by many people. Treat them as **public-ish**.

| Never log | Why |
|---|---|
| Passwords, tokens, API keys, connection strings | Anyone who can read the logs can use them |
| Full card numbers, bank details | Breaks PCI DSS rules |
| Personal data you don't need (addresses, dates of birth, health data) | GDPR: you must protect and be able to delete it |
| Whole request or response bodies by default | They often contain all of the above |

Log an **ID** instead (`UserId`, `OrderId`) and look the details up when you need them. See [Logging & Monitoring](/notes/security/logging-monitoring-and-incident-response) in Security.

## Quick recap

- Inject `ILogger<T>`; the category is the class name.
- Levels: Trace, Debug, **Information**, **Warning**, **Error**, Critical. Configure the minimum per category in `Logging:LogLevel`.
- Use message templates (`{OrderId}`) for structured logs; never `$"…"` interpolation.
- Pass exceptions as the first argument, and log them once.
- Scopes and the request `TraceId` tie related messages together.
- Console/JSON by default; Serilog or OpenTelemetry for real log storage.
- No secrets or unnecessary personal data in logs.
