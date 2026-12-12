---
id: umbraco
label: Umbraco site
type: fullstack
summary: An Umbraco CMS site. The office manager edits rooms and news in the backoffice; staff sign in as members to book rooms.
---

# RoomBook as an Umbraco site

**RoomBook** lets staff at a small office (about 40 people, 6 meeting rooms) book a meeting room for a time slot. Two bookings can't overlap in the same room.

In this version, RoomBook is the office's **intranet**, built on the **Umbraco CMS**. The office manager manages the **rooms** (photos, capacity, facilities) and the **news** in the backoffice, without a developer. Staff sign in as Umbraco **members** to book. Bookings are application data, so they live in **a custom table**, not in the content tree.

- **Stack:** Umbraco 17 (LTS) on ASP.NET Core 10, Razor templates, Models Builder, EF Core for the bookings table, SQL Server, uSync
- **Who's who:** the office manager is a backoffice **user** (Editors group); staff are **members** (Staff group); developers are backoffice Administrators
- **New to Umbraco?** Start with the [Umbraco notes](/notes/umbraco/getting-started).

```text
roombook/
  src/RoomBook.Web/
    Composers/          RoomBookComposer.cs
    Controllers/        BookingSurfaceController.cs, MyBookingsController.cs (route hijack)
    Data/               BookingsDbContext.cs, Migrations/
    Models/             BookingForm.cs, view models
    Notifications/      handlers (room rules, member deleted)
    Views/              master.cshtml, home.cshtml, roomList.cshtml, room.cshtml, Partials/
    umbraco/models/     generated models (committed)
    uSync/              document types, data types, templates as files (committed)
    App_Plugins/RoomBook/  backoffice dashboard
  tests/RoomBook.Tests/
  README.md
```

## 1. Plan the app

- **Content model (what editors manage):** Home (title, intro, news blocks), Room List, Room (name, capacity, photo, description, has screen), News Article, My Bookings page.
- **Application data (what users create):** bookings, stored in a `roomBookBooking` table with the room's **key** and the member's **key**.
- **User stories:** "As the office manager, I can add a new room with a photo and publish it without a developer." "As staff, I can sign in, see the rooms and book a free one for up to 4 hours." "I can see and cancel my bookings."
- **Decision (ADR-001):** Umbraco, because editors need to manage rooms and news themselves; bookings in a custom table, because they're high-volume data that doesn't need publishing or versions.

## 2. Set up the repository and conventions

The Umbraco template includes a `.gitignore` that already leaves out `umbraco/Data`, logs and other generated files. Commit the **generated models** (`umbraco/models`) and the **uSync** folder, because they're how document type changes reach other environments. Agree from day one that nobody creates document types in staging or production by hand.

## 3. Create the app (front end and/or back end)

```bash
dotnet new install Umbraco.Templates
dotnet new umbraco -n RoomBook.Web -o src/RoomBook.Web -r LTS --development-database-type SQLite
dotnet add src/RoomBook.Web package uSync
dotnet new xunit -n RoomBook.Tests -o tests/RoomBook.Tests
```

SQLite is quick to start with, but production will use SQL Server, and EF Core migrations are specific to a database provider. Switch development to SQL Server in Docker before you create the bookings migrations (see stage 6).

The backoffice only works over **HTTPS**, so run the `https` launch profile. **Walking skeleton:** a Room document type with a template, one published Room page showing its name and capacity, and uSync writing the document type to disk.

## 4. Automate builds and tests from day one

CI runs `dotnet build -c Release` and `dotnet test`. Use a source code Models Builder mode in development and turn on `RazorCompileOnBuild`, so the build **compiles every template**: a template that uses a renamed property fails CI rather than the live site. Publish the app as the build artefact.

## 5. Configuration, environments and secrets

Most differences between environments are Umbraco settings:

| Setting | Development | Production |
|---|---|---|
| `ModelsBuilder:ModelsMode` | `SourceCodeAuto` | `Nothing` |
| `Runtime:Mode` | `BackofficeDevelopment` | `Production` |
| `WebRouting:UmbracoApplicationUrl` | not set | `https://intranet.example.com` |
| `ConnectionStrings:umbracoDbDSN` | local SQL Server (User Secrets) | the host's secret settings |

Production mode won't start unless the app is a Release build, the application URL is set and `ModelsMode` is `Nothing`. Keep the unattended install password, the SMTP password and any Delivery API key out of Git.

## 6. Design the database

Umbraco manages its **own** tables, so your design work is the **content model** (document types, compositions, data types, kept in uSync) and the **bookings table**, which you own:

```csharp
public class Booking
{
    public int Id { get; set; }
    public Guid RoomKey { get; set; }        // the Room content item's key
    public Guid MemberKey { get; set; }      // the signed-in member who booked
    public string Title { get; set; } = "";
    public DateTime StartsUtc { get; set; }
    public DateTime EndsUtc { get; set; }
}

public class BookingsDbContext(DbContextOptions<BookingsDbContext> options) : DbContext(options)
{
    public DbSet<Booking> Bookings => Set<Booking>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        var booking = modelBuilder.Entity<Booking>();
        booking.ToTable("roomBookBooking");            // prefix custom tables so they're easy to spot
        booking.Property(b => b.Title).HasMaxLength(100);
        booking.HasIndex(b => new { b.RoomKey, b.StartsUtc });
    }
}
```

Register it in a composer so it uses Umbraco's database and connection string, and apply migrations at start-up:

```csharp
builder.Services.AddUmbracoDbContext<BookingsDbContext>((serviceProvider, options) =>
    options.UseUmbracoDatabaseProvider(serviceProvider));
builder.AddNotificationAsyncHandler<UmbracoApplicationStartedNotification, RunBookingsMigrations>();
```

See [Custom Database Tables](/notes/umbraco/custom-database-tables) for the migration handler. Store **keys**, not ids: ids differ between environments, keys don't. Seed sample rooms in development with a small handler for `UmbracoApplicationStartedNotification` that creates them with `IContentService` when they don't exist.

## 7. Build the API or server side

The core feature is a **surface controller** that handles the booking form on each Room page:

```csharp
[UmbracoMemberAuthorize]   // signed-in staff only
public class BookingSurfaceController(
    IUmbracoContextAccessor umbracoContextAccessor,
    IUmbracoDatabaseFactory databaseFactory,
    ServiceContext services,
    AppCaches appCaches,
    IProfilingLogger profilingLogger,
    IPublishedUrlProvider publishedUrlProvider,
    BookingsDbContext db,
    IMemberManager memberManager)
    : SurfaceController(umbracoContextAccessor, databaseFactory, services, appCaches, profilingLogger, publishedUrlProvider)
{
    static readonly TimeZoneInfo Office = TimeZoneInfo.FindSystemTimeZoneById("Europe/London");

    [HttpPost, ValidateAntiForgeryToken]
    public async Task<IActionResult> Book(BookingForm form)
    {
        if (CurrentPage is not Room room) return NotFound();

        var startsUtc = TimeZoneInfo.ConvertTimeToUtc(form.StartsAt, Office);
        var endsUtc = TimeZoneInfo.ConvertTimeToUtc(form.EndsAt, Office);

        // Business rules, shown next to the fields
        if (startsUtc < DateTime.UtcNow)
            ModelState.AddModelError(nameof(form.StartsAt), "Bookings must start in the future.");
        if (endsUtc <= startsUtc)
            ModelState.AddModelError(nameof(form.EndsAt), "The end must be after the start.");
        else if (endsUtc - startsUtc > TimeSpan.FromHours(4))
            ModelState.AddModelError(nameof(form.EndsAt), "A booking can last at most 4 hours.");
        if (!ModelState.IsValid) return CurrentUmbracoPage();

        // No overlapping booking for this room
        var clash = await db.Bookings.AnyAsync(b => b.RoomKey == room.Key && b.StartsUtc < endsUtc && startsUtc < b.EndsUtc);
        if (clash)
        {
            ModelState.AddModelError("", "The room is already booked at that time.");
            return CurrentUmbracoPage();
        }

        var member = await memberManager.GetCurrentMemberAsync();
        db.Bookings.Add(new Booking { RoomKey = room.Key, MemberKey = member!.Key, Title = form.Title.Trim(), StartsUtc = startsUtc, EndsUtc = endsUtc });
        await db.SaveChangesAsync();

        TempData["Booked"] = $"{room.Name} is booked.";
        return RedirectToCurrentUmbracoPage();
    }
}
```

See [Surface Controllers & Forms](/notes/umbraco/surface-controllers-and-forms) for how the form and redirects work.

- **My bookings:** hijack the route for the `myBookings` document type with a `MyBookingsController : RenderController`, which loads the current member's bookings and passes a view model to the template.
- **JSON for small widgets:** an ordinary `[ApiController]` (calling `EnsureUmbracoContext()` first) can return room availability to a bit of JavaScript.
- **Two people booking the same slot at once:** wrap the clash check and insert in a transaction with a strict isolation level, so only one succeeds.

## 8. Validate every input

- **Visitors' input:** the `BookingForm` model's data annotations (`[Required]`, `[StringLength(100)]`), then the business rules in the surface controller, added to `ModelState` so they appear next to the right fields.
- **Editors' input:** make Room properties **mandatory** in the document type (name, capacity, photo alt text), limit capacity with the Numeric editor's minimum and maximum, and use a `ContentPublishingNotification` handler for anything the backoffice can't express.

## 9. Handle errors consistently

- Create a "Page not found" content page and point `Umbraco:CMS:Content:Error404Collection` at its key, so editors control the 404 page's wording.
- Set `Umbraco:CMS:Hosting:Debug` to `false` outside development, so visitors never see stack traces.
- Expected problems (a clash, a past date) are form errors, never exceptions.
- Editors' mistakes (a missing photo) are caught by mandatory properties before publishing, not by template errors on the live site. Templates still guard against empty values (`@if (Model.Photo is not null)`).

## 10. Add authentication and authorisation

- **Staff (members):** create a "Staff" member group. Use **Public access** on the Room List and My Bookings pages so only that group can see them, with a login page for everyone else. Protect controllers with `[UmbracoMemberAuthorize]`.
- **Sign-in:** a login surface controller using `IMemberSignInManager.PasswordSignInAsync(..., lockoutOnFailure: true)`. For a company with Microsoft 365, add external sign-in with Entra ID so staff use their work accounts.
- See [Members & Protected Content](/notes/umbraco/members-and-protected-content) for the login controller and form.
- **Ownership:** cancelling a booking checks `booking.MemberKey` against the current member's key.
- **The office manager (user):** in an Editors group with the Content and Media sections only, and two-factor authentication.

## 11. Build the front end

The front end is **Razor templates** using the generated models:

```cshtml
@inherits UmbracoViewPage<Room>
@{
    Layout = "master.cshtml";
}
<h1>@Model.Name</h1>
<p>Seats @Model.Capacity people@(Model.HasScreen ? ", with a screen" : "").</p>
<p>@Model.Description</p>
```

- A `master.cshtml` layout with a navigation partial rendered by `CachedPartialAsync`.
- The booking form is a partial view with `Html.BeginUmbracoForm<BookingSurfaceController>("Book")`, shown below each room's details.
- Room photos use `GetCropUrl(width: 800, height: 450)`, with the office manager setting each photo's focal point.
- The Home page's news area is a **Block List**, so the office manager can arrange announcements.

## 12. Logging, monitoring and health checks

- Umbraco logs with **Serilog** to `umbraco/Logs`, and the backoffice's **Log Viewer** (Settings) lets you search them. Log bookings with message templates, such as `"Booking {BookingId} for room {RoomKey} by {MemberKey}"`.
- The backoffice has a **Health Check** dashboard (Settings) for configuration problems.
- Add an endpoint for the host's uptime monitor, inside `WithEndpoints` in `Program.cs`:

```csharp
u.EndpointRouteBuilder.MapHealthChecks("/health");
```

## 13. Fill in the tests

- **Unit tests:** move the booking rules (future, maximum length, overlap) into a small class with no Umbraco dependencies, and test them with xUnit.
- **Integration tests:** test the clash query and the member-deleted handler against a real SQL Server (Testcontainers).
- **End-to-end tests** (Playwright): sign in as a member, book a room, see it under My bookings, try the same slot again and get the clash message. Add one backoffice test: the office manager publishes a new room and it appears on the site.

## 14. Harden security

- **Patch Umbraco** promptly (watch Umbraco's security advisories) and plan the next LTS upgrade.
- **Backoffice:** least-privilege user groups, start nodes, strong passwords and two-factor authentication.
- **Forms:** anti-forgery tokens (added by `BeginUmbracoForm`), validation, and member lockout after failed sign-ins.
- **Uploads:** restrict media file types with `AllowedUploadedFileExtensions`, and sign image URLs with `Imaging:HMACSecretKey`.
- **APIs:** leave the Delivery API turned off unless something uses it.

## 15. Performance and scale

- Render from published content (cached in memory); never use `IContentService` in templates.
- Get rooms with `Children<Room>()` from the Room List, not `Descendants()` from the root.
- Cache the navigation partial with `CachedPartialAsync`.
- The `(RoomKey, StartsUtc)` index covers the clash check and "today's bookings for this room".
- Serve photos with crops at the right size, behind a CDN in production.

## 16. Background work, files and email

- **Email:** configure SMTP under `Umbraco:CMS:Global:Smtp` and send booking confirmations through Umbraco's `IEmailSender`. In development, point SMTP at Mailpit.
- **Files:** room photos live in the media library; in production, store media in Azure Blob Storage (`Umbraco.StorageProviders.AzureBlob`).
- **Scheduled work:** Umbraco's `IRecurringBackgroundJob` runs on one server, even when several are load balanced:

```csharp
// Runs once a day and deletes bookings that ended more than 12 months ago
public class DeleteOldBookingsJob(IServiceScopeFactory scopeFactory, ILogger<DeleteOldBookingsJob> logger) : IRecurringBackgroundJob
{
    public TimeSpan Period => TimeSpan.FromDays(1);
    public TimeSpan Delay => TimeSpan.FromMinutes(5);

    // Only one server runs it, even when several are load balanced
    public ServerRole[] ServerRoles => [ServerRole.Single, ServerRole.SchedulingPublisher];

    public event EventHandler PeriodChanged { add { } remove { } }

    public async Task RunJobAsync()
    {
        using var scope = scopeFactory.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<BookingsDbContext>();
        var cutoff = DateTime.UtcNow.AddMonths(-12);
        var deleted = await db.Bookings.Where(b => b.EndsUtc < cutoff).ExecuteDeleteAsync();
        logger.LogInformation("Deleted {Count} bookings older than 12 months", deleted);
    }
}
```

Register it in the composer with `builder.Services.AddRecurringBackgroundJob<DeleteOldBookingsJob>();`.

## 17. Privacy and data protection

- **Personal data:** members' names and emails, and booking titles. Ask people not to put client names in titles.
- **Retention:** the job in stage 16 deletes old bookings automatically.
- **Deletion:** when a member is deleted (for example when someone leaves), delete their bookings too:

```csharp
// When a member is deleted, delete their bookings too
public class DeleteMemberBookingsHandler(BookingsDbContext db) : INotificationAsyncHandler<MemberDeletedNotification>
{
    public async Task HandleAsync(MemberDeletedNotification notification, CancellationToken cancellationToken)
    {
        var memberKeys = notification.DeletedEntities.Select(m => m.Key).ToList();
        await db.Bookings.Where(b => memberKeys.Contains(b.MemberKey)).ExecuteDeleteAsync(cancellationToken);
    }
}
```

- **Notice:** a privacy page explains what's stored and for how long. The only cookies are the sign-in and anti-forgery cookies, which are strictly necessary.

## 18. Containerise and deploy

- **Hosting:** Azure App Service (or a container) with Azure SQL and Blob Storage for media.
- **Pipeline:** build in Release, run the tests, deploy to staging. When the site starts, uSync imports document type changes, Umbraco runs its own upgrades, and your EF Core migrations run.
- **Release:** check staging, then deploy the **same build** to production.
- `dotnet new umbraco --add-docker` adds a Dockerfile if you'd rather run containers.
- See [Deployment & Environments](/notes/umbraco/deployment-and-environments) for the settings and uSync workflow.

## 19. Backups and disaster recovery

The content **and** the bookings are in the same SQL database, so Azure SQL's point-in-time restore covers both. Turn on soft delete and versioning for the media container. The uSync files in Git are a second copy of the content model. Test a full restore (database, media and app) on staging, and time it.

## 20. Release safely and operate

- Umbraco upgrades its database schema when a new version starts, so **you can't roll back the code alone** after an upgrade: back up the database first, and roll back by restoring it.
- Apply minor and patch releases regularly; plan major upgrades (to the next LTS) as a project, tested on staging with a copy of production data.
- Deployment slots give you a quick swap back for releases that don't upgrade Umbraco.
- Tell the office manager about changes to the backoffice before they go live.

## 21. Document and maintain

- **README:** how to run the site locally (including HTTPS and the database), how to run the tests, how deployment works and how uSync is used.
- **An editor guide** for the office manager: how to add a room, set the photo's focal point and publish news.
- **ADRs:** why Umbraco, why bookings are a custom table, which Models Builder modes are used where.
- **Upgrades:** keep a short log of Umbraco and package upgrades, and check packages (like uSync) support a new Umbraco version before upgrading.
