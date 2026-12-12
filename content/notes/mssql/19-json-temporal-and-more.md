# JSON, Temporal Tables & More

> **Remember:** SQL Server can read and produce **JSON** (`JSON_VALUE`, `OPENJSON`, `FOR JSON`), keep a full **history of every row** with **temporal tables**, and handle analytics with **columnstore**. Reach for these before building your own versions.

## Working with JSON

Before SQL Server 2025, JSON is stored in an `NVARCHAR(MAX)` column. Add `CHECK (ISJSON(col) = 1)` to keep it valid.

```sql
CREATE TABLE dbo.Customers (
    CustomerId  INT IDENTITY PRIMARY KEY,
    Name        NVARCHAR(100) NOT NULL,
    Preferences NVARCHAR(MAX) NULL CHECK (ISJSON(Preferences) = 1)
);

-- Preferences = {"theme":"dark","notify":{"email":true},"langs":["en","fr"]}

SELECT JSON_VALUE(Preferences, '$.theme')          AS Theme,     -- a scalar value as text
       JSON_VALUE(Preferences, '$.notify.email')   AS EmailOn,
       JSON_QUERY(Preferences, '$.langs')          AS Langs      -- an object or array as JSON
FROM dbo.Customers;

UPDATE dbo.Customers
SET Preferences = JSON_MODIFY(Preferences, '$.theme', 'light')
WHERE CustomerId = 1;
```

### JSON → rows with `OPENJSON`

```sql
DECLARE @json NVARCHAR(MAX) = N'[{"sku":"PEN-1","qty":2},{"sku":"PAD-1","qty":1}]';

SELECT sku, qty
FROM OPENJSON(@json)
WITH (sku VARCHAR(20) '$.sku', qty INT '$.qty');
```

Useful for passing a list of items from an app to a procedure in one parameter.

### Rows → JSON with `FOR JSON`

```sql
SELECT c.CustomerId, c.Name,
       (SELECT o.OrderId, o.Total FROM dbo.Orders AS o
        WHERE o.CustomerId = c.CustomerId FOR JSON PATH) AS Orders
FROM dbo.Customers AS c
FOR JSON PATH;
```

> **Tip:** To filter on a JSON property quickly, add a computed column `AS JSON_VALUE(Preferences, '$.theme')` and index it.

## Temporal tables (automatic history)

A **system-versioned temporal table** keeps every previous version of each row in a history table, with the time range it was valid:

```sql
CREATE TABLE dbo.Prices (
    ProductId INT PRIMARY KEY,
    Price     DECIMAL(10, 2) NOT NULL,
    ValidFrom DATETIME2 GENERATED ALWAYS AS ROW START,
    ValidTo   DATETIME2 GENERATED ALWAYS AS ROW END,
    PERIOD FOR SYSTEM_TIME (ValidFrom, ValidTo)
)
WITH (SYSTEM_VERSIONING = ON (HISTORY_TABLE = dbo.PricesHistory));

-- What was the price on 1 March?
SELECT * FROM dbo.Prices FOR SYSTEM_TIME AS OF '2025-03-01';

-- Every version of one product
SELECT * FROM dbo.Prices FOR SYSTEM_TIME ALL WHERE ProductId = 7 ORDER BY ValidFrom;
```

Use them for auditing, "undo", and reporting on how data looked in the past, without writing triggers.

## Other useful features

| Feature | What it gives you |
|---|---|
| **Columnstore indexes** | Compressed, column-oriented storage for fast analytics over millions of rows |
| **Sequences** | Number generators shared across tables (`NEXT VALUE FOR dbo.InvoiceNumbers`) |
| **Full-text search** | Word and phrase searching (`CONTAINS`, `FREETEXT`) beyond `LIKE` |
| **Change Data Capture / Change Tracking** | Record which rows changed, to feed other systems |
| **Partitioning** | Split huge tables by a key such as date; switch old partitions out instantly |
| **In-Memory OLTP** | Memory-optimised tables for very high-throughput workloads |
| **`GENERATE_SERIES`, `DATETRUNC`, `GREATEST`/`LEAST`** | Handy functions added in SQL Server 2022 |
| **Geography / geometry types** | Spatial data, distances (`STDistance`) |

## Quick recap

- JSON lives in `NVARCHAR(MAX)` (native `JSON` type in newer versions); `ISJSON` to validate.
- `JSON_VALUE` for scalars, `JSON_QUERY` for objects/arrays, `JSON_MODIFY` to change, `OPENJSON` to shred, `FOR JSON` to build.
- Temporal tables keep full row history; query with `FOR SYSTEM_TIME AS OF`.
- Columnstore for analytics; sequences, full-text, CDC and partitioning for special needs.
