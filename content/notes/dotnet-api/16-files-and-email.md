# Files & Email

> **Remember:** Treat **uploaded files** as hostile: limit their **size**, check their **type** by extension **and** content, give them a **generated name**, and store them in **object storage** (Azure Blob Storage, Amazon S3), not in the database or `wwwroot`. Send **email** through an `IEmailSender` interface, from a **background queue**, using a proper email provider, and use a fake SMTP server in development.

## Why these need care

Almost every real app lets people upload something (a profile photo, a PDF invoice, a CSV import) and sends email (sign-up confirmation, password reset, receipts). Both reach outside your app:

- An upload is a file chosen by a stranger. It might be huge, might not be what it claims to be, or might have a name like `../../web.config`.
- Email depends on another service that can be slow or down, and badly configured email lands in spam.

## Accepting a file upload

ASP.NET Core gives you an uploaded file as an `IFormFile`. Check it **before** doing anything with it:

```csharp
app.MapPost("/pets/{petId:int}/photo", async (int petId, IFormFile file, IFileStore store, CancellationToken ct) =>
{
    // 1. Size: reject empty files and anything too big
    if (file.Length is 0 or > PhotoRules.MaxBytes)
        return Results.Problem("Photos must be between 1 byte and 5 MB.", statusCode: 400);

    // 2. Type: check the extension AND the first bytes of the file
    var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
    if (!PhotoRules.AllowedTypes.TryGetValue(extension, out var contentType)
        || !await PhotoRules.HasImageSignatureAsync(file, ct))
        return Results.Problem("Only JPEG and PNG photos are allowed.", statusCode: 400);

    // 3. Name: never use the user's file name; generate one
    var key = $"pets/{petId}/{Guid.NewGuid()}{extension}";

    await using var stream = file.OpenReadStream();
    await store.SaveAsync(key, stream, contentType, ct);
    return Results.Created($"/pets/{petId}/photo", new { key });
})
.DisableAntiforgery();   // see the note below
```

> **Note:** Minimal APIs expect an **anti-forgery** check on any endpoint that reads form data, because browsers send cookies with forms automatically. Without `.DisableAntiforgery()` (or `app.UseAntiforgery()`), the upload fails with "contains anti-forgery metadata, but a middleware was not found". An API that authenticates with **bearer tokens** isn't open to that attack (a browser never adds the `Authorization` header by itself), so turning the check off is safe. If your API uses cookies, keep it on.

```csharp
public static class PhotoRules
{
    public const long MaxBytes = 5 * 1024 * 1024;

    public static readonly Dictionary<string, string> AllowedTypes = new()
    {
        [".jpg"] = "image/jpeg", [".jpeg"] = "image/jpeg", [".png"] = "image/png",
    };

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

Tested with three uploads:

```text
cat.png   (a real PNG)               → 201 {"key":"pets/7/15cb85b6-….png"}
evil.png  (a text file renamed .png) → 400 "Only JPEG and PNG photos are allowed."
big.png   (6 MB)                     → 400 "Photos must be between 1 byte and 5 MB."
```

### Upload checklist

| Check | Why |
|---|---|
| **Maximum size** per file (and per request) | Stops one request filling your disk or memory. Kestrel's default body limit is about 30 MB; lower it with `[RequestSizeLimit]` where you can |
| **Allow-list of extensions** | `.exe`, `.html`, `.svg` (which can contain scripts) are rejected by default |
| **Check the content**, not just the name | Anyone can rename `virus.exe` to `cat.png`; the `Content-Type` header is chosen by the sender too |
| **Generated file name** | Stops path traversal (`../`) and overwriting other files (see [Injection Attacks](/notes/security/injection-attacks)) |
| **Store outside the web root** | A file in `wwwroot` can be requested directly; an uploaded `.html` file would run on your domain |
| **Check permissions** | Can **this** user attach a photo to **this** pet? (see [Authorisation & Access Control](/notes/security/authorisation-and-access-control)) |
| **Scan for malware** if others will download it | Microsoft Defender for Storage, ClamAV, or your provider's scanning |
| **Process images server-side** | Re-encoding or resizing (with a library such as ImageSharp) strips hidden content and metadata such as GPS location |

## Where to store files

| Option | Good | Not so good |
|---|---|---|
| **Object storage** (Azure Blob Storage, Amazon S3) | Cheap, huge, durable, shared by every server, serves files directly | One more service to set up |
| Local disk | Simple for one server | Lost when a container restarts; not shared between servers; backups are your job |
| The database (`varbinary`, `bytea`) | One place to back up | Bloats the database, slows backups and queries |

Store the **file** in object storage and its **details** (key, original name for display, size, uploader, date) in the database. Hide the storage behind an interface, so tests and local development can use a fake:

```csharp
builder.Services.AddSingleton(new BlobServiceClient(builder.Configuration.GetConnectionString("Storage")));
builder.Services.AddSingleton<IFileStore, BlobFileStore>();

public interface IFileStore
{
    Task SaveAsync(string key, Stream content, string contentType, CancellationToken ct);
    Task<Stream?> OpenAsync(string key, CancellationToken ct);   // null if there is no such file
}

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
```

### Sending files back

Return a file from an endpoint with `TypedResults.File` (or `Results.File`). Passing a **stream** sends it without loading the whole file into memory:

```csharp
app.MapGet("/pets/{petId:int}/photo/{name}", async Task<Results<FileStreamHttpResult, NotFound>> (
    int petId, string name, IFileStore store, CancellationToken ct) =>
{
    // … check the caller may see this pet …
    var stream = await store.OpenAsync($"pets/{petId}/{name}", ct);
    return stream is null
        ? TypedResults.NotFound()
        : TypedResults.File(stream, "image/png", fileDownloadName: "photo.png");
});
// Content-Type: image/png
// Content-Disposition: attachment; filename=photo.png
```

`fileDownloadName` adds `Content-Disposition: attachment`, which tells the browser to save the file instead of opening it.

**Serving files:** keep the container **private**. Either stream the file through an endpoint that checks permissions, or hand out a short-lived **signed URL** (a SAS URL in Azure, a pre-signed URL in S3) so the browser downloads directly from storage for a few minutes only. Set `Content-Disposition: attachment` for files that shouldn't open in the browser.

> **Tip:** Locally, **Azurite** (Azure's storage emulator) or **MinIO** (S3-compatible) run in Docker, so you can develop without a cloud account.

## Sending email

Hide the provider behind an interface, the same way:

```csharp
public record EmailMessage(string To, string Subject, string HtmlBody);

public interface IEmailSender
{
    Task SendAsync(EmailMessage message, CancellationToken ct);
}
```

An SMTP implementation using the popular **MailKit** library:

```csharp
// dotnet add package MailKit
using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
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
```

The SMTP host, user name and password come from [configuration](/notes/dotnet-api/configuration-and-environment-variables), with the password kept as a secret. Providers such as **SendGrid**, **Mailgun**, **Amazon SES** and **Azure Communication Services** offer SMTP **and** their own HTTP APIs; a second `IEmailSender` implementation is all it takes to switch.

### Send from the background

Don't make the user wait for an email server, and don't fail their booking because email is slow. Queue the message and let a [background service](/notes/dotnet-api/background-services) send it:

```csharp
builder.Services.AddSingleton(Channel.CreateBounded<EmailMessage>(500));
builder.Services.AddHostedService<EmailWorker>();

app.MapPost("/bookings", async (BookingRequest dto, Channel<EmailMessage> emails) =>
{
    // … save the booking …
    await emails.Writer.WriteAsync(new EmailMessage(dto.Email, "Your booking is confirmed",
        $"<p>See you on {dto.Date:dddd d MMMM}.</p>"));
    return Results.Accepted();
});

public class EmailWorker(Channel<EmailMessage> queue, IEmailSender sender, ILogger<EmailWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        await foreach (var message in queue.Reader.ReadAllAsync(stoppingToken))
        {
            try
            {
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

An in-memory channel loses queued emails if the app restarts. For important email (password resets, receipts), save it to an **outbox** table or use a job library such as Hangfire, which retries failures.

### Email good practice

- **Encode** anything a user typed before putting it in HTML email (`WebUtility.HtmlEncode`), just like a web page (see [XSS & CSRF](/notes/security/xss-and-csrf)).
- Use **templates** (Razor, Fluid, or the provider's templates) rather than building HTML in code, and always include a plain-text version.
- Set up **SPF**, **DKIM** and **DMARC** records for your domain, or your email goes to spam.
- In development, send to a **fake SMTP server** such as **smtp4dev** or **Mailpit** (both run in Docker) that catches every message so real people never get test email.
- Don't reveal whether an account exists in password-reset flows (see [Passwords & Authentication](/notes/security/passwords-and-authentication)).
- Respect **unsubscribe** for marketing email; it's a legal requirement in the UK and EU.

## Quick recap

- Uploads: limit size, allow-list extensions, check the file's real content, generate the name, check permissions.
- Store files in object storage with details in the database; keep containers private and use signed URLs or a checked endpoint.
- Hide storage and email providers behind interfaces (`IFileStore`, `IEmailSender`) so they can be faked and swapped.
- Send email from a background queue; use an outbox or Hangfire for email that must not be lost.
- Encode user input in emails, use templates, set up SPF/DKIM/DMARC, and catch development email with smtp4dev or Mailpit.
