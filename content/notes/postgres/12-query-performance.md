# Query Performance

> **Remember:** To fix a slow query, run `EXPLAIN (ANALYZE, BUFFERS)` and read the plan. Look for sequential scans on big tables, row estimates far from actual rows, and sorts spilling to disk. Then add the right index, make predicates index-friendly and keep statistics fresh.

## How a query runs

1. **Parse** the SQL.
2. **Plan**: the planner uses table statistics to estimate row counts and costs, and picks the cheapest plan.
3. **Execute** the plan.

Postgres doesn't share a plan cache across sessions like SQL Server. Prepared statements cache plans per connection.

## Reading query plans with `EXPLAIN`

```sql
EXPLAIN SELECT * FROM orders WHERE customer_id = 7;                     -- estimated plan only
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM orders WHERE customer_id = 7;  -- runs it: real times and rows
```

```text
Index Scan using idx_orders_customer on orders  (cost=0.29..8.31 rows=5 width=40)
                                                 (actual time=0.02..0.03 rows=4 loops=1)
  Index Cond: (customer_id = 7)
  Buffers: shared hit=4
Planning Time: 0.1 ms
Execution Time: 0.05 ms
```

- Read plans **from the most indented line outwards**: inner nodes feed their parents.
- `cost=start..total` is in arbitrary units; compare it between plans, not with milliseconds.
- `rows=` estimated vs `actual … rows=` real. A big gap means bad statistics or a hard-to-estimate predicate.
- `Buffers: shared hit` = pages from memory; `read` = pages from disk.

> **Warning:** `EXPLAIN ANALYZE` **executes** the query. For `UPDATE`/`DELETE`, wrap it: `BEGIN; EXPLAIN ANALYZE …; ROLLBACK;`.

| Node | Meaning |
|---|---|
| **Seq Scan** | Read the whole table (fine for small tables or when most rows match) |
| **Index Scan** | Use the index, then fetch rows from the table |
| **Index Only Scan** | Answer from the index alone |
| **Bitmap Index/Heap Scan** | Collect matches from index(es), then read pages in order (medium selectivity) |
| **Nested Loop** | For each outer row, look up inner rows (small inputs) |
| **Hash Join** | Build a hash table of one side (large unsorted joins) |
| **Merge Join** | Both sides sorted; walk them together |
| **Sort** | Watch for `Sort Method: external merge Disk`, a spill to disk |

## Index-friendly predicates

```sql
-- ❌ Function on the column: a plain index on created_at can't be used
WHERE date_trunc('day', created_at) = '2025-03-14'
WHERE lower(email) = 'ann@example.com'        -- unless there's an index on lower(email)
WHERE name LIKE '%pen%'                       -- leading wildcard (use pg_trgm instead)

-- ✅ Bare column compared with a value
WHERE created_at >= '2025-03-14' AND created_at < '2025-03-15'
WHERE email = 'ann@example.com'
WHERE name LIKE 'pen%'
```

## Statistics and `ANALYZE`

The planner relies on statistics about each column (common values, histograms, distinct counts). **Autovacuum** keeps them up to date, but after a big data load run:

```sql
ANALYZE orders;
```

## Finding slow queries

- **`pg_stat_statements`** (an extension) records every query's total time, calls and mean time. Sort by `total_exec_time` to find the biggest wins.
- `log_min_duration_statement = 500` logs every query slower than 500 ms.
- **`auto_explain`** logs the plans of slow queries.
- `pg_stat_activity` shows what's running right now.

```sql
SELECT query, calls, round(mean_exec_time) AS avg_ms, round(total_exec_time) AS total_ms
FROM pg_stat_statements
ORDER BY total_exec_time DESC
LIMIT 10;
```

## Partitioning big tables

```sql
CREATE TABLE events (id BIGINT, created_at TIMESTAMPTZ NOT NULL, payload JSONB)
PARTITION BY RANGE (created_at);

CREATE TABLE events_2025_01 PARTITION OF events
    FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');
```

- Types: **RANGE**, **LIST**, **HASH**.
- Queries that filter on the partition key skip other partitions (**partition pruning**).
- Dropping an old partition is instant compared with a huge `DELETE`.

## Connections

Each Postgres connection is a separate **OS process** using several MB of memory. Thousands of connections hurt performance, so use a **connection pool**: the app's pool (Npgsql, node-postgres) plus **PgBouncer** in front of the database for many app servers.

## Common anti-patterns

| Anti-pattern | Better |
|---|---|
| `SELECT *` | Only the columns you need (enables index-only scans) |
| N+1 queries from the app | A join, or `WHERE id = ANY($1)` |
| Row-by-row loops | One set-based statement |
| Deep `OFFSET` paging | Keyset paging |
| Functions on indexed columns | Rewrite the predicate or add an expression index |
| Long-running open transactions | Keep them short (they also block `VACUUM`) |

## Quick recap

- `EXPLAIN (ANALYZE, BUFFERS)`; compare estimated and actual rows; it really runs the query.
- Seq Scan isn't always bad; on big tables with selective filters it usually is.
- Keep predicates index-friendly; `ANALYZE` after big loads.
- `pg_stat_statements` finds the most expensive queries.
- Partition huge time-series tables; pool connections with PgBouncer.
