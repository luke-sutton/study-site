---
id: mvc
label: MVC app
type: fullstack
summary: A server-rendered ASP.NET Core MVC app with Razor views, Identity sign-in and PostgreSQL, in one project.
---

# RoomBook as an MVC app

**RoomBook** lets staff at a small office (about 40 people, 6 meeting rooms) book a meeting room for a time slot. Admins add and retire rooms. Two bookings can't overlap in the same room.

In this version, the server builds every page. **ASP.NET Core MVC** controllers handle requests, **Razor views** produce the HTML, and forms post back to the server. There's one project and one deployable, and hardly any JavaScript. That suits a forms-based internal tool and a small team.

- **Stack:** ASP.NET Core 10 MVC, Razor views and tag helpers, EF Core, PostgreSQL, ASP.NET Core Identity (with its ready-made sign-in pages)
- **Roles:** Staff (book and cancel their own bookings) and Admin (manage rooms)

```text
roombook/
  src/RoomBook.Web/
    Controllers/     BookingsController, MyBookingsController, RoomsController
    Models/          BookingForm and other view models
    Services/        BookingService
    Data/            AppDbContext.cs, Migrations/
    Views/           Bookings/, MyBookings/, Rooms/, Shared/_Layout.cshtml
    wwwroot/         css/, js/
    Program.cs
  tests/RoomBook.Web.Tests/
  README.md
```

## 1. Plan the app

- **User stories:** "As staff, I can see which rooms are free today." "I can book a free room for up to 4 hours." "I can see and cancel my bookings." "As an admin, I can add, rename and retire rooms."
- **Screens:** sketch the four pages (Today, Book, My bookings, Rooms) on paper. In an MVC app, each one is a controller action and a view.
- **An acceptance criterion:** *Given Oak is booked 09:00–10:00, when I submit a booking for Oak 09:30–10:30, the form is shown again with my values kept and the message "The room is already booked at that time".*
- **Decision (ADR-001):** server-rendered MVC, because the app is mostly forms, the team is small and there's no mobile app that would need an API.

## 2. Set up the repository and conventions

Everything in the checklist applies. Add an `.editorconfig`, run `dotnet format` before committing, make sure `.gitignore` covers `bin/`, `obj/` and local settings files, and protect `main` with pull requests and passing checks.

## 3. Create the app (front end and/or back end)

```bash
dotnet new sln -n RoomBook
dotnet new mvc -n RoomBook.Web -o src/RoomBook.Web --auth Individual
dotnet new xunit -n RoomBook.Web.Tests -o tests/RoomBook.Web.Tests
dotnet sln add src/RoomBook.Web tests/RoomBook.Web.Tests
docker run --name roombook-db -e POSTGRES_PASSWORD=dev -p 5432:5432 -d postgres:18
```

`--auth Individual` adds Identity with sign-up and sign-in pages. The template uses SQLite, so switch it to PostgreSQL (the `Npgsql.EntityFrameworkCore.PostgreSQL` package and `UseNpgsql`). Keep the business rules in `Services/`, not in the controllers.

**Walking skeleton:** the Today page lists the rooms from PostgreSQL. Run it with `dotnet watch --project src/RoomBook.Web`.

## 4. Automate builds and tests from day one

CI runs `dotnet build`, `dotnet format --verify-no-changes` and `dotnet test` on every pull request, then publishes the app as the artefact. Razor views are compiled during the build, so a typo in a view fails CI instead of failing in front of a user.

## 5. Configuration, environments and secrets

The booking rules live in `appsettings.json` under `"Booking"` and are bound to a typed, validated class:

```csharp
builder.Services.AddOptions<BookingOptions>()
    .BindConfiguration("Booking")
    .ValidateDataAnnotations()
    .ValidateOnStart();                       // a bad setting stops the app starting
```

The connection string goes in User Secrets locally (`dotnet user-secrets set "ConnectionStrings:RoomBook" "..."`) and in the host's secret settings in production. Development, staging and production each have their own database.

## 6. Design the database

The template's migration creates the Identity tables. Add migrations for RoomBook's own tables, which end up roughly like this:

```sql
CREATE TABLE rooms (
  id         int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       text    NOT NULL UNIQUE,
  capacity   int     NOT NULL CHECK (capacity > 0),
  is_active  boolean NOT NULL DEFAULT true
);

CREATE TABLE bookings (
  id          int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  room_id     int         NOT NULL REFERENCES rooms (id),
  user_id     text        NOT NULL,              -- the signed-in user who booked
  title       text        NOT NULL CHECK (length(title) BETWEEN 1 AND 100),
  starts_at   timestamptz NOT NULL,
  ends_at     timestamptz NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at)
);

CREATE INDEX ix_bookings_room_starts ON bookings (room_id, starts_at);
CREATE INDEX ix_bookings_user ON bookings (user_id);
```

Add the exclusion constraint against overlapping bookings in a migration too:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE bookings ADD CONSTRAINT no_double_booking
  EXCLUDE USING gist (room_id WITH =, tstzrange(starts_at, ends_at) WITH &&);
```

Seed sample rooms and an admin user in development only. The app connects with a database user that can read and write rows but can't change tables.

## 7. Build the API or server side

In MVC, the "server side" is the **controllers**. Each form has a GET action that shows it and a POST action that handles it. After a successful POST, **redirect** (Post/Redirect/Get), so refreshing the page doesn't book the room twice:

```csharp
[HttpPost, ValidateAntiForgeryToken]
public async Task<IActionResult> Create(BookingForm form)
{
    if (ModelState.IsValid)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var result = await bookings.CreateAsync(form.ToRequest(Office), userId);
        if (result.Outcome == BookingOutcome.Created)
        {
            TempData["Message"] = "Room booked.";
            return RedirectToAction(nameof(Index));          // Post/Redirect/Get
        }
        ModelState.AddModelError("", result.Problem ?? "That room isn't available.");
    }
    form.Rooms = await ActiveRooms();                        // refill the drop-down
    return View(form);
}
```

The `BookingService` holds the business rules (in the future, at most 4 hours, no clash) and is the same class you'd use behind an API. Paginate My bookings on the server. The OpenAPI and API versioning items don't apply, because this app produces pages, not JSON. If two people submit the same slot at once, the exclusion constraint rejects the second booking. Catch that error and show it as a form error.

## 8. Validate every input

The form posts to a **view model** with only the fields a user may set. Data annotations drive both the server checks and the browser checks:

```csharp
public class BookingForm
{
    [Display(Name = "Room"), Range(1, int.MaxValue, ErrorMessage = "Choose a room.")]
    public int RoomId { get; set; }

    [Required, StringLength(100)]
    public string Title { get; set; } = "";

    [Display(Name = "Starts"), DataType(DataType.DateTime)]
    public DateTime StartsAt { get; set; }

    [Display(Name = "Ends"), DataType(DataType.DateTime)]
    public DateTime EndsAt { get; set; }

    [ValidateNever] public List<Room> Rooms { get; set; } = [];

    // The form sends local times; this office runs on UK time
    public CreateBookingRequest ToRequest(TimeZoneInfo zone) =>
        new(RoomId, Title, ToOffset(StartsAt, zone), ToOffset(EndsAt, zone));

    static DateTimeOffset ToOffset(DateTime local, TimeZoneInfo zone) => new(local, zone.GetUtcOffset(local));
}
```

`ModelState.IsValid` checks the annotations on the server. The template's `_ValidationScriptsPartial` repeats the simple ones in the browser for quick feedback. The service's business-rule problems are added to `ModelState`, so they appear on the form like any other error.

## 9. Handle errors consistently

The template already sends unhandled exceptions to a friendly error page showing a **request ID** (`app.UseExceptionHandler("/Home/Error")`) and hides details outside development. Add `app.UseStatusCodePagesWithReExecute("/Home/StatusCode/{0}")` for friendly 404 and 403 pages. Expected problems, such as a clash, are **form errors**, never exceptions.

## 10. Add authentication and authorisation

Identity's cookie sign-in comes with the template, including pages for sign-up, password reset, two-factor authentication and account lockout. Make sign-in the default for **every** page, and validate the anti-forgery token on every POST, in one place:

```csharp
builder.Services.AddControllersWithViews(options =>
{
    options.Filters.Add(new AuthorizeFilter());                        // every page needs sign-in…
    options.Filters.Add(new AutoValidateAntiforgeryTokenAttribute());  // …and every POST a valid token
});
```

Mark the few public pages (such as the privacy notice) with `[AllowAnonymous]`, and protect admin pages with `[Authorize(Roles = "Admin")]`. Cancelling checks **ownership**:

```csharp
[HttpPost]
public async Task<IActionResult> Cancel(int id)
{
    var booking = await db.Bookings.FindAsync(id);
    var isOwner = booking?.UserId == User.FindFirstValue(ClaimTypes.NameIdentifier);
    if (booking is null || (!isOwner && !User.IsInRole("Admin"))) return NotFound();

    db.Bookings.Remove(booking);
    await db.SaveChangesAsync();
    TempData["Message"] = "Booking cancelled.";
    return RedirectToAction("Index", "Bookings");
}
```

Require two-factor authentication for admins, and write a test proving one user can't cancel another's booking.

## 11. Build the front end

**Why this stage looks different:** in MVC, the front end is **Razor views** rendered on the server. Tag helpers (`asp-for`, `asp-validation-for`) connect the HTML to the view model, so labels, values and error messages stay in sync:

```cshtml
@model BookingForm

<h1>Book a room</h1>

<form asp-action="Create" method="post">
    <div asp-validation-summary="ModelOnly" class="error"></div>

    <label asp-for="RoomId"></label>
    <select asp-for="RoomId" asp-items="@(new SelectList(Model.Rooms, "Id", "Name"))">
        <option value="">Choose…</option>
    </select>
    <span asp-validation-for="RoomId"></span>

    <label asp-for="Title"></label>
    <input asp-for="Title" />
    <span asp-validation-for="Title"></span>

    <label asp-for="StartsAt"></label>
    <input asp-for="StartsAt" />

    <label asp-for="EndsAt"></label>
    <input asp-for="EndsAt" />

    <button type="submit">Book</button>
</form>
```

- `_Layout.cshtml` holds the header and navigation, and shows `TempData["Message"]` after a redirect. Partial views (such as `_BookingRow`) are reused across pages.
- The form tag helper adds the anti-forgery token, and `asp-for` on a `DateTime` renders a `datetime-local` input.
- **Dates:** times are stored in UTC and converted to the office's time zone for display.
- Use semantic HTML and responsive CSS. Most pages need no JavaScript at all.

## 12. Logging, monitoring and health checks

Use structured logging in the service, for example `logger.LogInformation("Booking {BookingId} created for room {RoomId} by {UserId}", ...)`. The error page's request ID matches the logs, so a user can quote it. Add `AddHealthChecks().AddDbContextCheck<AppDbContext>()` with `app.MapHealthChecks("/health")`, collect metrics with OpenTelemetry or your host's monitoring, and alert on errors and a failing `/health`. With so little JavaScript, front-end error tracking matters less here.

## 13. Fill in the tests

- **Unit tests:** the overlap rule (back-to-back, overlapping and nested cases) and the service's other rules.
- **Integration tests** (`WebApplicationFactory` + Testcontainers PostgreSQL): an anonymous visit to `/Bookings/Create` redirects to sign-in; a POST without an anti-forgery token gets 400; one user can't cancel another's booking.
- **End-to-end** (Playwright): sign in, book a room, see it on My bookings, cancel it.

## 14. Harden security

- **CSRF:** the global `AutoValidateAntiforgeryTokenAttribute` covers every POST.
- **XSS:** Razor HTML-encodes `@Model.Title` automatically. Never use `Html.Raw` on anything a user typed.
- **Headers:** the template turns on HTTPS redirection and HSTS; add a Content Security Policy.
- **Rate limiting:** limit the sign-in, sign-up and password-reset pages, and keep Identity's lockout on.
- **CORS:** none needed, because every request comes from your own pages.

## 15. Performance and scale

Read-only list queries use `AsNoTracking()` and select only the columns the view shows. The template's `asp-append-version` lets browsers cache CSS and JavaScript for a long time safely. The room list rarely changes, so cache it. To run two copies of the app, persist the Data Protection keys (which protect the sign-in cookie and anti-forgery tokens) in the database.

## 16. Background work, files and email

Identity needs an `IEmailSender` for account confirmation and password reset, and RoomBook reuses it for booking confirmations. Reminders 15 minutes before a meeting come from a `BackgroundService` that reads due reminders from the database, so restarts don't lose them. In development, send everything to Mailpit instead of real inboxes.

## 17. Privacy and data protection

Identity's template already includes **Download personal data** and **Delete personal data** pages. Extend both to cover the user's bookings. Add a privacy notice page (`[AllowAnonymous]`), delete bookings older than 12 months with a background job, and keep to strictly necessary cookies (sign-in and anti-forgery), so no consent banner is needed.

## 18. Containerise and deploy

There's one app to deploy and no separate front end. Build an image with `dotnet publish -c Release -t:PublishContainer` (or a multi-stage Dockerfile), and deploy it with managed PostgreSQL. Run migrations as a pipeline step with a migration bundle, then promote the same image from staging to production.

## 19. Backups and disaster recovery

Use point-in-time restore on the database, plus a nightly off-site copy that the app's credentials can't delete. Restore into staging regularly and time it against your RTO. Store the Data Protection keys safely too, because losing them signs everyone out.

## 20. Release safely and operate

Deploy to staging, smoke-test, then promote to production. Keep migrations backwards compatible, so rolling back the app is always safe. Put new features behind a feature flag; `Microsoft.FeatureManagement.AspNetCore` even provides a `<feature name="LiveTimeline">` tag helper to show parts of a view only when the flag is on.

## 21. Document and maintain

The README covers starting the database, running the app (`dotnet watch`), running the tests and deploying. Keep ADRs in `docs/adr/`, update NuGet packages in small, regular steps, and remove feature flags once their feature is stable.
