# Indexes

> **Remember:** An index lets Postgres find rows without reading the whole table. **B-tree** is the default and suits `=`, ranges and sorting. **GIN** is for "contains" queries (JSONB, arrays, full-text), **GiST** for ranges and geometry, **BRIN** for huge naturally ordered tables. Every index speeds reads but slows writes.

## Why indexes matter

Without an index, `WHERE email = 'ann@example.com'` reads every row (a **sequential scan**). A B-tree index on `email` is a sorted tree that finds the row in a few page reads, like a book's index.

Postgres tables are **heaps** (rows in no particular order). Every index points to rows by physical location. There's no "clustered index" like in SQL Server.

## Creating indexes with `CREATE INDEX`

```sql
CREATE INDEX idx_orders_customer ON orders (customer_id);
CREATE INDEX idx_orders_cust_date ON orders (customer_id, created_at DESC);   -- composite
CREATE UNIQUE INDEX ux_users_email ON users (lower(email));                  -- expression + unique
CREATE INDEX idx_orders_pending ON orders (created_at) WHERE status = 'pending';  -- partial
CREATE INDEX idx_orders_cover ON orders (customer_id) INCLUDE (total);        -- covering
CREATE INDEX CONCURRENTLY idx_big ON big_table (col);                        -- no write lock
DROP INDEX CONCURRENTLY idx_big;
```

`PRIMARY KEY` and `UNIQUE` constraints create B-tree indexes automatically. Foreign keys **don't**.

## Index types

| Type | Good for | Example |
|---|---|---|
| **B-tree** (default) | `=`, `<`, `>`, `BETWEEN`, `ORDER BY`, prefix `LIKE 'abc%'` | Most columns |
| **Hash** | `=` only | Rarely better than B-tree |
| **GIN** | Many values per row: JSONB `@>`, arrays, full-text | `CREATE INDEX ON customers USING gin (preferences);` |
| **GiST** | Ranges, geometry, nearest-neighbour, exclusion constraints | PostGIS, booking overlaps |
| **SP-GiST** | Partitioned search spaces (IPs, quad-trees) | |
| **BRIN** | Very large tables whose values follow physical order | Append-only logs by date |

## Composite indexes and column order

An index on `(customer_id, created_at)` is sorted by `customer_id`, then `created_at`.

| Query | Uses the index well? |
|---|---|
| `WHERE customer_id = 7` | ✅ |
| `WHERE customer_id = 7 ORDER BY created_at DESC` | ✅ Filter and sort from the index |
| `WHERE created_at > now() - INTERVAL '1 day'` | ❌ Not the leading column |

Put equality columns first, then range or sort columns.

## Expression indexes

A query that wraps a column in a function can't use a plain index on that column. Index the expression instead:

```sql
CREATE INDEX idx_users_lower_email ON users (lower(email));
SELECT * FROM users WHERE lower(email) = 'ann@example.com';   -- uses it
```

## Partial indexes

Index only the rows you query. The index is smaller, faster and cheaper to maintain:

```sql
CREATE INDEX idx_jobs_queued ON jobs (created_at) WHERE status = 'queued';
CREATE UNIQUE INDEX ux_users_email_live ON users (email) WHERE deleted_at IS NULL;  -- unique among live rows
```

## Covering indexes and index-only scans

If an index contains every column a query needs, Postgres can answer from the index alone (an **index-only scan**). `INCLUDE` adds extra columns without making them part of the key. Index-only scans also need the table's **visibility map** to be up to date, which `VACUUM` maintains.

## Building indexes safely in production

`CREATE INDEX` blocks writes to the table while it builds. `CREATE INDEX CONCURRENTLY` doesn't, but:

- It takes longer and can't run inside a transaction.
- If it fails, it leaves an `INVALID` index. Drop it and try again.

## When to add an index

Good candidates:

- Columns in `WHERE`, `JOIN … ON` and `ORDER BY` of frequent queries.
- Foreign key columns.
- `JSONB`, array or `tsvector` columns you search with `@>`, `?` or `@@` (GIN).

Be careful with:

- Low-selectivity columns alone (a boolean). Use a partial index instead.
- Write-heavy tables with many indexes.
- Duplicates: `(a)` is redundant if `(a, b)` exists.

Find unused indexes with `pg_stat_user_indexes` (`idx_scan = 0`).

## Quick recap

- Tables are heaps; indexes point at rows; no clustered indexes.
- B-tree default; GIN for JSONB/arrays/full-text; GiST for ranges; BRIN for huge ordered tables.
- Composite order matters; expression indexes for `lower(col)`; partial indexes for subsets.
- `INCLUDE` for index-only scans; `CREATE INDEX CONCURRENTLY` in production.
- Index foreign keys; drop unused indexes.
