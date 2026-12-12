# Coming from SQL Server

> **Remember:** Most SQL is the same in both. The differences are mostly **syntax** (`LIMIT`, `||`, `::`, `RETURNING`), **types** (`TEXT`, `BOOLEAN`, `TIMESTAMPTZ`), **case rules** (unquoted names become lowercase) and **behaviour** (MVCC, aborted transactions, case-sensitive `LIKE`).

Each core page in these notes has a **Compare with** link to the matching MS SQL Server page. This page is the quick reference.

## SQL Server → PostgreSQL cheat sheet

| SQL Server (T-SQL) | PostgreSQL |
|---|---|
| `SELECT TOP (10) ...` | `SELECT ... LIMIT 10` |
| `OFFSET 20 ROWS FETCH NEXT 10 ROWS ONLY` | `LIMIT 10 OFFSET 20` (the standard form works too) |
| `IDENTITY(1,1)` | `GENERATED ALWAYS AS IDENTITY` (or `SERIAL`) |
| `ISNULL(a, b)` | `COALESCE(a, b)` |
| `'a' + 'b'` | `'a' \|\| 'b'` or `concat('a', 'b')` |
| `GETDATE()` / `SYSUTCDATETIME()` | `now()` / `current_timestamp` |
| `NVARCHAR(100)` | `TEXT` or `VARCHAR(100)` (all text is Unicode) |
| `BIT` | `BOOLEAN` (`true`/`false`) |
| `UNIQUEIDENTIFIER` / `NEWID()` | `UUID` / `gen_random_uuid()` |
| `DATETIME2` / `DATETIMEOFFSET` | `TIMESTAMP` / `TIMESTAMPTZ` |
| `CAST(x AS INT)` | `CAST(x AS INT)` or `x::int` |
| `LEN(s)` | `length(s)` |
| `CHARINDEX('a', s)` | `position('a' IN s)` / `strpos(s, 'a')` |
| `OUTPUT inserted.Id` | `RETURNING id` |
| `MERGE` / upsert | `INSERT ... ON CONFLICT ... DO UPDATE` (MERGE also exists since v15) |
| `CROSS APPLY` / `OUTER APPLY` | `CROSS JOIN LATERAL` / `LEFT JOIN LATERAL ... ON true` |
| `[Square Brackets]` | `"Double Quotes"` |
| `LIKE` (usually case-insensitive collation) | `LIKE` is case-sensitive; use `ILIKE` |
| T-SQL procedural code | PL/pgSQL |

## Behaviour differences

| Topic | SQL Server | PostgreSQL |
|---|---|---|
| Identifier case | Case-insensitive by default | Unquoted names folded to lowercase; `"Quoted"` names are case-sensitive |
| String comparison | Case-insensitive collation by default | Case-sensitive (`ILIKE`, `lower()` or `citext` for insensitive) |
| Error in a transaction | Statement fails; transaction may continue (unless `XACT_ABORT ON`) | Whole transaction aborted until `ROLLBACK` |
| DDL in transactions | Mostly transactional | Fully transactional (except a few commands like `CREATE INDEX CONCURRENTLY`) |
| Readers vs writers | Readers take shared locks (unless RCSI) | MVCC: readers never block writers |
| Clustered index | Table stored in key order | Heap; no clustered index |
| Plan cache | Shared, server-wide | Per connection (prepared statements) |
| Connections | Threads; thousands are fine | Processes; use PgBouncer |
| Procedural language | T-SQL, mixed freely with SQL | PL/pgSQL, inside functions/procedures or `DO` blocks |
| Variables in scripts | `DECLARE @x INT` | Only inside PL/pgSQL (`DO $$ … $$`) or psql `\set` |
| Temp tables | `#temp` | `CREATE TEMP TABLE temp_name` |
| Batches | `GO` | No equivalent needed; `;` ends statements |
| Triggers | Per statement, `inserted`/`deleted` | Per row (`NEW`/`OLD`) or per statement |
| Booleans | `BIT` 0/1 | `BOOLEAN` true/false; `WHERE is_active` works directly |
| Empty string vs `NULL` | Different | Different (same as SQL Server; Oracle is the odd one out) |
| Cost | Paid editions (Express/Developer free) | Free |

## Translated examples

```sql
-- SQL Server
SELECT TOP (10) Name, ISNULL(Phone, 'n/a') AS Phone, CONVERT(VARCHAR(10), CreatedAt, 23)
FROM dbo.Customers
WHERE Name LIKE 'an%'
ORDER BY CreatedAt DESC;
```

The same query in Postgres:

```sql
SELECT name, COALESCE(phone, 'n/a') AS phone, created_at::date
FROM customers
WHERE name ILIKE 'an%'
ORDER BY created_at DESC
LIMIT 10;
```

```sql
-- SQL Server: insert and get the new ID
INSERT INTO dbo.Orders (CustomerId, Total) OUTPUT inserted.OrderId VALUES (7, 49.99);
```

The same in Postgres:

```sql
INSERT INTO orders (customer_id, total) VALUES (7, 49.99) RETURNING id;
```

## Tools

| SQL Server | PostgreSQL |
|---|---|
| SSMS / Azure Data Studio | pgAdmin, DBeaver, DataGrip |
| `sqlcmd` | `psql` |
| SQL Server Agent | `pg_cron`, or external schedulers |
| Query Store | `pg_stat_statements`, `auto_explain` |
| Execution plan (Ctrl+M) | `EXPLAIN (ANALYZE, BUFFERS)` |
| `BACKUP DATABASE` | `pg_dump`, `pg_basebackup` |

## Quick recap

- `LIMIT`, `||`, `::`, `COALESCE`, `now()`, `RETURNING`, `ON CONFLICT`, `ILIKE`, `LATERAL`.
- Lowercase `snake_case` names; `'strings'`, `"identifiers"`.
- Errors abort the transaction; DDL can be rolled back.
- MVCC by default; heaps instead of clustered indexes; pool your connections.
