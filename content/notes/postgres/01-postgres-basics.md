# PostgreSQL Basics & How It Differs from SQL Server

> **Remember:** Most SQL is the same everywhere. Postgres differences are mostly **syntax** (`LIMIT`, `||`, `::`), **types** (rich and extensible) and **case rules** (unquoted names are lowercased).

## Connecting with psql

```bash
psql -h localhost -U postgres -d shop
```

| psql command | Does |
|---|---|
| `\l` | List databases |
| `\c dbname` | Connect to a database |
| `\dt` | List tables |
| `\d tablename` | Describe a table |
| `\dn` | List schemas |
| `\df` | List functions |
| `\x` | Toggle expanded output |
| `\timing` | Show query time |
| `\q` | Quit |

## Hierarchy

**Cluster** (one server) → **databases** → **schemas** (default `public`) → tables. You can't query across databases directly (use schemas, or `postgres_fdw`).

## Creating tables

```sql
CREATE TABLE customers (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,   -- modern auto-increment
    email       TEXT NOT NULL UNIQUE,
    name        TEXT NOT NULL,
    tags        TEXT[] DEFAULT '{}',                               -- array column
    preferences JSONB NOT NULL DEFAULT '{}',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE orders (
    id          BIGSERIAL PRIMARY KEY,                             -- older auto-increment style
    customer_id BIGINT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    total       NUMERIC(12, 2) NOT NULL CHECK (total >= 0),
    status      TEXT NOT NULL DEFAULT 'pending'
);
```

## Naming and case

Unquoted identifiers are folded to **lowercase**: `SELECT * FROM Customers` reads table `customers`. `"Customers"` (double quotes) is case-sensitive.

> **Tip:** Use `snake_case` and lowercase everywhere to avoid quoting headaches.

- **Single quotes** = string literals: `'Ann'`.
- **Double quotes** = identifiers: `"Order"`.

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

## Key everyday syntax

```sql
-- Paging
SELECT * FROM orders ORDER BY id LIMIT 20 OFFSET 40;

-- Casting
SELECT '42'::int, now()::date, '2024-01-15'::date + 7;

-- Case-insensitive match
SELECT * FROM customers WHERE email ILIKE '%@example.com';

-- Return values from writes
INSERT INTO customers (email, name) VALUES ('a@b.com', 'Ann') RETURNING id, created_at;
UPDATE orders SET status = 'paid' WHERE id = 5 RETURNING *;

-- Upsert
INSERT INTO product_stock (sku, qty) VALUES ('PEN-1', 10)
ON CONFLICT (sku) DO UPDATE SET qty = product_stock.qty + EXCLUDED.qty;

-- ON CONFLICT DO NOTHING — ignore duplicates
INSERT INTO tags (name) VALUES ('sale') ON CONFLICT DO NOTHING;

-- DISTINCT ON: first row per group (Postgres-only)
SELECT DISTINCT ON (customer_id) customer_id, id, created_at
FROM orders
ORDER BY customer_id, created_at DESC;   -- latest order per customer
```

`EXCLUDED` refers to the row that you tried to insert.

## Booleans and filters on aggregates

```sql
SELECT
    count(*) AS total,
    count(*) FILTER (WHERE status = 'paid') AS paid,       -- tidy conditional aggregates
    bool_and(total > 0) AS all_positive
FROM orders;
```

## Quick recap

- Lowercase snake_case names; `'strings'`, `"identifiers"`.
- `LIMIT/OFFSET`, `::` casts, `||` concatenation, `ILIKE`.
- `RETURNING` and `ON CONFLICT` are everyday tools.
- `DISTINCT ON` and `FILTER (WHERE …)` are handy Postgres extras.
