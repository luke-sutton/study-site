# Errors & Logging

> **Remember:** Outside Development, `UseExceptionHandler("/Home/Error")` shows a friendly **error page** (status 500) instead of a stack trace; `UseStatusCodePagesWithReExecute("/Home/Status/{0}")` gives friendly pages for 404s and 403s too. Return `NotFound()` for missing things rather than throwing. Log with **`ILogger<T>`** and **message templates** (`"Product {ProductId} not found"`), set levels per category in configuration, log an exception **once**, and never log passwords, tokens or personal data.

## Cheat sheet

| I want to… | Do this |
|---|---|
| A friendly page instead of a crash | `app.UseExceptionHandler("/Home/Error")` (outside Development) + `Views/Shared/Error.cshtml` |
| See the full error while developing | Nothing: the developer exception page is on in Development |
| A friendly "page not found" | `app.UseStatusCodePagesWithReExecute("/Home/Status/{0}")` + a `Status(int code)` action |
| Return 404 from an action | `return NotFound();` |
| Show the request id to quote to support | `Activity.Current?.Id ?? HttpContext.TraceIdentifier` (the template's Error view does this) |
| Write a log message | `ILogger<ProductsController> logger` in the constructor; `logger.LogInformation("…", …)` |
| Log with searchable fields | `logger.LogWarning("Product {ProductId} not found", id)` |
| Log an exception | `logger.LogError(ex, "Couldn't send email for order {OrderId}", id)` |
| Hide noisy framework logs | `"Logging": { "LogLevel": { "Microsoft.AspNetCore": "Warning" } }` |
| See EF Core's SQL | `"Microsoft.EntityFrameworkCore.Database.Command": "Information"` |
| Change a level on a server | `Logging__LogLevel__Default=Debug` |
| Add context to several messages | `using (logger.BeginScope(…))` |
| One log line per request | `AddHttpLogging(…)` + `app.UseHttpLogging()`, or Serilog request logging |
| Files, Seq, Elasticsearch… | Serilog (`builder.Host.UseSerilog(…)`) |

## Show a friendly page when something breaks

The template already does this. **Outside Development**, an unhandled exception re-runs the request as `/Home/Error`, which shows `Views/Shared/Error.cshtml` with status **500**:

```csharp
// Program.cs
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");   // first: it only catches errors from what comes after
    app.UseHsts();
}
```

```csharp
// Controllers/HomeController.cs (from the template)
[ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
public IActionResult Error() =>
    View(new ErrorViewModel { RequestId = Activity.Current?.Id ?? HttpContext.TraceIdentifier });
```

The error view shows the **request id**, which the user can quote and you can find in the logs. Change `Views/Shared/Error.cshtml` to match your site: apologise, offer a link home, and show the id.

| Environment | What an unhandled exception shows |
|---|---|
| Development | The **developer exception page**: the exception, stack trace and request details (added automatically) |
| Production | Your friendly `Error.cshtml` with status **500** |

> **Warning:** Never show stack traces to real users: they reveal file paths, library versions and sometimes data. Keep the developer page for Development only ([Configuration & Environments](/notes/dotnet-mvc/configuration-and-environments#behave-differently-per-environment)).

## Show a friendly "page not found"

`NotFound()` and `Forbid()` send an empty response by default, so the browser shows its own blank page. **Status code pages** re-run the request to an action of yours:

```csharp
// Program.cs, after UseExceptionHandler
app.UseStatusCodePagesWithReExecute("/Home/Status/{0}");
```

```csharp
// Controllers/HomeController.cs
public IActionResult Status(int id)
{
    Response.StatusCode = id;                              // keep the real status (404, 403…)
    return View(id == 404 ? "NotFound" : "Status", id);   // Views/Home/NotFound.cshtml, Status.cshtml
}
```

```cshtml
@* Views/Home/NotFound.cshtml *@
@{ ViewData["Title"] = "Page not found"; }

<h1>Sorry, we can't find that page</h1>
<p><a asp-controller="Home" asp-action="Index">Go to the home page</a></p>
```

It works for unknown URLs and for any `return NotFound();` in an action. **ReExecute** keeps the original URL in the address bar and sends the real status code; `UseStatusCodePagesWithRedirects` instead redirects to the error page, which loses the status.

## Return "not found" from an action

For things you expect (no product with that id), return a result rather than throwing:

```csharp
public async Task<IActionResult> Details(int id)
{
    var product = await products.GetAsync(id);
    if (product is null) return NotFound();      // 404, shown by the status code page above
    return View(product);
}
```

Exceptions are for the unexpected: a database that's down, a bug. They're slower, end up as 500s, and fill the error logs with noise.

## Write a log message

Logging is built in. Ask for an **`ILogger<T>`** in any constructor; the `T` becomes the **category** (usually the class name), so you can see where each message came from:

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

Running locally, messages appear in the terminal where `dotnet run` is running, and in your IDE's output window.

| Level | Method | Use it for | Example |
|---|---|---|---|
| `Trace` | `LogTrace` | Very detailed steps, normally off | "Cache key computed: product:42" |
| `Debug` | `LogDebug` | Information useful while developing | "Found 3 matching discounts" |
| `Information` | `LogInformation` | Normal events worth recording | "Order 1042 placed" |
| `Warning` | `LogWarning` | Something unexpected, but the app carried on | "Product 99 not found" |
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

With a template, a log tool such as Seq, Application Insights or Elasticsearch stores `OrderId` and `UserId` as **fields**, so you can search for every log where `OrderId = 1042`. This is **structured logging**.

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
    TempData["Message"] = "Your order is placed, but the confirmation email is delayed.";
}
```

> **Tip:** Log an exception **once**, where you handle it. If every layer catches, logs and re-throws, one failure appears five times. Unhandled exceptions are logged for you by `UseExceptionHandler`.

## Choose what gets logged

Levels are set per **category** in `appsettings.json`; the most specific match wins, and anything below the level costs almost nothing:

```json
{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning",
      "Microsoft.EntityFrameworkCore.Database.Command": "Information",
      "Shop.Services.Payments": "Debug"
    }
  }
}
```

- `Microsoft.AspNetCore: Warning` hides the framework's chatty per-request messages.
- `Microsoft.EntityFrameworkCore.Database.Command: Information` logs the **SQL** EF Core runs: useful in `appsettings.Development.json`, too noisy for production.
- Change a level on a server with an environment variable: `Logging__LogLevel__Default=Debug` ([Configuration & Environments](/notes/dotnet-mvc/configuration-and-environments)).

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

ASP.NET Core already adds a scope for each request with its **`TraceId`**, the same id the error page shows. Search for it and you see everything that happened during that page view.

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

You still write `ILogger<T>` calls; Serilog just handles where they go.

## Log faster on hot paths

```csharp
public static partial class LogMessages
{
    [LoggerMessage(Level = LogLevel.Information, Message = "Order {OrderId} placed")]
    public static partial void OrderPlaced(ILogger logger, int orderId);
}

LogMessages.OrderPlaced(logger, order.Id);
```

The source generator writes optimised code for messages logged thousands of times a second. Normal `LogInformation` calls are fine for most code.

## How it works

### Where an error goes

```text
exception in an action or view
  → UseExceptionHandler (outside Development): logs it, re-runs the request as /Home/Error → 500 page
  → in Development: the developer exception page instead
an empty 4xx result (NotFound(), Forbid())
  → UseStatusCodePagesWithReExecute: re-runs as /Home/Status/404 → your page, still 404
```

Controllers can also use **exception filters** (`IExceptionFilter`), which only see exceptions from actions; `UseExceptionHandler` sees everything, so prefer it.

### Why logging matters

When a page breaks in production you can't attach a debugger. **Logs** are the record of what the app did: which pages were requested, what decisions it made, what failed. Good logs answer "why did Ann's order form fail at 14:03?" in a minute.

### What not to log

Logs are copied, kept for months and read by many people. Treat them as **public-ish**.

| Never log | Why |
|---|---|
| Passwords, tokens, API keys, connection strings | Anyone who can read the logs can use them |
| Full card numbers, bank details | Breaks PCI DSS rules |
| Personal data you don't need (addresses, dates of birth, health data) | GDPR: you must protect and be able to delete it |
| Whole form posts by default | They often contain all of the above |

Log an **id** instead (`UserId`, `OrderId`) and look the details up when you need them. See [Logging & Monitoring](/notes/security/logging-monitoring-and-incident-response) in Security.

## Quick recap

- Outside Development: `UseExceptionHandler("/Home/Error")` first in the pipeline → a friendly 500 page with the request id; the developer exception page in Development.
- `UseStatusCodePagesWithReExecute("/Home/Status/{0}")` + a `Status` action for friendly 404/403 pages that keep the real status.
- `return NotFound()` for expected misses; exceptions for the unexpected.
- `ILogger<T>` in the constructor; levels Trace → Critical set per category in `Logging:LogLevel`.
- Message templates (`{OrderId}`), never `$"…"`; exceptions as the first argument, logged once.
- Scopes and the `TraceId` tie a page view's messages together; JSON console or Serilog for real storage; no secrets or unnecessary personal data.
