# MVCC, Transactions, Vacuum & PL/pgSQL

> **Remember:** Postgres uses **MVCC** (Multi-Version Concurrency Control): an UPDATE writes a **new row version** instead of overwriting. Readers see a consistent snapshot and **readers never block writers**.

## How MVCC works

- Every row version has hidden `xmin` (created by transaction) and `xmax` (deleted/replaced by transaction).
- Each transaction sees only versions that were committed when its snapshot was taken.
- `UPDATE` = mark old version dead + insert new version. `DELETE` = mark dead.
- Dead versions (**dead tuples**) stay in the table until **VACUUM** cleans them up.

## Cleaning up with `VACUUM`

| Command | Does |
|---|---|
| `VACUUM` | Marks dead-tuple space reusable; doesn't block normal reads/writes |
| `VACUUM FULL` | Rewrites the table to shrink it on disk — **exclusive lock**, slow |
| `ANALYZE` | Updates planner statistics |
| `VACUUM ANALYZE` | Both |

**Autovacuum** runs these automatically. If it can't keep up you get **bloat** (tables/indexes bigger than needed, slower queries).

It also prevents **transaction ID wraparound** — transaction IDs are 32-bit, so very old rows must be "frozen". Never disable autovacuum.

## Transactions

```sql
BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;      -- or ROLLBACK;

-- Savepoints
BEGIN;
INSERT INTO logs ...;
SAVEPOINT before_risky;
UPDATE ...;                      -- fails?
ROLLBACK TO SAVEPOINT before_risky;
COMMIT;
```

> **Gotcha:** In Postgres, once a statement errors inside a transaction, the whole transaction is **aborted** — every later statement fails until you `ROLLBACK` (or roll back to a savepoint).

**DDL is transactional** — you can `CREATE TABLE` / `ALTER TABLE` inside a transaction and roll it back. Great for safe migrations.

## Isolation levels

| Level | Behaviour in Postgres |
|---|---|
| `READ UNCOMMITTED` | Treated as READ COMMITTED (no dirty reads ever) |
| `READ COMMITTED` (**default**) | Each **statement** sees data committed before it began |
| `REPEATABLE READ` | The whole **transaction** sees one snapshot; also prevents phantoms in Postgres |
| `SERIALIZABLE` | As if transactions ran one at a time (SSI); may fail with serialization errors → **retry** |

## Locking

- Row locks: `SELECT ... FOR UPDATE` (lock rows you'll change), `FOR SHARE`, `SKIP LOCKED` (job queues!), `NOWAIT`.
- Table locks are taken by DDL — some `ALTER TABLE` operations take an `ACCESS EXCLUSIVE` lock that blocks everything.
- **Advisory locks** (`pg_advisory_lock(key)`) — application-defined locks.

```sql
-- Simple job queue: each worker grabs a different job
SELECT id FROM jobs
WHERE status = 'queued'
ORDER BY id
FOR UPDATE SKIP LOCKED
LIMIT 1;
```

Deadlocks are detected automatically; one transaction is aborted.

## Functions & procedures (PL/pgSQL)

```sql
CREATE OR REPLACE FUNCTION customer_total(p_customer_id BIGINT)
RETURNS NUMERIC
LANGUAGE sql STABLE
AS $$
    SELECT COALESCE(sum(total), 0) FROM orders WHERE customer_id = p_customer_id;
$$;

CREATE OR REPLACE FUNCTION apply_discount(p_order_id BIGINT, p_pct NUMERIC)
RETURNS void
LANGUAGE plpgsql
AS $$
DECLARE
    v_total NUMERIC;
BEGIN
    SELECT total INTO v_total FROM orders WHERE id = p_order_id;
    IF v_total IS NULL THEN
        RAISE EXCEPTION 'Order % not found', p_order_id;
    END IF;
    UPDATE orders SET total = v_total * (1 - p_pct / 100) WHERE id = p_order_id;
END;
$$;

SELECT customer_total(7);
```

- `$$ ... $$` is **dollar quoting** — no need to escape quotes inside.
- Volatility: `IMMUTABLE` (same input → same output forever), `STABLE` (same within a statement), `VOLATILE` (default; may change, e.g. `random()`).
- `CREATE PROCEDURE` (v11+) can `COMMIT`/`ROLLBACK` inside; call with `CALL proc()`.
- Functions can `RETURNS TABLE(...)` or `RETURNS SETOF type`.

## Triggers

```sql
CREATE FUNCTION set_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_orders_updated
BEFORE UPDATE ON orders
FOR EACH ROW EXECUTE FUNCTION set_updated_at();
```

Postgres triggers can be **row-level** (`FOR EACH ROW`, with `NEW`/`OLD`) or statement-level, and `BEFORE`/`AFTER`/`INSTEAD OF`.

## Views and materialised views

```sql
CREATE VIEW active_customers AS SELECT * FROM customers WHERE deleted_at IS NULL;

CREATE MATERIALIZED VIEW monthly_sales AS
SELECT date_trunc('month', created_at) AS month, sum(total) FROM orders GROUP BY 1;

REFRESH MATERIALIZED VIEW CONCURRENTLY monthly_sales;  -- needs a unique index
```

A **materialised view** stores its results; it must be refreshed manually.

## Extensions

`CREATE EXTENSION name;` adds features:

| Extension | Adds |
|---|---|
| `pg_stat_statements` | Query performance stats |
| `pgcrypto` | Hashing/encryption functions |
| `pg_trgm` | Fuzzy text search with trigram indexes |
| `postgis` | Geospatial types and queries |
| `uuid-ossp` | UUID generation (or use built-in `gen_random_uuid()`) |
| `pgvector` | Vector similarity search for AI embeddings |
| `postgres_fdw` | Query other Postgres servers |

## Security & ops

- **Roles** are users and groups: `CREATE ROLE app LOGIN PASSWORD '...'; GRANT SELECT ON orders TO app;`
- **Row-Level Security** (`ALTER TABLE … ENABLE ROW LEVEL SECURITY` + policies) filters rows per user — popular with Supabase.
- **WAL** (write-ahead log) ensures durability and powers **replication** (streaming replicas, logical replication).
- Backups: `pg_dump` / `pg_restore` (logical), base backups + WAL archiving (physical, point-in-time recovery).
- Each connection is a process → use **PgBouncer** for many connections.

## Quick recap

- MVCC: updates create new row versions; VACUUM cleans dead ones; never disable autovacuum.
- An error aborts the whole transaction; DDL is transactional.
- Default READ COMMITTED; SERIALIZABLE may need retries.
- `FOR UPDATE SKIP LOCKED` for job queues.
- PL/pgSQL with `$$` quoting; materialised views need `REFRESH`.
