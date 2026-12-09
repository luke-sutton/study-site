# Querying Basics (T-SQL)

> **Remember:** SQL is written `SELECT … FROM … WHERE … GROUP BY … HAVING … ORDER BY`, but it **runs** in the order `FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY`.

## Logical processing order

| Step | Clause | What it does |
|---|---|---|
| 1 | `FROM` / `JOIN` | Pick and combine tables |
| 2 | `WHERE` | Filter **rows** |
| 3 | `GROUP BY` | Group rows |
| 4 | `HAVING` | Filter **groups** |
| 5 | `SELECT` | Choose columns, compute expressions |
| 6 | `DISTINCT` | Remove duplicates |
| 7 | `ORDER BY` | Sort |
| 8 | `TOP` / `OFFSET-FETCH` | Limit rows |

> **Gotcha:** That's why you **can't** use a `SELECT` alias in `WHERE` (it doesn't exist yet), but you **can** use it in `ORDER BY`.

## Selecting rows with `SELECT`

```sql
SELECT TOP (10)
    p.ProductId,
    p.Name,
    p.Price * 1.2 AS PriceWithVat
FROM dbo.Products AS p
WHERE p.Price > 10
  AND p.CategoryId IN (1, 2, 3)
  AND p.Name LIKE 'Pro%'          -- % = any chars, _ = one char
  AND p.DiscontinuedAt IS NULL    -- never "= NULL"
ORDER BY p.Price DESC, p.Name;
```

### Handling `NULL`

`NULL` means **unknown**. Any comparison with NULL (`=`, `<>`) is unknown, not true — so `WHERE x = NULL` returns nothing. Use `IS NULL` / `IS NOT NULL`.

```sql
SELECT ISNULL(MiddleName, '')        -- T-SQL, 2 args
SELECT COALESCE(Mobile, Phone, 'n/a') -- ANSI, first non-null of many
```

## Paging

```sql
SELECT Name, Price
FROM dbo.Products
ORDER BY ProductId
OFFSET 40 ROWS FETCH NEXT 20 ROWS ONLY;   -- page 3 of 20 (requires ORDER BY)
```

## Aggregates & GROUP BY

```sql
SELECT CategoryId,
       COUNT(*)        AS ProductCount,   -- counts rows
       COUNT(Discount) AS WithDiscount,   -- counts non-NULL values
       AVG(Price)      AS AvgPrice,
       MIN(Price), MAX(Price), SUM(Stock)
FROM dbo.Products
WHERE IsActive = 1               -- filter rows BEFORE grouping
GROUP BY CategoryId
HAVING COUNT(*) > 5              -- filter groups AFTER grouping
ORDER BY ProductCount DESC;
```

Every non-aggregated column in `SELECT` must be in `GROUP BY`.

## Conditional values with `CASE`

```sql
SELECT Name,
       CASE
           WHEN Price < 10 THEN 'Budget'
           WHEN Price < 100 THEN 'Standard'
           ELSE 'Premium'
       END AS Tier
FROM dbo.Products;
```

`IIF(cond, a, b)` is a T-SQL shorthand for a simple CASE.

## Modifying data

```sql
INSERT INTO dbo.Products (Name, Price, CategoryId)
VALUES ('Pen', 1.50, 2), ('Pad', 3.00, 2);

UPDATE dbo.Products
SET Price = Price * 1.1
WHERE CategoryId = 2;            -- forget WHERE and you update every row!

DELETE FROM dbo.Products WHERE ProductId = 42;

TRUNCATE TABLE dbo.Logs;         -- remove all rows fast, resets IDENTITY
```

Get inserted values back with `OUTPUT`:

```sql
INSERT INTO dbo.Orders (CustomerId) OUTPUT inserted.OrderId VALUES (7);
SELECT SCOPE_IDENTITY();   -- last identity in this scope (prefer OUTPUT)
```

| | `DELETE` | `TRUNCATE` | `DROP` |
|---|---|---|---|
| Removes | Selected rows | All rows | The whole table |
| `WHERE`? | Yes | No | — |
| Triggers fire? | Yes | No | — |
| Resets IDENTITY | No | Yes | — |
| Logging | Each row | Page deallocations (faster) | — |

## MERGE (upsert)

```sql
MERGE dbo.Products AS target
USING @Incoming AS src ON target.Sku = src.Sku
WHEN MATCHED THEN UPDATE SET Price = src.Price
WHEN NOT MATCHED THEN INSERT (Sku, Price) VALUES (src.Sku, src.Price);
```

## Common data types

| Type | Use |
|---|---|
| `INT`, `BIGINT`, `SMALLINT`, `TINYINT` | Whole numbers |
| `DECIMAL(p, s)` / `NUMERIC` | Exact numbers — money |
| `FLOAT`, `REAL` | Approximate numbers |
| `BIT` | 0/1 booleans |
| `VARCHAR(n)` / `NVARCHAR(n)` | Text; **N** = Unicode (2 bytes/char) |
| `VARCHAR(MAX)` | Up to 2 GB |
| `DATE`, `TIME`, `DATETIME2`, `DATETIMEOFFSET` | Dates (prefer `DATETIME2` over legacy `DATETIME`) |
| `UNIQUEIDENTIFIER` | GUIDs |

> **Tip:** Use `NVARCHAR` for user-entered text (names, addresses) so all languages work. String literals for it use `N'text'`.

## Quick recap

- Runs: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY.
- `IS NULL`, never `= NULL`. `COALESCE` for fallbacks.
- `WHERE` filters rows, `HAVING` filters groups.
- `OFFSET … FETCH` for paging; `OUTPUT` to get inserted IDs.
