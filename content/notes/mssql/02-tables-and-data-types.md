# Tables & Data Types

> **Remember:** Pick the **most specific type** for each column: `INT`/`BIGINT` for IDs, `DECIMAL` for money, `NVARCHAR` for text people type, `DATETIME2` for dates and times, `BIT` for yes/no. Add `NOT NULL` unless a value really can be missing.

## Creating a table with `CREATE TABLE`

```sql
CREATE TABLE dbo.Products (
    ProductId    INT IDENTITY(1, 1) PRIMARY KEY,
    Sku          VARCHAR(20)    NOT NULL UNIQUE,
    Name         NVARCHAR(100)  NOT NULL,
    Price        DECIMAL(10, 2) NOT NULL CHECK (Price >= 0),
    Stock        INT            NOT NULL DEFAULT 0,
    IsActive     BIT            NOT NULL DEFAULT 1,
    CreatedAt    DATETIME2      NOT NULL DEFAULT SYSUTCDATETIME(),
    DiscontinuedAt DATETIME2    NULL                       -- may be missing
);
```

Each column has a **name**, a **type**, whether it allows `NULL`, and optional **constraints** (`PRIMARY KEY`, `UNIQUE`, `CHECK`, `DEFAULT`). Constraints are covered fully in [Keys, Relationships & Normalisation](/notes/mssql/keys-relationships-normalisation).

## Auto-numbered IDs with `IDENTITY`

`IDENTITY(seed, increment)` generates the next number for every new row. You don't insert a value yourself.

- `SCOPE_IDENTITY()` returns the last identity value created in your scope.
- Gaps are normal (rolled-back inserts still use up numbers). Don't rely on IDs being consecutive.
- A **`SEQUENCE`** object is an alternative that several tables can share.

## Common data types

| Category | Types | Notes |
|---|---|---|
| Whole numbers | `TINYINT` (0–255), `SMALLINT`, `INT`, `BIGINT` | `INT` up to ~2.1 billion; `BIGINT` for very large tables |
| Exact decimals | `DECIMAL(p, s)` = `NUMERIC(p, s)` | Money and anything that must be exact |
| Approximate | `FLOAT`, `REAL` | Scientific values; **not** money |
| Money | `MONEY` | Exists, but `DECIMAL(19, 4)` is usually preferred |
| Yes/no | `BIT` | `0`, `1` or `NULL` |
| Text | `VARCHAR(n)`, `NVARCHAR(n)`, `VARCHAR(MAX)`, `NVARCHAR(MAX)` | `N` = Unicode; `MAX` up to 2 GB |
| Fixed-length text | `CHAR(n)`, `NCHAR(n)` | Padded with spaces — for codes of fixed size |
| Dates | `DATE`, `TIME`, `DATETIME2`, `DATETIMEOFFSET` | Avoid the legacy `DATETIME` and `SMALLDATETIME` |
| IDs | `UNIQUEIDENTIFIER` | GUIDs, `NEWID()` / `NEWSEQUENTIALID()` |
| Binary | `VARBINARY(n)`, `VARBINARY(MAX)` | Files, hashes |
| Other | `XML`, `JSON` (Azure SQL / SQL Server 2025), `GEOGRAPHY` | |

### `DECIMAL(p, s)` explained

`p` (precision) is the total number of digits; `s` (scale) is how many come after the decimal point. `DECIMAL(10, 2)` holds up to `99999999.99`.

> **Gotcha:** `FLOAT` can't represent most decimals exactly: `0.1 + 0.2` isn't exactly `0.3`. Never store money in `FLOAT`.

### `VARCHAR` vs `NVARCHAR`

- `VARCHAR` stores 1 byte per character for the collation's code page. Fine for codes, SKUs and ASCII-only data.
- `NVARCHAR` stores Unicode (2 bytes per character) and works for every language. Use it for names, addresses and anything users type.
- Write Unicode literals with an `N` prefix: `N'Zoë'`. Without it, characters outside the code page can turn into `?`.

### Dates and times

| Type | Holds | Example |
|---|---|---|
| `DATE` | A calendar date | `2025-03-14` |
| `TIME` | A time of day | `09:30:00` |
| `DATETIME2` | Date + time, precise to 100 ns | `2025-03-14 09:30:00.0000000` |
| `DATETIMEOFFSET` | Date + time + UTC offset | `2025-03-14 09:30:00 +01:00` |

> **Tip:** Store moments in UTC with `DATETIME2` and `SYSUTCDATETIME()`, or keep the offset with `DATETIMEOFFSET`. Convert to local time when you display it.

## Understanding `NULL`

`NULL` means **unknown or missing**. It isn't zero or an empty string.

- `NOT NULL` makes a value required.
- Allow `NULL` only when "no value" means something, for example `DiscontinuedAt` for a product that's still on sale.
- Comparisons with `NULL` need `IS NULL` (see [Selecting & Filtering Rows](/notes/mssql/selecting-and-filtering)).

## Changing a table with `ALTER TABLE`

```sql
ALTER TABLE dbo.Products ADD Weight DECIMAL(6, 2) NULL;          -- add a column
ALTER TABLE dbo.Products ALTER COLUMN Name NVARCHAR(200) NOT NULL; -- change a type
ALTER TABLE dbo.Products DROP COLUMN Weight;                      -- remove a column
EXEC sp_rename 'dbo.Products.Sku', 'ProductCode', 'COLUMN';      -- rename a column
```

> **Warning:** Adding a `NOT NULL` column to a table that already has rows needs a `DEFAULT`, otherwise existing rows would have no value.

## Removing a table with `DROP TABLE`

```sql
DROP TABLE IF EXISTS dbo.OldProducts;   -- the table and all its data are gone
```

## Computed columns

```sql
ALTER TABLE dbo.Products ADD PriceWithVat AS (Price * 1.2);            -- calculated when read
ALTER TABLE dbo.Products ADD SearchName AS (UPPER(Name)) PERSISTED;   -- stored, can be indexed
```

## Seeing a table's design

```sql
EXEC sp_help 'dbo.Products';
SELECT COLUMN_NAME, DATA_TYPE, IS_NULLABLE
FROM INFORMATION_SCHEMA.COLUMNS
WHERE TABLE_NAME = 'Products';
```

## Quick recap

- `CREATE TABLE` with a type and `NULL`/`NOT NULL` for each column; `IDENTITY` for generated IDs.
- `INT`/`BIGINT`, `DECIMAL` for money, `NVARCHAR` for user text, `DATETIME2`/`DATETIMEOFFSET` for time, `BIT` for flags.
- `N'…'` for Unicode literals; never `FLOAT` for money.
- `ALTER TABLE` to add/change/drop columns; `DROP TABLE` removes everything.
