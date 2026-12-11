# Background Services

> **Remember:** Work that's **slow**, **scheduled** or **doesn't need to finish before the response** belongs in the background. Inherit from **`BackgroundService`**, loop until the **cancellation token** fires, create a **DI scope** for each unit of work, and **catch exceptions** inside the loop. In-memory queues are lost on restart; use a **durable queue** or a job library when work must not be lost.

## Why run work in the background?

A web request should be quick. Some jobs aren't:

- sending emails or push notifications after an order,
- resizing uploaded images or generating a PDF report,
- clearing out expired data every night,
- reading messages from a queue (Azure Service Bus, RabbitMQ).

If the request waits for these, the user waits too, and a timeout can lose the work. Instead, the endpoint **accepts** the job (often returning **202 Accepted**) and a background service does it.

## The options

| Option | Good for | Survives a restart? |
|---|---|---|
| `BackgroundService` (built in) | Timers, queue consumers, simple jobs | Only if its work comes from somewhere durable |
| `Channel<T>` + `BackgroundService` | Quick in-process "do this later" queue | **No**: queued items are lost |
| **Hangfire** / **Quartz.NET** | Scheduled and retried jobs with a dashboard | Yes (jobs are stored in a database) |
| Message queue + Worker Service | Work shared between apps or servers | Yes |
| Azure Functions / AWS Lambda | Event-driven jobs without managing a server | Yes |

## A recurring job with `BackgroundService`

`BackgroundService` is an `IHostedService` that starts with the app and stops with it. You override one method, `ExecuteAsync`.

```csharp
public class ExpiredBasketCleaner(
    IServiceScopeFactory scopeFactory,
    ILogger<ExpiredBasketCleaner> logger) : BackgroundService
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

                int removed = await db.Baskets
                    .Where(b => b.UpdatedAt < DateTime.UtcNow.AddDays(-7))
                    .ExecuteDeleteAsync(stoppingToken);

                logger.LogInformation("Removed {Count} expired baskets", removed);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogError(ex, "Basket clean-up failed; will try again next hour");
            }
        }
    }
}

builder.Services.AddHostedService<ExpiredBasketCleaner>();
```

Four things to notice:

1. **Scopes.** A hosted service is a **singleton**, but `DbContext` is **scoped**. Injecting `AppDbContext` directly would keep one context for the life of the app (a captive dependency). Create a scope for each run instead (see [Dependency Injection & Middleware](/notes/dotnet/dependency-injection-and-middleware)).
2. **`PeriodicTimer`** waits between runs and stops waiting as soon as the app shuts down.
3. **`stoppingToken`** is cancelled when the app stops. Pass it to every async call so shutdown is quick.
4. **try/catch inside the loop.** Since .NET 6, an unhandled exception in a background service **stops the whole app** by default. Catching it keeps the job (and your API) running.

## A background queue with `Channel<T>`

A **channel** is a fast, thread-safe queue in memory. Endpoints write to it; a background service reads from it.

```csharp
public record EmailJob(string To, string Subject, string Body);

builder.Services.AddSingleton(Channel.CreateBounded<EmailJob>(capacity: 1000));
builder.Services.AddHostedService<EmailSender>();

app.MapPost("/orders", async (CreateOrder dto, Channel<EmailJob> queue) =>
{
    // … save the order …
    await queue.Writer.WriteAsync(new EmailJob(dto.Email, "Thanks for your order", "…"));
    return Results.Accepted();
});

public class EmailSender(Channel<EmailJob> queue, IServiceScopeFactory scopeFactory,
    ILogger<EmailSender> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var job in queue.Reader.ReadAllAsync(stoppingToken))
        {
            try
            {
                using var scope = scopeFactory.CreateScope();
                var mailer = scope.ServiceProvider.GetRequiredService<IMailer>();
                await mailer.SendAsync(job.To, job.Subject, job.Body, stoppingToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogError(ex, "Couldn't email {To}", job.To);
            }
        }
    }
}
```

A **bounded** channel (with a capacity) stops a flood of requests from using all the server's memory: when it's full, `WriteAsync` waits.

> **Warning:** Anything still in the channel when the app restarts or crashes is **gone**. That's fine for "nice to have" work. For work that **must** happen (payments, order emails), save it to the database first (an "outbox" table) or use a durable message queue, and let the background service pick it up from there.

## Shutting down gracefully

When the host stops (a deployment, scaling down, `Ctrl + C`), it cancels `stoppingToken` and waits a short time for `ExecuteAsync` to finish: **30 seconds** by default.

```csharp
builder.Services.Configure<HostOptions>(o => o.ShutdownTimeout = TimeSpan.FromSeconds(60));
```

Keep each unit of work **short**, and make jobs **idempotent** (safe to run twice), because a job cut off half-way may run again.

## Several servers: who runs the job?

With three copies of your API, a `BackgroundService` runs on **all three**. A queue consumer sharing the work is fine. A "send the daily report at 8 am" job would send **three** reports.

Fixes:

- run scheduled jobs in a **separate Worker Service** with a single instance,
- use **Hangfire** or **Quartz.NET** with a shared database, which makes sure each job runs once,
- or take a **distributed lock** (for example in Redis) before running.

## Worker Services: background work without a website

A **Worker Service** is a .NET app that only runs hosted services: no HTTP endpoints. It has the same DI, configuration and logging.

```bash
dotnet new worker -n OrderProcessor
```

Use one for queue consumers and scheduled jobs that you want to deploy and scale **separately** from the API.

## Hangfire in a nutshell

```csharp
builder.Services.AddHangfire(c => c.UseSqlServerStorage(connectionString));
builder.Services.AddHangfireServer();

BackgroundJob.Enqueue<IMailer>(m => m.SendWelcomeAsync(userId));                // once, as soon as possible
RecurringJob.AddOrUpdate<ReportService>("daily-report", r => r.SendAsync(), Cron.Daily(8)); // every day at 08:00
```

Jobs are stored in the database, **retried** automatically when they fail, and shown on a dashboard.

## Quick recap

- Move slow, scheduled or "after the response" work into the background; return 202 Accepted.
- `BackgroundService.ExecuteAsync`: loop until `stoppingToken` is cancelled; `PeriodicTimer` for schedules.
- Create a scope per unit of work for scoped services like `DbContext`.
- Catch exceptions inside the loop: an unhandled one stops the app.
- `Channel<T>` is a quick in-memory queue, but it's lost on restart; use an outbox, a message queue or Hangfire for important work.
- Every instance runs every background service; plan for scaling out.
