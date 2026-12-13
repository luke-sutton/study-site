# Files & Email

> **Remember:** An upload form needs `method="post"` and `enctype="multipart/form-data"`, and the file arrives as an **`IFormFile`** on your view model. Treat it as hostile: limit its **size**, check its **type** by extension **and** content, give it a **generated name**, and store it **outside `wwwroot`** (object storage such as Azure Blob Storage in production). Send **email** through an `IEmailSender` interface, from a background queue, and catch development email with a fake SMTP server.

## Why these need care

Most real sites let people upload something (a product photo, a CV, a CSV import) and send email (account confirmation, password reset, receipts). Both reach outside your app:

- An upload is a file chosen by a stranger. It might be huge, might not be what it claims to be, or might be called `../../appsettings.json`.
- Email depends on another service that can be slow or down, and badly set-up email lands in spam.

## An upload form

The view model carries the file as an `IFormFile`:

```csharp
public class PhotoUploadModel
{
    public int ProductId { get; set; }

    [Required(ErrorMessage = "Choose a photo.")]
    public IFormFile? Photo { get; set; }
}
```

The form **must** use `multipart/form-data`, or the browser sends only the file's name:

```cshtml
@model PhotoUploadModel

<h1>Upload a photo</h1>

<form asp-action="Upload" asp-route-id="@Model.ProductId" method="post" enctype="multipart/form-data">
    <label asp-for="Photo"></label>
    <input asp-for="Photo" accept=".jpg,.jpeg,.png" />   @* an IFormFile property → type="file" *@
    <span asp-validation-for="Photo"></span>

    <button type="submit">Upload</button>
</form>
```

`accept` only filters the browser's file picker; it's not a security check. The anti-forgery token is added as usual.

## Checking the file on the server

```csharp
[Authorize(Roles = "Admin")]
public class PhotosController(AppDbContext db, IFileStore store) : Controller
{
    // GET /Photos/Upload/5
    public IActionResult Upload(int id) => View(new PhotoUploadModel { ProductId = id });

    // POST /Photos/Upload/5
    [HttpPost]
    [ValidateAntiForgeryToken]
    [RequestSizeLimit(6 * 1024 * 1024)]          // reject huge requests early
    public async Task<IActionResult> Upload(int id, PhotoUploadModel model, CancellationToken ct)
    {
        var product = await db.Products.FindAsync([id], ct);
        if (product is null) return NotFound();

        var file = model.Photo;
        if (file is not null)
        {
            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();

            if (file.Length is 0 or > PhotoRules.MaxBytes)
                ModelState.AddModelError(nameof(model.Photo), "Photos must be smaller than 5 MB.");
            else if (!PhotoRules.AllowedTypes.ContainsKey(extension)
                     || !await PhotoRules.HasImageSignatureAsync(file, ct))
                ModelState.AddModelError(nameof(model.Photo), "Only JPEG and PNG photos are allowed.");
        }

        if (!ModelState.IsValid) return View(model);

        var ext = Path.GetExtension(file!.FileName).ToLowerInvariant();
        var key = $"products/{id}/{Guid.NewGuid()}{ext}";      // never use the user's file name
        await using (var stream = file.OpenReadStream())
        {
            await store.SaveAsync(key, stream, PhotoRules.AllowedTypes[ext], ct);
        }

        product.PhotoKey = key;                                 // remember where it is
        await db.SaveChangesAsync(ct);

        TempData["Message"] = "Photo uploaded.";
        return RedirectToAction("Details", "Products", new { id });
    }
}
```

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

The file errors go into `ModelState` like any other validation error, so the form is shown again with the message next to the field. Tested with three uploads:

```text
cat.png   (a real PNG)               → 302 to /Products/Details/1, "Photo uploaded."
evil.png  (a text file renamed .png) → form again: "Only JPEG and PNG photos are allowed."
(no file chosen)                     → form again: "Choose a photo."
```

### Upload checklist

| Check | Why |
|---|---|
| **Maximum size** per file and per request | Stops one request filling your disk or memory. Kestrel's default request limit is about 30 MB; lower it with `[RequestSizeLimit]` |
| **Allow-list of extensions** | `.exe`, `.html` and `.svg` (which can contain scripts) are refused by default |
| **Check the content**, not just the name | Anyone can rename `virus.exe` to `cat.png`; the browser's `Content-Type` is chosen by the sender too |
| **Generated file name** | Stops path traversal (`../`) and overwriting other files (see [Injection Attacks](/notes/security/injection-attacks)) |
| **Store outside `wwwroot`** | Anything in `wwwroot` can be requested directly; an uploaded `.html` file would run on your domain |
| **Check permissions** | May **this** user change **this** product's photo? |
| **Scan for malware** if others will download it | Microsoft Defender for Storage, ClamAV, or your provider's scanning |
| **Re-encode images** | Resizing with a library such as ImageSharp strips hidden content and metadata such as GPS location |

## Where to store files

| Option | Good | Not so good |
|---|---|---|
| **Object storage** (Azure Blob Storage, Amazon S3) | Cheap, huge, durable, shared by every server | One more service to set up |
| Local disk (outside `wwwroot`) | Simple for one server and for development | Lost when a container is replaced; not shared between servers |
| The database (`varbinary`) | One place to back up | Bloats the database, slows backups and queries |

Store the **file** in object storage and its **details** (key, original name for display, size, uploader) in the database. Hide the storage behind an interface, so development and tests can use a simple version:

```csharp
public interface IFileStore
{
    Task SaveAsync(string key, Stream content, string contentType, CancellationToken ct);
    Task<Stream?> OpenAsync(string key, CancellationToken ct);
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
        if (!await blob.ExistsAsync(ct)) return null;
        return await blob.OpenReadAsync(cancellationToken: ct);
    }
}

builder.Services.AddSingleton(new BlobServiceClient(builder.Configuration.GetConnectionString("Storage")));
builder.Services.AddSingleton<IFileStore, BlobFileStore>();
```

> **Tip:** Locally, **Azurite** (Azure's storage emulator) runs in Docker, or write a small `DiskFileStore` that saves under an `App_Data` folder outside `wwwroot`.

## Showing and downloading files

Keep the storage container **private** and serve files through an action, which can check permissions first. `File(...)` streams the content and disposes the stream afterwards:

```csharp
// GET /Photos/Show/5   used as <img src="/Photos/Show/5" alt="…">
[AllowAnonymous]
public async Task<IActionResult> Show(int id, CancellationToken ct)
{
    var product = await db.Products.FindAsync([id], ct);
    if (product?.PhotoKey is null) return NotFound();

    var stream = await store.OpenAsync(product.PhotoKey, ct);
    if (stream is null) return NotFound();

    var contentType = PhotoRules.AllowedTypes[Path.GetExtension(product.PhotoKey)];
    return File(stream, contentType);
}
```

Pass a file name, `File(stream, "application/pdf", "invoice-1042.pdf")`, to make the browser **download** it (`Content-Disposition: attachment`) instead of showing it. For big public files, a short-lived **signed URL** (a SAS URL in Azure, a pre-signed URL in S3) lets the browser download straight from storage.

## Sending email

Hide the provider behind an interface:

```csharp
public record EmailMessage(string To, string Subject, string HtmlBody);

public interface IEmailSender
{
    Task SendAsync(EmailMessage message, CancellationToken ct);
}
```

An SMTP implementation with the popular **MailKit** library (`dotnet add package MailKit`):

```csharp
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

        using var client = new SmtpClient();                     // MailKit.Net.Smtp.SmtpClient
        await client.ConnectAsync(smtp.Host, smtp.Port, SecureSocketOptions.StartTls, ct);
        await client.AuthenticateAsync(smtp.UserName, smtp.Password, ct);
        await client.SendAsync(new SendRequest(email), ct);   // MailKit 5; in v4: SendAsync(email, ct)
        await client.DisconnectAsync(true, ct);
    }
}

builder.Services.Configure<SmtpOptions>(builder.Configuration.GetSection("Smtp"));
builder.Services.AddScoped<IEmailSender, SmtpEmailSender>();
```

The host, user name and password come from [configuration](/notes/dotnet-mvc/configuration-and-environment-variables), with the password kept as a secret. Providers such as **SendGrid**, **Mailgun**, **Amazon SES** and **Azure Communication Services** offer SMTP and their own HTTP APIs; another `IEmailSender` implementation is all it takes to switch.

**Send from the background.** Don't make the user wait for the email server, and don't fail their order because email is slow: queue the message from the action and let a worker send it, as shown on [Background Services](/notes/dotnet-mvc/background-services).

### Emails from ASP.NET Core Identity

Identity's account confirmation and password reset pages send email through **its own** interface, `Microsoft.AspNetCore.Identity.UI.Services.IEmailSender`. Until you register one, no emails go out. Implement it by calling your sender:

```csharp
public class IdentityEmailSender(Shop.Services.IEmailSender sender)
    : Microsoft.AspNetCore.Identity.UI.Services.IEmailSender
{
    public Task SendEmailAsync(string email, string subject, string htmlMessage) =>
        sender.SendAsync(new EmailMessage(email, subject, htmlMessage), CancellationToken.None);
}

builder.Services.AddTransient<Microsoft.AspNetCore.Identity.UI.Services.IEmailSender, IdentityEmailSender>();
```

### Email good practice

- **Encode** anything a user typed before putting it in HTML email (`WebUtility.HtmlEncode`), just as Razor does on a page (see [XSS & CSRF](/notes/security/xss-and-csrf)).
- Use **templates** rather than building HTML in code, and include a plain-text version.
- Set up **SPF**, **DKIM** and **DMARC** records for your domain, or your email goes to spam.
- In development, send to a **fake SMTP server** such as **smtp4dev** or **Mailpit** (both run in Docker), which catches every message so real people never get test email.
- Don't reveal whether an account exists in "forgot password" flows (see [Passwords & Authentication](/notes/security/passwords-and-authentication)).

## Quick recap

- Upload forms: `method="post"`, `enctype="multipart/form-data"`, an `IFormFile` property; `accept` is only a hint.
- On the server: limit size (`[RequestSizeLimit]`), allow-list extensions, check the first bytes, generate the name, check permissions; put problems in `ModelState`.
- Store files outside `wwwroot`, in object storage in production, with details in the database; serve them through an action with `File(...)`.
- Hide storage and email behind interfaces (`IFileStore`, `IEmailSender`) so they can be swapped and faked.
- Send email from a background queue; implement Identity's `IEmailSender` for confirmation emails; catch development email with smtp4dev or Mailpit.
