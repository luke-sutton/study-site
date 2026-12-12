# Built-in Functions & Expressions

> **Remember:** Built-in functions transform values inside a query: `CASE` for if/else, `CAST`/`CONVERT` to change types, string functions (`LEN`, `SUBSTRING`, `CONCAT`), date functions (`DATEADD`, `DATEDIFF`) and `COALESCE` for `NULL`s.

## If/else with `CASE`

```sql
SELECT Name,
       CASE
           WHEN Price < 10  THEN 'Budget'
           WHEN Price < 100 THEN 'Standard'
           ELSE 'Premium'
       END AS Tier
FROM dbo.Products;

-- "Simple" CASE compares one value
SELECT CASE Status WHEN 'P' THEN 'Paid' WHEN 'S' THEN 'Shipped' ELSE 'Other' END
FROM dbo.Orders;
```

- The first matching `WHEN` wins. With no `ELSE`, unmatched rows get `NULL`.
- `IIF(Price < 10, 'Budget', 'Other')` is T-SQL shorthand for a two-way `CASE`.
- `CASE` works anywhere a value does: `SELECT`, `WHERE`, `ORDER BY`, inside `SUM(…)`.

## Changing types with `CAST` and `CONVERT`

```sql
SELECT CAST('42' AS INT);                          -- standard SQL
SELECT CONVERT(VARCHAR(10), GETDATE(), 23);        -- T-SQL, style 23 = yyyy-mm-dd
SELECT TRY_CAST('abc' AS INT);                     -- NULL instead of an error
SELECT TRY_CONVERT(DATE, '2025-02-30');            -- NULL: not a real date
```

> **Gotcha:** `INT / INT` is integer division: `7 / 2` is `3`. Write `7 / 2.0` or `CAST(7 AS DECIMAL(10, 2)) / 2` to get `3.5`.

**Implicit conversion** happens when you compare different types (`WHERE VarcharColumn = N'abc'`). It can stop indexes being used. See [Query Performance](/notes/mssql/query-performance).

## String functions

| Function | Example | Result |
|---|---|---|
| `LEN(s)` | `LEN('Hello ')` | `5` (trailing spaces ignored) |
| `UPPER`, `LOWER` | `UPPER('abc')` | `'ABC'` |
| `LTRIM`, `RTRIM`, `TRIM` | `TRIM('  hi  ')` | `'hi'` |
| `LEFT`, `RIGHT` | `LEFT('Hello', 2)` | `'He'` |
| `SUBSTRING(s, start, len)` | `SUBSTRING('Hello', 2, 3)` | `'ell'` (1-based) |
| `CHARINDEX(find, s)` | `CHARINDEX('l', 'Hello')` | `3` (0 if not found) |
| `REPLACE(s, a, b)` | `REPLACE('a-b', '-', '+')` | `'a+b'` |
| `CONCAT(a, b, …)` | `CONCAT('a', NULL, 'b')` | `'ab'` (NULLs become `''`) |
| `CONCAT_WS(sep, …)` | `CONCAT_WS(', ', 'a', 'b')` | `'a, b'` |
| `STRING_AGG(col, sep)` | Rows → `'a, b, c'` | An aggregate |
| `STRING_SPLIT(s, sep)` | `'a,b'` → rows | A table function |
| `FORMAT(value, fmt)` | `FORMAT(1234.5, 'N2')` | `'1,234.50'` (slow on big sets) |

> **Gotcha:** `'a' + NULL` is `NULL`. `CONCAT` treats `NULL` as an empty string, which is usually what you want.

## Date and time functions

```sql
SELECT GETDATE();                                  -- local server time (DATETIME)
SELECT SYSUTCDATETIME();                           -- UTC (DATETIME2) — prefer this for storing
SELECT CAST(SYSUTCDATETIME() AS DATE);             -- today's date only
SELECT DATEADD(DAY, 7, '2025-03-01');              -- 2025-03-08
SELECT DATEDIFF(DAY, '2025-03-01', '2025-03-08');  -- 7 (counts boundaries crossed)
SELECT DATEPART(MONTH, '2025-03-14'), YEAR('2025-03-14'), DATENAME(WEEKDAY, '2025-03-14');
SELECT EOMONTH('2025-02-10');                      -- 2025-02-28, last day of the month
SELECT DATEFROMPARTS(2025, 3, 14);
SELECT DATETRUNC(MONTH, SYSUTCDATETIME());         -- start of the month (SQL Server 2022+)
SELECT SYSUTCDATETIME() AT TIME ZONE 'UTC' AT TIME ZONE 'GMT Standard Time';  -- UTC → UK time
```

> **Gotcha:** `DATEDIFF(YEAR, '2024-12-31', '2025-01-01')` is `1`. It counts **boundaries crossed**, not whole years elapsed.

## Number functions

| Function | Example | Result |
|---|---|---|
| `ROUND(n, d)` | `ROUND(2.567, 2)` | `2.570` |
| `CEILING`, `FLOOR` | `CEILING(2.1)` | `3` |
| `ABS` | `ABS(-5)` | `5` |
| `POWER`, `SQRT` | `POWER(2, 10)` | `1024` |
| `%` (modulo) | `10 % 3` | `1` |

## `NULL` functions

| Function | Does |
|---|---|
| `ISNULL(a, b)` | `b` if `a` is `NULL` (T-SQL; result has `a`'s type) |
| `COALESCE(a, b, c…)` | First non-`NULL` argument (standard SQL) |
| `NULLIF(a, b)` | `NULL` if `a = b`, else `a` |

```sql
SELECT Total / NULLIF(Quantity, 0) FROM dbo.OrderLines;   -- avoids divide-by-zero errors
```

## Variables

```sql
DECLARE @MinPrice DECIMAL(10, 2) = 10;
SELECT Name FROM dbo.Products WHERE Price >= @MinPrice;
```

T-SQL variables start with `@`. They're covered further in [T-SQL Programming](/notes/mssql/t-sql-programming).

## Quick recap

- `CASE WHEN … THEN … ELSE … END` for conditional values; `IIF` for two-way choices.
- `CAST`/`CONVERT` to change types; `TRY_CAST` returns `NULL` on failure; watch integer division.
- Strings: `LEN`, `SUBSTRING` (1-based), `CHARINDEX`, `REPLACE`, `CONCAT`, `STRING_AGG`.
- Dates: `SYSUTCDATETIME`, `DATEADD`, `DATEDIFF` (boundaries), `EOMONTH`, `DATETRUNC`.
- `COALESCE`/`ISNULL` for fallbacks, `NULLIF` to avoid dividing by zero.
