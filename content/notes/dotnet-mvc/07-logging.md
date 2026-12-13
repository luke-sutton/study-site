# Logging

> **Remember:** Inject **`ILogger<T>`**, pick the right **level**, and write **message templates** (`"Product {ProductId} not found"`), not interpolated strings, so logs stay **structured** and searchable. Set levels per category in `appsettings.json`, use the request's **TraceId** to follow one page view, and **never log passwords, tokens or personal data**.

## Why logging matters

When a page breaks in production you can't attach a debugger. **Logs** are the record of what the app did: which pages were requested, what decisions it made and what failed. Good logs answer "why did Ann's order form fail at 14:03?" in a minute; without them it's a day of guessing.

## Writing a log message

Logging is built in. Ask for an `ILogger<T>` in any constructor; the `T` becomes the **category** (usually the class name), so you can see where each message came from.

```csharp
public class ProductsController(IProductService products, ILogger<ProductsController> logger) : Controller
{
    public async Task<IActionResult> Details(int id)
    {
        var product = await products.GetAsync(id);
        if (product is null)
        {
            logger.LogWarning("Product {ProductId} not found", id);
            return NotFound();
        }
        return View(product);
    }
}
```

Running locally, messages appear in the terminal where `dotnet run` is running (and in your IDE's output window):

```text
warn: Shop.Controllers.ProductsController[0]
      Product 99 not found
```

## Log levels

| Level | Method | Use it for | Example |
|---|---|---|---|
| `Trace` | `LogTrace` | Very detailed steps, normally off | "Cache key computed: product:42" |
| `Debug` | `LogDebug` | Information useful while developing | "Found 3 matching discounts" |
| `Information` | `LogInformation` | Normal events worth recording | "Order 1042 placed" |
| `Warning` | `LogWarning` | Something unexpected, but the app carried on | "Product 99 not found" |
| `Error` | `LogError` | An operation failed | "Couldn't send confirmation email" |
| `Critical` | `LogCritical` | The app (or a key part) can't work | "Database unreachable" |

A setting decides the **minimum** level that's written. With `Information`, `Trace` and `Debug` calls cost almost nothing and write nothing.

## Message templates, not string interpolation

```csharp
// ✗ Interpolation: the log is just one flat string
logger.LogInformation($"Order {orderId} placed by {userId}");

// ✓ Template: the message AND the named values are stored
logger.LogInformation("Order {OrderId} placed by {UserId}", orderId, userId);
```

With a template, log tools such as Seq, Application Insights or Elasticsearch store `OrderId` and `UserId` as **fields**, so you can search for "every log where `OrderId = 1042`". This is **structured logging**.

> **Gotcha:** The names in `{ }` are matched to the arguments **by position**, not by name. `"{OrderId} {UserId}", userId, orderId` stores them the wrong way round.

## Logging exceptions

Pass the exception as the **first** argument, so the stack trace is kept with your message:

```csharp
try
{
    await emailSender.SendAsync(message, ct);
}
catch (Exception ex)
{
    logger.LogError(ex, "Couldn't send confirmation for order {OrderId}", order.Id);
}
```

> **Tip:** Log an exception **once**, where you handle it. You don't need to catch and log in every action: unhandled exceptions are logged for you by ASP.NET Core before the error page is shown (see [Dependency Injection & Middleware](/notes/dotnet-mvc/dependency-injection-and-middleware)).

## Configuring levels

Levels are set per **category** in `appsettings.json`; the most specific matching category wins.

```json
{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning",
      "Microsoft.EntityFrameworkCore.Database.Command": "Information",
      "Shop.Services": "Debug"
    }
  }
}
```

- `Microsoft.AspNetCore: Warning` hides the framework's chatty per-request messages (the template sets this).
- `Microsoft.EntityFrameworkCore.Database.Command: Information` logs the **SQL** that EF Core runs: very useful in `appsettings.Development.json`, too noisy for production.
- Because logging reads normal configuration, you can change a level on a server with an environment variable: `Logging__LogLevel__Default=Debug` (see [Configuration & Environment Variables](/notes/dotnet-mvc/configuration-and-environment-variables)).

## Scopes and the TraceId

A **scope** attaches the same values to every message logged inside it:

```csharp
using (logger.BeginScope(new Dictionary<string, object> { ["OrderId"] = order.Id }))
{
    logger.LogInformation("Charging card");
    logger.LogInformation("Reserving stock");
    // both messages carry OrderId
}
```

ASP.NET Core already adds a scope for each request with its **`TraceId`**. Search for one `TraceId` and you see everything that happened while building that page. The template's error page shows it as the **Request ID**, so a user can tell support exactly which request failed.

> **Note:** The simple console logger hides scopes by default. JSON console output, Serilog and Application Insights include them.

## One line per request

To log every page request (method, path, status code, time taken), add a small middleware (see the timing example on [Dependency Injection & Middleware](/notes/dotnet-mvc/dependency-injection-and-middleware)) or use **Serilog**'s request logging below. ASP.NET Core also has built-in **HTTP logging** (`builder.Services.AddHttpLogging(...)` and `app.UseHttpLogging()`), which can include headers.

## Where logs go: providers

The default builder writes to the **console** and the **debug** window. Hosts such as Docker and Azure App Service collect console output.

```csharp
builder.Logging.ClearProviders();
builder.Logging.AddJsonConsole();   // one JSON object per line: easy for log tools to read
```

### Serilog (popular library)

**Serilog** adds many destinations ("sinks"): files, Seq, Elasticsearch, Application Insights.

```csharp
builder.Services.AddSerilog((services, config) => config
    .ReadFrom.Configuration(builder.Configuration)   // levels and sinks from appsettings.json
    .Enrich.FromLogContext()
    .WriteTo.Console());

var app = builder.Build();
app.UseSerilogRequestLogging();   // one tidy line per request: method, path, status, time
```

You still write `ILogger<T>` calls in your code; Serilog only decides where they go.

## Faster logging with `[LoggerMessage]`

For code that runs thousands of times a second, a **source generator** writes optimised logging code:

```csharp
public static partial class LogMessages
{
    [LoggerMessage(Level = LogLevel.Information, Message = "Product {ProductId} viewed")]
    public static partial void ProductViewed(ILogger logger, int productId);
}

LogMessages.ProductViewed(logger, product.Id);
```

Normal `LogInformation` calls are fine for most code.

## What not to log

Logs are copied, kept for months and read by many people. Treat them as **public-ish**.

| Never log | Why |
|---|---|
| Passwords, tokens, cookies, connection strings | Anyone who can read the logs can use them |
| Full card numbers, bank details | Breaks PCI DSS rules |
| Personal data you don't need (addresses, dates of birth) | GDPR: you must protect it and be able to delete it |
| Whole form posts or request bodies by default | They often contain all of the above |

Log an **ID** (`UserId`, `OrderId`) and look the details up when you need them. See [Logging & Monitoring](/notes/security/logging-monitoring-and-incident-response).

## Quick recap

- Inject `ILogger<T>`; the category is the class name.
- Levels: Trace, Debug, **Information**, **Warning**, **Error**, Critical; set the minimum per category in `Logging:LogLevel`.
- Message templates (`{ProductId}`) give structured logs; never `$"…"` in log calls; placeholders match by position.
- Pass exceptions first, and log them once; unhandled ones are logged for you.
- Scopes and the request `TraceId` tie a page view's messages together.
- Console by default; JSON console, Serilog or Application Insights in production; no secrets or unnecessary personal data.
