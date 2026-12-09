# Entity Framework Core

> **Remember:** EF Core is an **ORM**: you work with C# classes and LINQ; EF translates to SQL and tracks changes so `SaveChanges()` writes them back.

## DbContext and entities

```csharp
public class Product
{
    public int Id { get; set; }                        // convention: primary key
    public string Name { get; set; } = "";
    public decimal Price { get; set; }
    public int CategoryId { get; set; }                // foreign key
    public Category Category { get; set; } = null!;    // navigation property
}

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Category> Categories => Set<Category>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        b.Entity<Product>().Property(p => p.Price).HasPrecision(18, 2);
        b.Entity<Product>().HasIndex(p => p.Name);
    }
}
```

A `DbContext` is a **unit of work** and is **not thread-safe** — register it as **scoped** (one per request).

## Configuration approaches

1. **Conventions** — `Id` is the key, `XxxId` + navigation = foreign key.
2. **Data annotations** — `[Key]`, `[Required]`, `[MaxLength(100)]`, `[Table("tbl")]`.
3. **Fluent API** — in `OnModelCreating` (most powerful; overrides the others).

## Migrations

```bash
dotnet ef migrations add AddProducts     # generate migration from model changes
dotnet ef database update                # apply to the database
dotnet ef migrations script              # generate SQL for production
```

Migrations are C# classes with `Up()` and `Down()` methods, versioned with your code.

## CRUD

```csharp
// Create
db.Products.Add(new Product { Name = "Pen", Price = 1.5m });
await db.SaveChangesAsync();

// Read
var cheap = await db.Products
    .Where(p => p.Price < 10)
    .OrderBy(p => p.Name)
    .ToListAsync();
var one = await db.Products.FindAsync(id);   // checks tracked entities first

// Update
one!.Price = 2m;
await db.SaveChangesAsync();                 // change tracker detects the change

// Delete
db.Products.Remove(one);
await db.SaveChangesAsync();

// Bulk (EF Core 7+), no loading into memory
await db.Products.Where(p => p.Discontinued).ExecuteDeleteAsync();
await db.Products.Where(p => p.CategoryId == 3)
    .ExecuteUpdateAsync(s => s.SetProperty(p => p.Price, p => p.Price * 1.1m));
```

## Change tracking

Entities have a state: `Added`, `Unchanged`, `Modified`, `Deleted`, `Detached`. `SaveChanges` turns them into `INSERT`/`UPDATE`/`DELETE` inside a **transaction**.

For read-only queries, skip tracking for speed:

```csharp
var list = await db.Products.AsNoTracking().ToListAsync();
```

## Loading related data

| Strategy | How | Notes |
|---|---|---|
| **Eager** | `.Include(p => p.Category)` | One query (JOIN). Most common |
| **Explicit** | `db.Entry(p).Reference(x => x.Category).LoadAsync()` | Load later on demand |
| **Lazy** | Proxies load when you access the property | Convenient but easy to cause N+1 |
| **Projection** | `.Select(p => new { p.Name, Cat = p.Category.Name })` | Only fetch what you need — often best |

`ThenInclude` goes deeper: `.Include(o => o.Items).ThenInclude(i => i.Product)`.

### The N+1 problem

```csharp
var orders = await db.Orders.ToListAsync();          // 1 query
foreach (var o in orders)
    Console.WriteLine(o.Customer.Name);              // +1 query per order with lazy loading!
```

Fix with `Include` or a projection. `AsSplitQuery()` avoids huge "cartesian explosion" JOINs when including multiple collections.

## Raw SQL

(For stored procedures see [Calling Stored Procedures](/notes/dotnet/calling-stored-procedures).)


```csharp
var results = await db.Products
    .FromSql($"SELECT * FROM Products WHERE Name LIKE {pattern}")   // parameterised — safe
    .ToListAsync();
```

> **Warning:** `FromSql`/`FromSqlInterpolated` parameterise interpolated values. `FromSqlRaw` with string concatenation is open to **SQL injection**.

## Concurrency

Optimistic concurrency with a row version:

```csharp
[Timestamp] public byte[] RowVersion { get; set; } = [];
```

If someone else changed the row, `SaveChanges` throws `DbUpdateConcurrencyException`.

## Quick recap

- `DbContext` = scoped unit of work; `DbSet<T>` = table.
- Migrations: `migrations add` → `database update`.
- `AsNoTracking` for reads; `Include` or projections to avoid N+1.
- `ExecuteUpdate`/`ExecuteDelete` for bulk changes.
