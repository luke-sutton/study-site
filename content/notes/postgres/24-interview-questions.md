# Interview Questions

> **Remember:** Postgres interviews cover general SQL (joins, grouping, window functions, keys, indexes, transactions), then dig into Postgres specifics: **MVCC and VACUUM**, **index types**, **JSONB**, **EXPLAIN ANALYZE** and how it differs from other databases.

## Basics

### Why choose PostgreSQL?
Free and open source, standards-compliant, reliable, and very extensible (PostGIS, pgvector). It has rich types (JSONB, arrays, ranges) and advanced indexing, and every cloud offers it.

### Why use lowercase `snake_case` names?
Unquoted identifiers are folded to lowercase, so `Customers` becomes `customers`. Mixed-case names need double quotes everywhere. → [Getting Started](/notes/postgres/getting-started)

### Which type should you use for timestamps?
`TIMESTAMPTZ`: an absolute moment, stored as UTC and shown in the session's time zone. Plain `TIMESTAMP` has no zone information. → [Tables & Data Types](/notes/postgres/tables-and-data-types)

### How do you create an auto-incrementing ID?
`id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY`, the standard replacement for `SERIAL`.

### How do you get the ID of a row you just inserted?
`INSERT … RETURNING id`. `RETURNING` also works with `UPDATE` and `DELETE`. → [Inserting, Updating & Deleting](/notes/postgres/inserting-updating-deleting)

### How do you write an upsert?
`INSERT … ON CONFLICT (key) DO UPDATE SET col = EXCLUDED.col`, or `DO NOTHING`. The conflict target needs a unique index.

### Why does `WHERE phone = NULL` return nothing?
`NULL` is unknown, so the comparison is unknown, not true. Use `IS NULL`, or `IS DISTINCT FROM` for NULL-safe comparisons. → [Selecting & Filtering Rows](/notes/postgres/selecting-and-filtering)

### `LIKE` vs `ILIKE`?
`LIKE` is case-sensitive in Postgres; `ILIKE` is case-insensitive.

## Writing queries

### What is the logical order of a `SELECT`?
`FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT`. That's why `SELECT` aliases can't be used in `WHERE`. → [Aggregates & Grouping](/notes/postgres/aggregates-and-grouping)

### `WHERE` vs `HAVING`?
`WHERE` filters rows before grouping; `HAVING` filters groups after aggregation.

### What does `FILTER (WHERE …)` do?
It restricts which rows an aggregate sees: `count(*) FILTER (WHERE status = 'paid')`.

### Explain the join types.
INNER: matches only. LEFT: all left rows plus matches (`NULL`s otherwise). RIGHT: the reverse. FULL: everything. CROSS: every combination. → [Joins](/notes/postgres/joins)

### What is a `LATERAL` join?
A subquery in `FROM` that can reference earlier tables, so it runs per row. It's ideal for "latest N orders per customer".

### Why prefer `NOT EXISTS` over `NOT IN`?
`NOT IN` returns no rows if the subquery contains a `NULL`. → [Subqueries & Set Operators](/notes/postgres/subqueries-and-set-operators)

### What are window functions?
Functions with `OVER (PARTITION BY … ORDER BY …)` that calculate across related rows without collapsing them: rankings, running totals, `lag`/`lead`. → [CTEs & Window Functions](/notes/postgres/ctes-and-window-functions)

### How do you get the latest order per customer?
`DISTINCT ON (customer_id) … ORDER BY customer_id, created_at DESC`, or `row_number()` in a CTE and filter `rn = 1`, or a `LATERAL … LIMIT 1` join.

## Design

### Explain normalisation.
Store each fact once: 1NF atomic values, 2NF no partial dependency on a composite key, 3NF no dependency between non-key columns. → [Keys, Relationships & Normalisation](/notes/postgres/keys-relationships-normalisation)

### Does Postgres index foreign keys automatically?
No. Primary keys and unique constraints get indexes; foreign key columns need one added by hand.

### When would you use JSONB instead of columns?
For flexible or optional attributes and external payloads read as a whole. Data you join, filter or constrain often belongs in columns. → [JSONB & Arrays](/notes/postgres/jsonb-and-arrays)

### JSON vs JSONB? `->` vs `->>`?
`JSONB` is parsed binary: faster and GIN-indexable. `->` returns JSON; `->>` returns text.

### How would you prevent double bookings?
A range column plus an exclusion constraint: `EXCLUDE USING gist (room_id WITH =, during WITH &&)`. → [Advanced Data Types](/notes/postgres/advanced-data-types)

### How do you make a create or seed script safe to run twice?
`CREATE … IF NOT EXISTS` for schemas, tables and indexes, and seed with `INSERT … ON CONFLICT` on a natural key. Run it with `psql -v ON_ERROR_STOP=1` so it stops at the first error. → [Create, Seed & Teardown Scripts](/notes/postgres/create-seed-and-teardown-scripts)

### How do you reset a test database quickly?
`TRUNCATE … RESTART IDENTITY` on the data tables and re-seed, roll back a transaction per test, or copy a seeded template database with `CREATE DATABASE … TEMPLATE`.

## Performance

### What index types does Postgres have?
B-tree (default), Hash, GIN (JSONB, arrays, full-text), GiST (ranges, geometry), SP-GiST and BRIN (huge naturally ordered tables). → [Indexes](/notes/postgres/indexes)

### What are partial and expression indexes?
A partial index covers only rows matching a condition (`WHERE status = 'pending'`). An expression index indexes a computed value (`lower(email)`).

### Why use `CREATE INDEX CONCURRENTLY`?
It builds without blocking writes. It's slower, can't run in a transaction and leaves an invalid index if it fails.

### How do you analyse a slow query?
`EXPLAIN (ANALYZE, BUFFERS)`: compare estimated and actual rows, look for sequential scans on big tables and sorts spilling to disk. Then index, rewrite or `ANALYZE`. Use `pg_stat_statements` to find which queries matter. → [Query Performance](/notes/postgres/query-performance)

### Why use a connection pooler like PgBouncer?
Each connection is a separate OS process, so thousands of connections are expensive. A pooler shares a few server connections.

### How do you search text efficiently?
Full-text search with a `tsvector` column, a GIN index and `@@`; or `pg_trgm` for fuzzy and `%term%` matching. → [Full-Text Search & Extensions](/notes/postgres/full-text-search-and-extensions)

## Transactions and internals

### What is MVCC?
Multi-Version Concurrency Control: updates create new row versions instead of overwriting, so readers see a consistent snapshot and **readers never block writers**. → [MVCC & VACUUM](/notes/postgres/mvcc-and-vacuum)

### What does VACUUM do?
Reclaims space from dead row versions, updates the visibility map and prevents transaction ID wraparound. Autovacuum runs it automatically; never disable it. `VACUUM FULL` shrinks the table but takes an exclusive lock.

### What causes table bloat?
Dead rows piling up faster than VACUUM removes them, often because long-running or idle-in-transaction sessions hold old snapshots.

### What happens when a statement fails inside a transaction?
The whole transaction is aborted; every later statement fails until `ROLLBACK` (or rollback to a savepoint). → [Transactions & Concurrency](/notes/postgres/transactions-and-concurrency)

### What is Postgres's default isolation level?
Read Committed. Serializable is available but can fail with serialisation errors that must be retried.

### How would you build a job queue in Postgres?
`SELECT … FOR UPDATE SKIP LOCKED LIMIT 1` so each worker claims a different row without blocking.

### Is DDL transactional in Postgres?
Yes. `CREATE`/`ALTER`/`DROP` can be rolled back, which makes migrations safer.

## Programmability and operations

### What is a materialised view?
A view whose results are stored. It's fast to read but must be refreshed with `REFRESH MATERIALIZED VIEW` (`CONCURRENTLY` needs a unique index). → [Views](/notes/postgres/views)

### Function vs procedure in Postgres?
Functions return values or rows and are used inside queries; procedures are run with `CALL` and can `COMMIT` inside. → [Stored Procedures & Functions](/notes/postgres/stored-procedures-and-functions)

### How do Postgres triggers work?
A trigger calls a function that `RETURNS trigger`. Row-level triggers see `NEW`/`OLD`; `BEFORE` triggers can modify the row. → [Triggers](/notes/postgres/triggers)

### What is Row-Level Security?
Policies that add an automatic filter to every query on a table based on the current user or setting, which is ideal for multi-tenant apps. → [Security & Operations](/notes/postgres/security-and-operations)

### What is the WAL?
The write-ahead log: every change is logged before data files are written. It gives crash recovery, replication and point-in-time restore.

### How does Postgres differ from SQL Server?
`LIMIT` vs `TOP`, `||`, `::` casts, `RETURNING`, `ON CONFLICT`, lowercase identifiers, case-sensitive `LIKE`, aborted transactions on error, MVCC by default and no clustered indexes. → [Coming from SQL Server](/notes/postgres/coming-from-sql-server)

## Quick recap

- Basics: snake_case, `TIMESTAMPTZ`, identity columns, `RETURNING`, `ON CONFLICT`, `ILIKE`.
- Queries: logical order, `FILTER`, joins, `LATERAL`, `NOT EXISTS`, window functions, `DISTINCT ON`.
- Design: normalisation, index your foreign keys, JSONB vs columns, exclusion constraints.
- Performance: index types, partial/expression indexes, `EXPLAIN ANALYZE`, `pg_stat_statements`, pooling.
- Internals: MVCC, VACUUM, bloat, aborted transactions, `SKIP LOCKED`, transactional DDL, WAL, RLS.
