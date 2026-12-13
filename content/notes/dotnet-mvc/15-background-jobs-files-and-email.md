# Background Jobs, Files & Email

> **Remember:** Slow, scheduled or "after the response" work goes in a **`BackgroundService`**: loop until the **stopping token** fires, create a **DI scope** per unit of work, and **catch exceptions** in the loop. An in-memory `Channel<T>` queue is lost on restart; use an outbox, a message queue or **Hangfire** for work that must happen. Treat **uploads** as hostile (size, type by content, generated name, object storage), and send **email** through an `IEmailSender` from a background queue.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Run a job every hour | A `BackgroundService` with `PeriodicTimer` + `AddHostedService<T>()` |
| Use the database in a job | `IServiceScopeFactory.CreateScope()` per run |
| Do slow work after a form is posted | Write to a `Channel<T>`, set a `TempData` message, redirect |
| Work that must not be lost | Outbox table, message queue, or Hangfire |
| Scheduled jobs on several servers | A single Worker Service, Hangfire/Quartz, or a distributed lock |
| Tell users the work is still going | A `TempData` message, a status column, or an email when done |
| An upload form | `enctype="multipart/form-data"` + `<input asp-for="Photo" />` for an `IFormFile` property |
| Limit upload size | `[RequestSizeLimit(6_000_000)]` on the POST action |
| Check it's really an image | Read the first bytes (magic numbers) |
| Store uploads | Object storage (Blob Storage, S3) behind an `IFileStore`, **not** `wwwroot` |
| Show or download a stored file | An action returning `File(stream, contentType)` (+ a file name to download) |
| Send email | An `IEmailSender` (MailKit, SendGrid…) called from a background worker |
| Catch email in development | smtp4dev or Mailpit in Docker |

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

// Program.cs
builder.Services.AddHostedService<ExpiredBasketCleaner>();
```

Four things to notice:

1. **Scopes.** A hosted service is a **singleton**, but `DbContext` is **scoped**. Injecting `AppDbContext` directly would keep one context for the life of the app. Create a scope for each run ([Services & Dependency Injection](/notes/dotnet-mvc/services-and-dependency-injection#use-a-scoped-service-from-a-singleton)).
2. **`PeriodicTimer`** waits between runs and stops waiting as soon as the app shuts down.
3. **`stoppingToken`** is cancelled when the app stops. Pass it to every async call so shutdown is quick.
4. **try/catch inside the loop.** An unhandled exception in a background service **stops the whole app** by default. Catching it keeps the job (and your API) running.

## Do slow work after a form is posted

The contact form saves nothing slow itself. It writes a message to a **channel**, a fast thread-safe queue in memory, and redirects straight away:

```csharp
// Program.cs
builder.Services.AddSingleton(Channel.CreateBounded<EmailMessage>(500));
builder.Services.AddHostedService<EmailWorker>();
```

```csharp
// Controllers/ContactController.cs
using System.Net;
using System.Threading.Channels;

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
// Services/EmailWorker.cs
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

A **bounded** channel (with a capacity) stops a flood of requests using all the server's memory: when it's full, `WriteAsync` waits.

> **Warning:** Anything still in the channel when the app restarts, is redeployed or crashes is **gone**. For work that **must** happen (order confirmations, password resets), save it to the database first (an **outbox** table), or use Hangfire or a message queue, and let the background service pick it up from there.

## Tell users the work is still going

Background work finishes after the page has loaded, so tell users what to expect:

- a `TempData` message after the redirect ("Your report is being prepared; we'll email it to you"),
- a status column (`Pending`, `Done`, `Failed`) that a page shows and the worker updates,
- an email or notification when it's finished.

## Run jobs that survive restarts and retry

**Hangfire** stores jobs in a database, **retries** failures and shows a dashboard:

```csharp
// dotnet add package Hangfire.AspNetCore Hangfire.SqlServer
builder.Services.AddHangfire(c => c.UseSqlServerStorage(builder.Configuration.GetConnectionString("Shop")));
builder.Services.AddHangfireServer();

// Anywhere (a controller, a service): inject IBackgroundJobClient / IRecurringJobManager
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

The view model carries the file as an **`IFormFile`**:

```csharp
// Models/PhotoUploadModel.cs
public class PhotoUploadModel
{
    public int ProductId { get; set; }

    [Required(ErrorMessage = "Choose a photo.")]
    public IFormFile? Photo { get; set; }
}
```

The form **must** use `multipart/form-data`, or the browser sends only the file's name:

```cshtml
@* Views/Photos/Upload.cshtml *@
@model PhotoUploadModel

<h1>Upload a photo</h1>

<form asp-action="Upload" asp-route-id="@Model.ProductId" method="post" enctype="multipart/form-data">
    <label asp-for="Photo"></label>
    <input asp-for="Photo" accept=".jpg,.jpeg,.png" />   @* an IFormFile property → type="file" *@
    <span asp-validation-for="Photo"></span>

    <button type="submit">Upload</button>
</form>
```

`accept` only filters the browser's file picker; it's not a security check. The anti-forgery token is added as usual. Check the file **before** doing anything with it:

```csharp
// Controllers/PhotosController.cs
public class PhotosController(IFileStore store, AppDbContext db) : Controller
{
    [HttpPost]
    [ValidateAntiForgeryToken]
    [RequestSizeLimit(6_000_000)]                            // reject huge bodies early
    public async Task<IActionResult> Upload(int id, PhotoUploadModel form, CancellationToken ct)
    {
        if (form.Photo is { } photo && PhotoRules.Check(photo) is { } problem)
            ModelState.AddModelError(nameof(form.Photo), problem);
        else if (form.Photo is { } p && !await PhotoRules.HasImageSignatureAsync(p, ct))
            ModelState.AddModelError(nameof(form.Photo), "Only JPEG and PNG photos are allowed.");

        if (!ModelState.IsValid) return View(form);

        var key = $"products/{id}/{Guid.NewGuid()}{PhotoRules.Extension(form.Photo!)}";   // never the user's file name
        await using (var stream = form.Photo!.OpenReadStream())
            await store.SaveAsync(key, stream, PhotoRules.ContentType(form.Photo), ct);

        var product = await db.Products.FindAsync([id], ct);
        if (product is null) return NotFound();
        product.PhotoKey = key;
        await db.SaveChangesAsync(ct);

        TempData["Message"] = "Photo uploaded.";
        return RedirectToAction("Details", "Products", new { id });
    }
}
```

The checks live in one class:

```csharp
// Services/PhotoRules.cs
public static class PhotoRules
{
    public const long MaxBytes = 5 * 1024 * 1024;

    public static readonly Dictionary<string, string> AllowedTypes = new()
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

A body over `[RequestSizeLimit]` is rejected before the action runs, with an error status (400 or 413) instead of your form and a message. So keep the limit a little above the size you allow, and check the real size in `PhotoRules`, which gives the user a friendly error.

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

## Show or download a stored file

Keep the storage container **private** and serve files through an action, which can check permissions first. `File(…)` streams the content and disposes the stream afterwards:

```csharp
// GET /Photos/Show/5   used as <img src="/Photos/Show/5" alt="…">
[AllowAnonymous]
public async Task<IActionResult> Show(int id, CancellationToken ct)
{
    var product = await db.Products.FindAsync([id], ct);
    if (product?.PhotoKey is null) return NotFound();

    var stream = await store.OpenAsync(product.PhotoKey, ct);
    if (stream is null) return NotFound();

    return File(stream, PhotoRules.AllowedTypes[Path.GetExtension(product.PhotoKey)]);
}
```

Pass a file name, `File(stream, "application/pdf", "invoice-1042.pdf")`, to make the browser **download** it (`Content-Disposition: attachment`) instead of showing it. For big public files, a short-lived **signed URL** (a SAS URL in Azure, a pre-signed URL in S3) lets the browser download straight from storage.

> **Gotcha:** Never save uploads in `wwwroot`: anything there can be downloaded by anyone who guesses the URL, and an uploaded `.html` file would run on your domain.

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

The host, user name and password come from [configuration](/notes/dotnet-mvc/configuration-and-environments), with the password kept as a secret. Providers such as **SendGrid**, **Mailgun**, **Amazon SES** and **Azure Communication Services** offer SMTP **and** their own HTTP APIs; another `IEmailSender` implementation is all it takes to switch.

**Send from the background**, as in [Do slow work after a form is posted](/notes/dotnet-mvc/background-jobs-files-and-email#do-slow-work-after-a-form-is-posted): don't make the user wait for an email server, or fail their booking because email is slow. Use an outbox or Hangfire for email that must not be lost (password resets, receipts).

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
- `Channel<T>` + a `TempData` message and redirect for slow work after a form; it's lost on restart, so use an outbox, a queue or Hangfire for important work.
- Every instance runs every background service: single Worker Service, Hangfire/Quartz or a lock for scheduled jobs.
- Uploads: a `multipart/form-data` form with an `IFormFile`, size limit, extension and content checks, generated name, object storage behind `IFileStore` (never `wwwroot`).
- Downloads: `File(stream, contentType)` from an action that checks permissions; private storage or signed URLs.
- Email: `IEmailSender` (MailKit or a provider), sent from the background; smtp4dev or Mailpit in development.
