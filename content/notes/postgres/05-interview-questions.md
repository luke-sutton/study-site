# Interview Questions

> **Remember:** Postgres questions often compare it with other databases, then dig into **MVCC**, **VACUUM**, **index types**, **JSONB** and **EXPLAIN**.

### Why choose PostgreSQL?
Open source, standards-compliant, very extensible (PostGIS, pgvector), rich types (JSONB, arrays, ranges), strong transactional guarantees and advanced indexing.

### How does Postgres differ from SQL Server syntax?
`LIMIT/OFFSET` instead of `TOP`, `||` for concatenation, `::` casts, `ILIKE`, `RETURNING`, `ON CONFLICT` for upserts, and unquoted names folded to lowercase. → [Postgres Basics](/notes/postgres/postgres-basics)

### JSON vs JSONB?
`JSON` stores the exact text; `JSONB` stores a parsed binary form that's faster to query and can be indexed with GIN. Use JSONB. → [Types, JSON & Arrays](/notes/postgres/types-json-arrays)

### What's the difference between `->` and `->>`?
`->` returns JSON; `->>` returns text.

### `TIMESTAMP` vs `TIMESTAMPTZ`?
`TIMESTAMPTZ` represents an absolute moment (stored as UTC, displayed in the session time zone); `TIMESTAMP` is a wall-clock reading with no zone. Prefer `TIMESTAMPTZ`.

### What index types does Postgres have?
B-tree (default), Hash, **GIN** (JSONB, arrays, full-text), **GiST** (ranges, geometry), SP-GiST and **BRIN** (huge naturally ordered tables). → [Indexes & Performance](/notes/postgres/indexes-and-performance)

### What are partial and expression indexes?
A partial index covers only rows matching a condition (`WHERE status = 'pending'`); an expression index indexes a computed value (`lower(email)`).

### How do you analyse a slow query?
`EXPLAIN (ANALYZE, BUFFERS)` — compare estimated and actual rows, look for sequential scans on large tables and expensive sorts; then index, rewrite, or run `ANALYZE` to refresh statistics.

### What is MVCC?
Multi-Version Concurrency Control: updates create new row versions instead of overwriting, so readers see a consistent snapshot and **readers never block writers**. → [MVCC, Transactions & Functions](/notes/postgres/mvcc-transactions-functions)

### What does VACUUM do?
Reclaims space from dead row versions left by MVCC and prevents transaction ID wraparound. Autovacuum does this automatically — never disable it. `VACUUM FULL` rewrites the table but takes an exclusive lock.

### What happens when a statement fails inside a transaction?
The whole transaction is aborted; every following statement fails until you ROLLBACK (or roll back to a savepoint).

### How would you build a job queue in Postgres?
`SELECT ... FOR UPDATE SKIP LOCKED LIMIT 1` so each worker claims a different row without blocking.

### Why use a connection pooler like PgBouncer?
Each Postgres connection is a separate OS process, so thousands of connections are expensive. A pooler shares a small number of server connections.

### What is a materialised view?
A view whose results are stored; fast to read but must be updated with `REFRESH MATERIALIZED VIEW`.

## Quick recap

- Syntax differences; JSONB; TIMESTAMPTZ.
- Index types; partial/expression indexes; EXPLAIN ANALYZE.
- MVCC and VACUUM; aborted transactions; SKIP LOCKED; pooling; materialised views.
