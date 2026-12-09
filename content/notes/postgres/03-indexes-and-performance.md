# Indexes, EXPLAIN & Performance

> **Remember:** Postgres has **several index types**. B-tree is the default; **GIN** is for "contains" queries (JSONB, arrays, full-text); **GiST** for ranges/geometry; **BRIN** for huge naturally ordered tables.

## Index types

| Type | Good for | Example |
|---|---|---|
| **B-tree** (default) | `=`, `<`, `>`, `BETWEEN`, `ORDER BY`, prefix `LIKE 'abc%'` | Most columns |
| **Hash** | `=` only | Rarely needed |
| **GIN** | Many values per row: JSONB `@>`, arrays, full-text | `CREATE INDEX ON customers USING gin (preferences);` |
| **GiST** | Ranges, geometry, nearest-neighbour, exclusion constraints | PostGIS, booking overlaps |
| **SP-GiST** | Partitioned search spaces (IPs, quad-trees) | |
| **BRIN** | Very large tables where values correlate with physical order | Time-series logs by date |

```sql
CREATE INDEX idx_orders_customer ON orders (customer_id);
CREATE INDEX idx_orders_cust_date ON orders (customer_id, created_at DESC);  -- composite
CREATE UNIQUE INDEX ux_users_email ON users (lower(email));                -- expression index
CREATE INDEX idx_orders_open ON orders (created_at) WHERE status = 'pending'; -- partial index
CREATE INDEX idx_orders_cover ON orders (customer_id) INCLUDE (total);       -- covering
CREATE INDEX CONCURRENTLY idx_big ON big_table (col);                       -- no write lock
```

- **Expression index** — index the result of a function so `WHERE lower(email) = …` can use it.
- **Partial index** — only index rows matching a condition (smaller, faster).
- **`CONCURRENTLY`** — build without blocking writes (takes longer; can't run in a transaction).

Postgres doesn't have "clustered indexes" like SQL Server. Tables are **heaps**; every index points to rows by physical location. (`CLUSTER` reorders a table once, but it isn't maintained.)

## Reading query plans with `EXPLAIN`

```sql
EXPLAIN SELECT * FROM orders WHERE customer_id = 7;            -- estimated plan
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM orders WHERE customer_id = 7;  -- actually runs it
```

```text
Index Scan using idx_orders_customer on orders  (cost=0.29..8.31 rows=5 width=40)
                                                 (actual time=0.02..0.03 rows=4 loops=1)
  Index Cond: (customer_id = 7)
Planning Time: 0.1 ms
Execution Time: 0.05 ms
```

| Node | Meaning |
|---|---|
| **Seq Scan** | Read the whole table (fine for small tables or when most rows match) |
| **Index Scan** | Use the index, then fetch rows from the table |
| **Index Only Scan** | Answer from the index alone (needs a covering index + visibility map) |
| **Bitmap Heap Scan** | Collect matches from index(es), then read pages in order — good for medium selectivity |
| **Nested Loop** | For each outer row, look up inner rows — good for small inputs |
| **Hash Join** | Build a hash table of one side — good for large unsorted joins |
| **Merge Join** | Both sides sorted — walk them together |

> **Warning:** `EXPLAIN ANALYZE` **executes** the query. Wrap data-changing statements in `BEGIN; … ROLLBACK;`.

Watch for: estimated vs actual row counts far apart (run `ANALYZE`), Seq Scans on big tables with selective filters, sorts spilling to disk.

## Statistics

The planner relies on statistics gathered by `ANALYZE` (autovacuum runs it automatically). After big data loads, run `ANALYZE tablename;`.

## Full-text search

```sql
ALTER TABLE articles ADD COLUMN search tsvector
  GENERATED ALWAYS AS (to_tsvector('english', title || ' ' || body)) STORED;
CREATE INDEX idx_articles_search ON articles USING gin (search);

SELECT title, ts_rank(search, q) AS rank
FROM articles, to_tsquery('english', 'postgres & index') q
WHERE search @@ q
ORDER BY rank DESC;
```

For fuzzy matching (`LIKE '%term%'`), the `pg_trgm` extension gives trigram GIN indexes.

## Partitioning

```sql
CREATE TABLE events (id BIGINT, created_at TIMESTAMPTZ, payload JSONB)
PARTITION BY RANGE (created_at);

CREATE TABLE events_2024_01 PARTITION OF events
  FOR VALUES FROM ('2024-01-01') TO ('2024-02-01');
```

Types: **RANGE**, **LIST**, **HASH**. Queries filtering on the partition key skip other partitions (**partition pruning**). Dropping old partitions is instant compared with `DELETE`.

## Performance checklist

1. `EXPLAIN (ANALYZE, BUFFERS)` the slow query.
2. Add/adjust indexes (composite order, partial, expression, covering).
3. Make predicates index-friendly (no functions on columns unless indexed).
4. Keep statistics fresh; ensure autovacuum keeps up.
5. Use connection pooling (**PgBouncer**) — each connection is a whole OS process.
6. Use `pg_stat_statements` to find the most expensive queries.

## Quick recap

- B-tree default; GIN for JSONB/arrays/full-text; GiST for ranges; BRIN for huge ordered tables.
- Partial, expression, covering indexes; `CREATE INDEX CONCURRENTLY` in production.
- `EXPLAIN ANALYZE` runs the query; compare estimated vs actual rows.
- Partition big time-series tables; pool connections.
