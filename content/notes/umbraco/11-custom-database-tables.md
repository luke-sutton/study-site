# Custom Database Tables

> **Remember:** Content is for things **editors** manage and visitors read (pages, rooms, articles). Data that **users or code** create in large numbers (bookings, orders, form entries) belongs in **your own tables**, not in the content tree. Umbraco supports EF Core: register a `DbContext` with **`AddUmbracoDbContext`**, create migrations with `dotnet ef`, and apply them at start-up.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Decide content or table | Editors manage it → content; users or code create lots of it → your own table |
| Add an EF Core `DbContext` | A normal `DbContext`, registered with `AddUmbracoDbContext` + `UseUmbracoDatabaseProvider` |
| Name the tables | Prefix them: `ToTable("roomBookBooking")` |
| Link a row to a page | Store the content item's **Key** (`Guid`) |
| Create a migration | `dotnet ef migrations add InitialCreate --context BookingsDbContext --output-dir Data/Migrations` |
| Apply migrations on every environment | An `UmbracoApplicationStartedNotification` handler calling `MigrateAsync()` |
| Query or save rows | Inject the `DbContext` into a controller or service |

## Add an EF Core `DbContext`

```csharp
using Microsoft.EntityFrameworkCore;

namespace Northwind.Web.Data;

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

The tables live in Umbraco's own database. A prefix (`roomBook…`) keeps them apart from Umbraco's `umbraco…` and `cms…` tables.

## Register it with Umbraco

In a composer, `AddUmbracoDbContext` registers the context, and `UseUmbracoDatabaseProvider` points it at Umbraco's connection string and database provider (SQL Server or SQLite):

```csharp
builder.Services.AddUmbracoDbContext<BookingsDbContext>((serviceProvider, options) =>
    options.UseUmbracoDatabaseProvider(serviceProvider));
builder.AddNotificationAsyncHandler<UmbracoApplicationStartedNotification, RunBookingsMigrations>();
```

## Create and apply migrations

Add the EF Core design package, then create migrations as in any EF Core project:

```bash
dotnet add package Microsoft.EntityFrameworkCore.Design
dotnet ef migrations add InitialCreate --context BookingsDbContext --output-dir Data/Migrations
```

Apply pending migrations once Umbraco has started, so every environment updates itself when it's deployed:

```csharp
using Microsoft.EntityFrameworkCore;
using Umbraco.Cms.Core.Events;
using Umbraco.Cms.Core.Notifications;

namespace Northwind.Web.Data;

// Applies any pending EF Core migrations once Umbraco has started
public class RunBookingsMigrations(BookingsDbContext db) : INotificationAsyncHandler<UmbracoApplicationStartedNotification>
{
    public async Task HandleAsync(UmbracoApplicationStartedNotification notification, CancellationToken cancellationToken)
    {
        if ((await db.Database.GetPendingMigrationsAsync(cancellationToken)).Any())
            await db.Database.MigrateAsync(cancellationToken);
    }
}
```

> **Gotcha:** EF Core migrations are specific to a database provider. If you develop on SQLite but production runs SQL Server, migrations generated against SQLite can fail on SQL Server. Develop against the **same provider** as production (SQL Server in Docker works well), or keep a separate set of migrations per provider.

## Read and save rows

Inject the `DbContext` wherever you need it, in surface controllers, API controllers or services, exactly as in any ASP.NET Core app (see [Database with EF Core](/notes/dotnet-api/database-with-ef-core)):

```csharp
var clash = await db.Bookings.AnyAsync(b =>
    b.RoomKey == form.RoomKey && b.StartsUtc < endsUtc && startsUtc < b.EndsUtc);
```

## How it works

### Content or data?

| Question | Content (document types) | Your own tables |
|---|---|---|
| Who creates it? | Editors in the backoffice | Visitors, members or code |
| How many? | Tens to thousands | Thousands to millions |
| Needs publishing, versions, preview? | Yes | No |
| Example | A meeting room's name, photo and capacity | Each booking of that room |

> **Warning:** storing bookings, orders or form submissions as content nodes is a classic mistake. Every save creates versions, fills the content cache and slows the backoffice. It works for the first hundred, then the site gets slower every week.

A good design links the two by **key**: the `Room` content item holds what editors manage, and each booking row stores the room's `Key` (a `Guid`).

### Other options

- **NPoco migrations:** Umbraco's own data layer. Older tutorials create tables with a migration plan and `Create.Table<T>()`. It still works, but EF Core is more familiar to most .NET developers.
- **A separate database:** for large or sensitive data (payments, health records), a separate database with its own connection string and access rules is often better than sharing Umbraco's.

## Quick recap

- Editors' content goes in document types; high-volume user or system data goes in **your own tables**.
- Link the two by storing content **keys** (`Guid`) in your rows.
- Register EF Core with `AddUmbracoDbContext` + `UseUmbracoDatabaseProvider`; prefix your table names.
- Create migrations with `dotnet ef` and apply them in an `UmbracoApplicationStartedNotification` handler.
- Migrations are provider-specific: develop on the same database type as production.
