# Design, Keys, Indexes & Performance

> **Remember:** A **clustered index** *is* the table, sorted by its key (one per table). A **nonclustered index** is a separate sorted structure pointing back to the rows (many per table).

## Keys and constraints

```sql
CREATE TABLE dbo.Customers (
    CustomerId INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Customers PRIMARY KEY,
    Email      NVARCHAR(256) NOT NULL CONSTRAINT UQ_Customers_Email UNIQUE,
    Name       NVARCHAR(100) NOT NULL,
    CreatedAt  DATETIME2 NOT NULL CONSTRAINT DF_Customers_CreatedAt DEFAULT SYSUTCDATETIME(),
    Age        INT NULL CONSTRAINT CK_Customers_Age CHECK (Age >= 0)
);

CREATE TABLE dbo.Orders (
    OrderId    INT IDENTITY PRIMARY KEY,
    CustomerId INT NOT NULL
        CONSTRAINT FK_Orders_Customers REFERENCES dbo.Customers(CustomerId)
        ON DELETE CASCADE
);
```

| Constraint | Ensures |
|---|---|
| `PRIMARY KEY` | Unique + not null; identifies each row (one per table) |
| `FOREIGN KEY` | Value exists in the referenced table (referential integrity) |
| `UNIQUE` | No duplicates (allows one NULL in SQL Server) |
| `CHECK` | A condition is true |
| `DEFAULT` | Value used when none supplied |
| `NOT NULL` | A value is required |

**Natural key** (real-world, e.g. email) vs **surrogate key** (generated, e.g. `IDENTITY`). Surrogates are stable and narrow — good for clustering.

## Normalisation

| Form | Rule (simplified) |
|---|---|
| **1NF** | Atomic values — no lists in a column, no repeating groups |
| **2NF** | 1NF + every non-key column depends on the **whole** key (no partial dependency on part of a composite key) |
| **3NF** | 2NF + no non-key column depends on **another non-key column** (no transitive dependency) |

"The key, the whole key, and nothing but the key."

**Denormalisation** deliberately duplicates data for read performance (reporting tables, cached totals) — at the cost of keeping copies in sync.

## Relationships

- **One-to-many** — foreign key on the "many" side (`Orders.CustomerId`).
- **Many-to-many** — a **junction table** (`StudentCourses(StudentId, CourseId)`).
- **One-to-one** — shared primary key or unique foreign key.

## Indexes

```sql
CREATE CLUSTERED INDEX IX_Orders_OrderDate ON dbo.Orders(OrderDate);  -- usually the PK instead
CREATE NONCLUSTERED INDEX IX_Orders_CustomerId
    ON dbo.Orders(CustomerId, OrderDate DESC)
    INCLUDE (Total);                                   -- covering columns
CREATE UNIQUE INDEX UX_Users_Email ON dbo.Users(Email);
CREATE INDEX IX_Orders_Open ON dbo.Orders(CreatedAt) WHERE Status = 'Open';  -- filtered index
```

| | Clustered | Nonclustered |
|---|---|---|
| Per table | **One** | Many (up to 999) |
| Stores | The actual rows, in key order | Key + pointer (clustered key or RID) |
| Default | Created by the PRIMARY KEY | Created by UNIQUE constraints |

- A **covering index** contains every column a query needs → no **key lookup** back to the table.
- **Composite index order matters**: an index on `(LastName, FirstName)` helps `WHERE LastName = …` but not `WHERE FirstName = …` alone (leftmost prefix rule).
- Indexes speed up reads but **slow down writes** and use space.
- A table without a clustered index is a **heap**.

### Seeks vs scans

- **Index seek** — jump straight to matching rows (good).
- **Index/table scan** — read everything (bad on large tables, fine on tiny ones).

### SARGable queries

A predicate is **SARGable** (Search ARGument-able) if it can use an index seek.

```sql
-- ❌ Not SARGable — function on the column
WHERE YEAR(OrderDate) = 2024
WHERE LEFT(Name, 3) = 'Pro'
WHERE Price * 1.2 > 100

-- ✅ SARGable
WHERE OrderDate >= '2024-01-01' AND OrderDate < '2025-01-01'
WHERE Name LIKE 'Pro%'          -- leading wildcard '%Pro' is NOT sargable
WHERE Price > 100 / 1.2
```

Implicit conversions (e.g. comparing `VARCHAR` column to `N'...'`) can also prevent seeks.

## Reading execution plans

Turn on **Include Actual Execution Plan** (Ctrl+M in SSMS). Look for:

- Scans on big tables, **key lookups**, expensive **sorts**.
- Big differences between **estimated** and **actual** row counts (stale statistics).
- Warnings (yellow triangles): implicit conversions, spills to tempdb, missing indexes.

`SET STATISTICS IO, TIME ON;` shows logical reads and CPU time.

## Statistics & parameter sniffing

The optimiser uses **statistics** (data distribution histograms) to estimate rows. Keep them updated (`UPDATE STATISTICS`).

**Parameter sniffing**: a cached plan built for one parameter value can be terrible for another (e.g. a customer with 5 orders vs one with 5 million). Fixes: `OPTION (RECOMPILE)`, `OPTIMIZE FOR`, better indexes, or Query Store plan forcing.

## Quick recap

- PK, FK, UNIQUE, CHECK, DEFAULT keep data valid.
- Normalise to 3NF; denormalise deliberately.
- One clustered index (the table itself); many nonclustered; INCLUDE for covering.
- Write SARGable predicates — no functions on indexed columns.
- Read execution plans; watch for scans, key lookups, bad estimates.
