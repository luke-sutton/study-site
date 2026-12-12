# Selecting & Filtering Rows

> **Remember:** `SELECT` columns `FROM` a table, filter rows with `WHERE`, sort with `ORDER BY`. Without `ORDER BY` the order of rows is **not guaranteed**. Test for missing values with `IS NULL`, never `= NULL`.

## Choosing columns with `SELECT`

```sql
SELECT Name, Price FROM dbo.Products;            -- chosen columns
SELECT * FROM dbo.Products;                      -- every column (fine for exploring)
SELECT Name, Price * 1.2 AS PriceWithVat         -- calculated column with an alias
FROM dbo.Products AS p;                          -- table alias
```

> **Tip:** In application code, list the columns you need rather than `SELECT *`. It sends less data and won't break when columns are added.

## Filtering rows with `WHERE`

```sql
SELECT Name, Price
FROM dbo.Products
WHERE Price > 10
  AND IsActive = 1;
```

| Operator | Meaning | Example |
|---|---|---|
| `=`, `<>` (or `!=`) | Equal, not equal | `Status = 'Paid'` |
| `<`, `<=`, `>`, `>=` | Comparisons | `Price >= 5` |
| `AND`, `OR`, `NOT` | Combine conditions | `A AND (B OR C)` |
| `IN (…)` | Matches any value in a list | `CategoryId IN (1, 2, 3)` |
| `BETWEEN a AND b` | Inclusive range | `Price BETWEEN 5 AND 10` |
| `LIKE` | Pattern match | `Name LIKE 'Pro%'` |
| `IS NULL`, `IS NOT NULL` | Missing / present | `DiscontinuedAt IS NULL` |

> **Gotcha:** `AND` binds tighter than `OR`. `WHERE A OR B AND C` means `A OR (B AND C)`. Add brackets to say what you mean.

### Patterns with `LIKE`

| Pattern | Matches |
|---|---|
| `'Pro%'` | Starts with "Pro" (`%` = any number of characters) |
| `'%pen'` | Ends with "pen" |
| `'%ink%'` | Contains "ink" |
| `'_at'` | Three characters ending "at" (`_` = exactly one) |
| `'[BC]at'` | "Bat" or "Cat" (T-SQL character set) |

With the default collation `LIKE` is case-insensitive.

### Dates in a `WHERE`

```sql
-- All of March 2025: >= start and < the day after the end
WHERE OrderDate >= '2025-03-01' AND OrderDate < '2025-04-01'
```

> **Tip:** Use `'YYYY-MM-DD'` (or `'YYYYMMDD'`) for date literals so they don't depend on language settings.

## Handling `NULL`

`NULL` means **unknown**, so `NULL = NULL` is **unknown**, not true. A `WHERE` keeps only rows where the condition is **true**.

```sql
SELECT * FROM dbo.Customers WHERE Phone = NULL;     -- ❌ always returns nothing
SELECT * FROM dbo.Customers WHERE Phone IS NULL;    -- ✅
SELECT * FROM dbo.Customers WHERE Phone <> '123';   -- also skips rows where Phone is NULL!
```

Replace `NULL` with a fallback value:

```sql
SELECT Name, ISNULL(Phone, N'none') AS Phone,          -- T-SQL, exactly 2 arguments
       COALESCE(Mobile, Phone, N'none') AS Contact     -- standard SQL, first non-NULL
FROM dbo.Customers;
```

## Removing duplicates with `DISTINCT`

```sql
SELECT DISTINCT City FROM dbo.Customers;            -- each city once
SELECT DISTINCT City, Country FROM dbo.Customers;   -- each city/country pair once
```

## Sorting with `ORDER BY`

```sql
SELECT Name, Price
FROM dbo.Products
ORDER BY Price DESC, Name ASC;    -- ASC is the default
```

- You can sort by an alias from the `SELECT`: `ORDER BY PriceWithVat`.
- `NULL` values sort **first** in ascending order in SQL Server.

## Limiting and paging rows

```sql
SELECT TOP (5) Name, Price FROM dbo.Products ORDER BY Price DESC;   -- 5 most expensive

SELECT Name, Price
FROM dbo.Products
ORDER BY ProductId
OFFSET 40 ROWS FETCH NEXT 20 ROWS ONLY;   -- page 3 with 20 rows per page (needs ORDER BY)
```

`TOP (5) WITH TIES` also returns rows that tie with the fifth one.

> **Tip:** For deep paging on big tables, **keyset paging** (`WHERE ProductId > @LastSeenId ORDER BY ProductId`) stays fast because it doesn't read and skip all the earlier rows.

## Quick recap

- `SELECT cols FROM table WHERE … ORDER BY …`; alias columns with `AS`.
- Combine conditions with `AND`/`OR` (use brackets), `IN`, `BETWEEN`, `LIKE`.
- `IS NULL` / `IS NOT NULL`; `ISNULL` / `COALESCE` for fallbacks.
- `DISTINCT` removes duplicate rows; `TOP` and `OFFSET … FETCH` limit and page.
- No `ORDER BY` means no guaranteed order.
