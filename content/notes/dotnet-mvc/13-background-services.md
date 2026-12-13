# Background Services

> **Remember:** Work that's **slow**, **scheduled** or **doesn't need to finish before the page loads** belongs in the background. The action **queues** the job and redirects straight away with a message; a class inheriting **`BackgroundService`** does the work. Loop until the **cancellation token** fires, create a **DI scope** for each unit of work, and **catch exceptions** inside the loop. In-memory queues are lost on restart, so use a **durable** store for work that must happen.

## Why run work in the background?

A page should load in well under a second. Some jobs take longer:

- sending a confirmation email after a form is submitted,
- resizing an uploaded photo or generating a PDF invoice,
- clearing out old data every night,
- importing a spreadsheet of products.

If the action does these itself, the user stares at a spinning tab, and a timeout or a closed browser can lose the work half-way. Instead, the action **accepts** the job, redirects with "We'll email you shortly", and a background service does the rest.

## The options

| Option | Good for | Survives a restart? |
|---|---|---|
| `BackgroundService` (built in) | Timers, queue readers, simple jobs | Only if its work comes from somewhere durable |
| `Channel<T>` + `BackgroundService` | A quick in-process "do this soon" queue | **No**: queued items are lost |
| **Hangfire** / **Quartz.NET** (libraries) | Scheduled and retried jobs, with a dashboard | Yes (jobs are stored in a database) |
| Message queue (Azure Service Bus, RabbitMQ) + a Worker Service | Work shared between apps or servers | Yes |

## A queue fed by a form

The contact form saves nothing slow itself. It writes a message to a **channel**, a fast thread-safe queue in memory, and redirects:

```csharp
public record EmailMessage(string To, string Subject, string HtmlBody);

// Program.cs
builder.Services.AddSingleton(Channel.CreateBounded<EmailMessage>(500));
builder.Services.AddHostedService<EmailWorker>();
```

```csharp
public class ContactController(Channel<EmailMessage> emails) : Controller
{
    public IActionResult Index() => View(new ContactForm());

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Index(ContactForm form)
    {
        if (!ModelState.IsValid) return View(form);

        await emails.Writer.WriteAsync(new EmailMessage(
            "help@example.com",
            $"Message from {form.Email}",
            $"<p>{WebUtility.HtmlEncode(form.Message)}</p>"));   // encode what the user typed

        TempData["Message"] = "Thanks! We'll reply within a day.";
        return RedirectToAction(nameof(Index));
    }
}
```

The worker reads the channel for as long as the app runs:

```csharp
public class EmailWorker(Channel<EmailMessage> queue, IServiceScopeFactory scopeFactory,
    ILogger<EmailWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var message in queue.Reader.ReadAllAsync(stoppingToken))
        {
            try
            {
                using var scope = scopeFactory.CreateScope();
                var sender = scope.ServiceProvider.GetRequiredService<IEmailSender>();
                await sender.SendAsync(message, stoppingToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogError(ex, "Couldn't send {Subject} email", message.Subject);
            }
        }
    }
}
```

A **bounded** channel (with a capacity) stops a flood of requests from using all the server's memory: when it's full, `WriteAsync` waits. (`IEmailSender` itself is on [Files & Email](/notes/dotnet-mvc/files-and-email).)

> **Warning:** Anything still in the channel when the app restarts, is redeployed or crashes is **gone**. That's fine for "nice to have" work. For work that **must** happen (order confirmations, password resets), save it to the database first (an **outbox** table), or use Hangfire or a message queue, and let the background service pick it up from there.

## A scheduled job

`BackgroundService` is an `IHostedService` that starts with the app and stops with it. Override `ExecuteAsync`:

```csharp
public class DiscontinuedProductCleaner(
    IServiceScopeFactory scopeFactory,
    ILogger<DiscontinuedProductCleaner> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromHours(1));

        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            try
            {
                using var scope = scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

                int removed = await db.Products
                    .Where(p => p.Discontinued)
                    .ExecuteDeleteAsync(stoppingToken);

                logger.LogInformation("Removed {Count} discontinued products", removed);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogError(ex, "Clean-up failed; will try again next hour");
            }
        }
    }
}

builder.Services.AddHostedService<DiscontinuedProductCleaner>();
```

Four things to notice:

1. **Scopes.** A hosted service is a **singleton**, but `AppDbContext` is **scoped**. Injecting it directly would keep one context for the life of the app (a captive dependency; see [Dependency Injection & Middleware](/notes/dotnet-mvc/dependency-injection-and-middleware)). Inject `IServiceScopeFactory` and create a scope for each run.
2. **`PeriodicTimer`** waits between runs, and stops waiting as soon as the app shuts down.
3. **`stoppingToken`** is cancelled when the app stops. Pass it to every async call so shutdown is quick.
4. **try/catch inside the loop.** An unhandled exception in a background service **stops the whole app** by default (since .NET 6). Catching it keeps the job, and the website, running.

## Shutting down gracefully

When the app stops (a deployment, scaling down, `Ctrl + C`), the host cancels `stoppingToken` and waits a short time for `ExecuteAsync` to finish: **30 seconds** by default.

```csharp
builder.Services.Configure<HostOptions>(o => o.ShutdownTimeout = TimeSpan.FromSeconds(60));
```

Keep each unit of work **short**, and make jobs **idempotent** (safe to run twice), because a job cut off half-way may run again.

## Several servers: who runs the job?

With three copies of your site behind a load balancer, a `BackgroundService` runs on **all three**. A queue reader sharing the work is fine; a "send the daily sales report at 8 am" job sends **three** reports.

Fixes:

- run scheduled jobs in a separate **Worker Service** (`dotnet new worker`) with a single instance: the same DI, configuration and logging, but no web pages,
- use **Hangfire** or **Quartz.NET** with a shared database, which makes sure each job runs once,
- or take a **distributed lock** (for example in Redis) before running.

**Hangfire** is worth knowing: you call `BackgroundJob.Enqueue(...)` from an action to run a method soon, or `RecurringJob.AddOrUpdate(...)` with a cron expression for schedules. Jobs are stored in SQL Server or another database, **retried** automatically when they fail, and shown on a dashboard page inside your app.

## Showing progress to the user

Background work finishes after the page has loaded, so tell users what to expect:

- a `TempData` message after the redirect ("Your report is being prepared; we'll email it to you"),
- a status column (`Pending`, `Done`, `Failed`) that a page shows and the worker updates,
- an email or notification when it's finished.

## Quick recap

- Move slow, scheduled or "after the page" work into the background; the action queues it and redirects with a `TempData` message.
- `BackgroundService.ExecuteAsync`: loop until `stoppingToken` is cancelled; `PeriodicTimer` for schedules.
- Create a scope per unit of work for scoped services like `DbContext`.
- Catch exceptions inside the loop: an unhandled one stops the app.
- `Channel<T>` is a quick in-memory queue that's lost on restart; use an outbox, a message queue or Hangfire for important work.
- Every instance runs every background service; plan for scaling out.
