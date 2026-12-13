# Background Jobs, Files & Email

> **Remember:** Slow, scheduled or "after the response" work goes in a **`BackgroundService`**: loop until the **stopping token** fires, create a **DI scope** per unit of work, and **catch exceptions** in the loop. An in-memory `Channel<T>` queue is lost on restart; use an outbox, a message queue or **Hangfire** for work that must happen. Treat **uploads** as hostile (size, type by content, generated name, object storage), and send **email** through an `IEmailSender` from a background queue.

## Cheat sheet

| I want to… | Minimal API | Controller |
|---|---|---|
| Run a job every hour | A `BackgroundService` with `PeriodicTimer` + `AddHostedService<T>()` | Same |
| Use the database in a job | `IServiceScopeFactory.CreateScope()` per run | Same |
| Do work after responding | Write to a `Channel<T>`, return `TypedResults.Accepted(…)` | Write to a `Channel<T>`, return `Accepted()` |
| Work that must not be lost | Outbox table, message queue, or Hangfire | Same |
| Scheduled jobs on several servers | A single Worker Service, Hangfire/Quartz, or a distributed lock | Same |
| Accept a file | An `IFormFile file` parameter + `.DisableAntiforgery()` (token APIs) | An `IFormFile file` parameter |
| Limit upload size | `.WithMetadata(new RequestSizeLimitAttribute(5_000_000))` | `[RequestSizeLimit(5_000_000)]` |
| Check it's really an image | Read the first bytes (magic numbers) | Same |
| Store uploads | Object storage (Blob Storage, S3) behind an `IFileStore` | Same |
| Send a file back | `TypedResults.File(stream, "image/png", "photo.png")` | `File(stream, "image/png", "photo.png")` |
| Send email | An `IEmailSender` (MailKit, SendGrid…) called from a background worker | Same |
| Catch email in development | smtp4dev or Mailpit in Docker | Same |

## Run a job on a schedule

**`BackgroundService`** starts with the app and stops with it. Override `ExecuteAsync`, and wait between runs with a **`PeriodicTimer`**:

```csharp
// Features/Baskets/ExpiredBasketCleaner.cs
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
                var db = scope.ServiceProvider.GetRequiredService<ShopDb>();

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

// Program.cs
builder.Services.AddHostedService<ExpiredBasketCleaner>();
```

It works the same in Minimal API and controller projects. Four things to notice:

1. **Scopes.** A hosted service is a **singleton**, but `DbContext` is **scoped**. Injecting `ShopDb` directly would keep one context for the life of the app. Create a scope for each run ([Services & Dependency Injection](/notes/dotnet-api/services-and-dependency-injection#use-a-scoped-service-from-a-singleton)).
2. **`PeriodicTimer`** waits between runs and stops waiting as soon as the app shuts down.
3. **`stoppingToken`** is cancelled when the app stops. Pass it to every async call so shutdown is quick.
4. **try/catch inside the loop.** An unhandled exception in a background service **stops the whole app** by default. Catching it keeps the job (and your API) running.

## Do work after responding

A **`Channel<T>`** is a fast, thread-safe queue in memory. The endpoint writes a job and returns **202 Accepted**; a background service reads and does it:

```csharp
// Features/Orders/EmailJob.cs
public record EmailJob(string To, string Subject, string Body);

// Program.cs
builder.Services.AddSingleton(Channel.CreateBounded<EmailJob>(capacity: 1000));
builder.Services.AddHostedService<EmailJobWorker>();
```

**Minimal API:**

```csharp
app.MapPost("/orders", async (CreateOrder dto, Channel<EmailJob> queue) =>
{
    // … save the order …
    await queue.Writer.WriteAsync(new EmailJob(dto.Email, "Thanks for your order", "…"));
    return TypedResults.Accepted("/orders/pending");
});
```

**Controller:**

```csharp
[ApiController]
[Route("api/orders")]
public class OrdersController(Channel<EmailJob> queue) : ControllerBase
{
    [HttpPost]
    public async Task<IActionResult> Create(CreateOrder dto)
    {
        // … save the order …
        await queue.Writer.WriteAsync(new EmailJob(dto.Email, "Thanks for your order", "…"));
        return Accepted();
    }
}
```

The worker:

```csharp
// Features/Orders/EmailJobWorker.cs
public class EmailJobWorker(Channel<EmailJob> queue, IServiceScopeFactory scopeFactory,
    ILogger<EmailJobWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var job in queue.Reader.ReadAllAsync(stoppingToken))
        {
            try
            {
                using var scope = scopeFactory.CreateScope();
                var sender = scope.ServiceProvider.GetRequiredService<IEmailSender>();
                await sender.SendAsync(new EmailMessage(job.To, job.Subject, job.Body), stoppingToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogError(ex, "Couldn't email {To}", job.To);
            }
        }
    }
}
```

A **bounded** channel (with a capacity) stops a flood of requests using all the server's memory: when it's full, `WriteAsync` waits.

> **Warning:** Anything still in the channel when the app restarts or crashes is **gone**. For work that **must** happen (payments, order emails), save it to the database first (an **outbox** table) or use a durable message queue or Hangfire, and let the background service pick it up from there.

## Run jobs that survive restarts and retry

**Hangfire** stores jobs in a database, **retries** failures and shows a dashboard:

```csharp
// dotnet add package Hangfire.AspNetCore Hangfire.SqlServer
builder.Services.AddHangfire(c => c.UseSqlServerStorage(builder.Configuration.GetConnectionString("Shop")));
builder.Services.AddHangfireServer();

// Anywhere (an endpoint, a controller, a service): inject IBackgroundJobClient / IRecurringJobManager
jobs.Enqueue<IWelcomeMailer>(m => m.SendAsync(userId));                                      // once, soon
recurring.AddOrUpdate<ReportService>("daily-report", r => r.SendAsync(), Cron.Daily(8));     // every day at 08:00
```

**Quartz.NET** is the other popular scheduler. Both make sure each job runs **once** even with several servers.

## Stop jobs running on every server

With three copies of your API, a `BackgroundService` runs on **all three**. A queue consumer sharing the work is fine; a "send the daily report at 8 am" job would send **three** reports. Fixes:

- run scheduled jobs in a separate **Worker Service** with a single instance (`dotnet new worker -n OrderProcessor`: the same DI, configuration and logging, no HTTP endpoints),
- use Hangfire or Quartz.NET with a shared database,
- or take a **distributed lock** (for example in Redis) before running.

## Shut down gracefully

When the host stops (a deployment, scaling down, Ctrl + C), it cancels `stoppingToken` and waits for `ExecuteAsync` to finish: **30 seconds** by default:

```csharp
builder.Services.Configure<HostOptions>(o => o.ShutdownTimeout = TimeSpan.FromSeconds(60));
```

Keep each unit of work **short**, and make jobs **idempotent** (safe to run twice), because a job cut off half-way may run again.

## Accept a file upload

An uploaded file arrives as an **`IFormFile`**. Check it **before** doing anything with it.

**Minimal API:**

```csharp
app.MapPost("/pets/{petId:int}/photo", async (int petId, IFormFile file, IFileStore store, CancellationToken ct) =>
{
    if (PhotoRules.Check(file) is { } problem) return Results.Problem(problem, statusCode: 400);
    if (!await PhotoRules.HasImageSignatureAsync(file, ct))
        return Results.Problem("Only JPEG and PNG photos are allowed.", statusCode: 400);

    var key = $"pets/{petId}/{Guid.NewGuid()}{PhotoRules.Extension(file)}";   // never the user's file name
    await using var stream = file.OpenReadStream();
    await store.SaveAsync(key, stream, PhotoRules.ContentType(file), ct);
    return Results.Created($"/pets/{petId}/photo", new { key });
})
.DisableAntiforgery()                                        // see the note below
.WithMetadata(new RequestSizeLimitAttribute(6_000_000));     // reject huge bodies early
```

**Controller:**

```csharp
[ApiController]
[Route("pets/{petId:int}/photo")]
public class PetPhotosController(IFileStore store) : ControllerBase
{
    [HttpPost]
    [RequestSizeLimit(6_000_000)]
    public async Task<IActionResult> Upload(int petId, IFormFile file, CancellationToken ct)
    {
        if (PhotoRules.Check(file) is { } problem) return Problem(problem, statusCode: 400);
        if (!await PhotoRules.HasImageSignatureAsync(file, ct))
            return Problem("Only JPEG and PNG photos are allowed.", statusCode: 400);

        var key = $"pets/{petId}/{Guid.NewGuid()}{PhotoRules.Extension(file)}";
        await using var stream = file.OpenReadStream();
        await store.SaveAsync(key, stream, PhotoRules.ContentType(file), ct);
        return Created($"/pets/{petId}/photo", new { key });
    }
}
```

Both share the checks:

```csharp
// Features/Pets/PhotoRules.cs
public static class PhotoRules
{
    public const long MaxBytes = 5 * 1024 * 1024;

    private static readonly Dictionary<string, string> AllowedTypes = new()
    {
        [".jpg"] = "image/jpeg", [".jpeg"] = "image/jpeg", [".png"] = "image/png",
    };

    public static string Extension(IFormFile file) => Path.GetExtension(file.FileName).ToLowerInvariant();
    public static string ContentType(IFormFile file) => AllowedTypes[Extension(file)];

    public static string? Check(IFormFile file) =>
        file.Length is 0 or > MaxBytes ? "Photos must be between 1 byte and 5 MB."
        : !AllowedTypes.ContainsKey(Extension(file)) ? "Only JPEG and PNG photos are allowed."
        : null;

    // Real JPEGs start with FF D8 FF; real PNGs with 89 50 4E 47 0D 0A 1A 0A (their "magic numbers")
    public static async Task<bool> HasImageSignatureAsync(IFormFile file, CancellationToken ct)
    {
        var header = new byte[8];
        await using var stream = file.OpenReadStream();
        int read = await stream.ReadAtLeastAsync(header, header.Length, throwOnEndOfStream: false, ct);
        bool jpeg = read >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF;
        bool png = read >= 8 && header.AsSpan(0, 8).SequenceEqual(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A });
        return jpeg || png;
    }
}
```

```text
cat.png   (a real PNG)               → 201 {"key":"pets/7/15cb85b6-….png"}
evil.png  (a text file renamed .png) → 400 "Only JPEG and PNG photos are allowed."
big.png   (6 MB)                     → 400 "Photos must be between 1 byte and 5 MB."
```

> **Note:** Minimal APIs expect an **anti-forgery** check on any endpoint that reads form data, because browsers send cookies with forms automatically. Without `.DisableAntiforgery()` (or `app.UseAntiforgery()`), the upload fails with "contains anti-forgery metadata, but a middleware was not found". An API that authenticates with **bearer tokens** isn't open to that attack, so turning the check off is safe. If your API uses cookies, keep it on. Controllers don't add the check unless you ask for it.

## Store uploaded files

Store the **file** in object storage (Azure Blob Storage, Amazon S3) and its **details** (key, original name for display, size, uploader, date) in the database. Hide the storage behind an interface, so tests and local development can use a fake:

```csharp
// Infrastructure/Files/IFileStore.cs
public interface IFileStore
{
    Task SaveAsync(string key, Stream content, string contentType, CancellationToken ct);
    Task<Stream?> OpenAsync(string key, CancellationToken ct);   // null if there is no such file
}
```

```csharp
// Infrastructure/Files/BlobFileStore.cs
// dotnet add package Azure.Storage.Blobs
using Azure.Storage.Blobs;
using Azure.Storage.Blobs.Models;

public class BlobFileStore(BlobServiceClient client) : IFileStore
{
    private readonly BlobContainerClient _container = client.GetBlobContainerClient("uploads");

    public async Task SaveAsync(string key, Stream content, string contentType, CancellationToken ct) =>
        await _container.GetBlobClient(key).UploadAsync(content,
            new BlobUploadOptions { HttpHeaders = new BlobHttpHeaders { ContentType = contentType } }, ct);

    public async Task<Stream?> OpenAsync(string key, CancellationToken ct)
    {
        var blob = _container.GetBlobClient(key);
        return await blob.ExistsAsync(ct) ? await blob.OpenReadAsync(cancellationToken: ct) : null;
    }
}

// Program.cs
builder.Services.AddSingleton(new BlobServiceClient(builder.Configuration.GetConnectionString("Storage")));
builder.Services.AddSingleton<IFileStore, BlobFileStore>();
```

> **Tip:** Locally, **Azurite** (Azure's storage emulator) or **MinIO** (S3-compatible) run in Docker, so you can develop without a cloud account.

## Send a stored file back

Passing a **stream** sends the file without loading it all into memory. `fileDownloadName` adds `Content-Disposition: attachment`, so the browser saves it instead of opening it:

```csharp
// Minimal API
app.MapGet("/pets/{petId:int}/photo/{name}", async Task<Results<FileStreamHttpResult, NotFound>> (
    int petId, string name, IFileStore store, CancellationToken ct) =>
{
    // … check the caller may see this pet …
    var stream = await store.OpenAsync($"pets/{petId}/{Path.GetFileName(name)}", ct);
    return stream is null
        ? TypedResults.NotFound()
        : TypedResults.File(stream, "image/png", fileDownloadName: "photo.png");
});

// Controller
[HttpGet("{name}")]
public async Task<IActionResult> Download(int petId, string name, CancellationToken ct)
{
    var stream = await store.OpenAsync($"pets/{petId}/{Path.GetFileName(name)}", ct);
    return stream is null ? NotFound() : File(stream, "image/png", "photo.png");
}
```

Keep the storage container **private**. Either stream files through an endpoint that checks permissions (above), or hand out a short-lived **signed URL** (a SAS URL in Azure, a pre-signed URL in S3) so the browser downloads directly from storage for a few minutes only.

## Send email

Hide the provider behind an interface:

```csharp
// Infrastructure/Email/IEmailSender.cs
public record EmailMessage(string To, string Subject, string HtmlBody);

public interface IEmailSender
{
    Task SendAsync(EmailMessage message, CancellationToken ct);
}
```

An SMTP implementation with the popular **MailKit** library:

```csharp
// Infrastructure/Email/SmtpEmailSender.cs
// dotnet add package MailKit
using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Options;
using MimeKit;

public class SmtpEmailSender(IOptions<SmtpOptions> options) : IEmailSender
{
    public async Task SendAsync(EmailMessage message, CancellationToken ct)
    {
        var smtp = options.Value;
        var email = new MimeMessage();
        email.From.Add(MailboxAddress.Parse(smtp.From));
        email.To.Add(MailboxAddress.Parse(message.To));
        email.Subject = message.Subject;
        email.Body = new BodyBuilder { HtmlBody = message.HtmlBody }.ToMessageBody();

        using var client = new SmtpClient();
        await client.ConnectAsync(smtp.Host, smtp.Port, SecureSocketOptions.StartTls, ct);
        await client.AuthenticateAsync(smtp.UserName, smtp.Password, ct);
        await client.SendAsync(new SendRequest(email), ct);   // MailKit 5; in v4: SendAsync(email, ct)
        await client.DisconnectAsync(true, ct);
    }
}

// Program.cs
builder.Services.AddOptions<SmtpOptions>().Bind(builder.Configuration.GetSection("Smtp")).ValidateOnStart();
builder.Services.AddSingleton<IEmailSender, SmtpEmailSender>();
```

The host, user name and password come from [configuration](/notes/dotnet-api/configuration-and-environments), with the password kept as a secret. Providers such as **SendGrid**, **Mailgun**, **Amazon SES** and **Azure Communication Services** offer SMTP **and** their own HTTP APIs; another `IEmailSender` implementation is all it takes to switch.

**Send from the background**, as in [Do work after responding](/notes/dotnet-api/background-jobs-files-and-email#do-work-after-responding): don't make the user wait for an email server, or fail their booking because email is slow. Use an outbox or Hangfire for email that must not be lost (password resets, receipts).

In development, send to a **fake SMTP server** such as **smtp4dev** or **Mailpit** (both run in Docker), which catches every message so real people never get test email.

## How it works

### Why run work in the background?

A web request should be quick. Sending emails, resizing images, generating reports, clearing old data or reading a message queue aren't. If the request waits for them, the user waits too, and a timeout can lose the work.

| Option | Good for | Survives a restart? |
|---|---|---|
| `BackgroundService` (built in) | Timers, queue consumers, simple jobs | Only if its work comes from somewhere durable |
| `Channel<T>` + `BackgroundService` | Quick in-process "do this later" queue | **No**: queued items are lost |
| **Hangfire** / **Quartz.NET** | Scheduled and retried jobs with a dashboard | Yes (jobs are stored in a database) |
| Message queue + Worker Service | Work shared between apps or servers | Yes |
| Azure Functions / AWS Lambda | Event-driven jobs without managing a server | Yes |

### Upload checklist

| Check | Why |
|---|---|
| **Maximum size** per file and request | Stops one request filling your disk or memory (Kestrel's default body limit is about 30 MB) |
| **Allow-list of extensions** | `.exe`, `.html`, `.svg` (which can contain scripts) are rejected |
| **Check the content**, not just the name | Anyone can rename `virus.exe` to `cat.png`; the `Content-Type` header is chosen by the sender too |
| **Generated file name** | Stops path traversal (`../`) and overwriting other files |
| **Store outside the web root** | A file in `wwwroot` can be requested directly; an uploaded `.html` file would run on your domain |
| **Check permissions** | Can **this** user attach a photo to **this** pet? |
| **Scan for malware** if others will download it | Microsoft Defender for Storage, ClamAV, or your provider's scanning |
| **Re-encode images server-side** | Strips hidden content and metadata such as GPS location (ImageSharp) |

### Where to store files

| Option | Good | Not so good |
|---|---|---|
| **Object storage** (Blob Storage, S3) | Cheap, huge, durable, shared by every server | One more service to set up |
| Local disk | Simple for one server | Lost when a container restarts; not shared; backups are your job |
| The database (`varbinary`, `bytea`) | One place to back up | Bloats the database, slows backups and queries |

### Email good practice

- **Encode** anything a user typed before putting it in HTML email (`WebUtility.HtmlEncode`), just like a web page (see [XSS & CSRF](/notes/security/xss-and-csrf)).
- Use **templates** rather than building HTML in code, and include a plain-text version.
- Set up **SPF**, **DKIM** and **DMARC** records for your domain, or your email goes to spam.
- Don't reveal whether an account exists in password-reset flows ([Passwords & Authentication](/notes/security/passwords-and-authentication)).
- Respect **unsubscribe** for marketing email; it's a legal requirement in the UK and EU.

## Quick recap

- `BackgroundService.ExecuteAsync`: loop until `stoppingToken` is cancelled, `PeriodicTimer` for schedules, a scope per run, try/catch in the loop.
- `Channel<T>` + 202 Accepted for "after the response" work; it's lost on restart, so use an outbox, a queue or Hangfire for important work.
- Every instance runs every background service: single Worker Service, Hangfire/Quartz or a lock for scheduled jobs.
- Uploads: `IFormFile` (`.DisableAntiforgery()` for token-based Minimal APIs), size limit, extension and content checks, generated name, object storage behind `IFileStore`.
- Downloads: `TypedResults.File` / `File()` with a stream; private storage or signed URLs.
- Email: `IEmailSender` (MailKit or a provider), sent from the background; smtp4dev or Mailpit in development.
