# Transactions & Concurrency

> **Remember:** A **transaction** groups statements so they all succeed or none do (**ACID**). Postgres uses **MVCC**, so **readers never block writers**. After an error the whole transaction is **aborted** until you `ROLLBACK`. Keep transactions short and retry serialisation failures and deadlocks.

## Transactions

```sql
BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;        -- or ROLLBACK; to undo both
```

Without `BEGIN`, each statement is its own transaction (**autocommit**).

### Errors abort the transaction

> **Gotcha:** In Postgres, once any statement fails inside a transaction, the transaction is **aborted**. Every later statement fails with `current transaction is aborted, commands ignored until end of transaction block` until you `ROLLBACK`.

Savepoints let you recover from an expected error without losing earlier work:

```sql
BEGIN;
INSERT INTO audit_log (message) VALUES ('import started');
SAVEPOINT before_risky;
INSERT INTO products (sku, name, price) VALUES ('PEN-1', 'Duplicate?', 1);  -- may fail
ROLLBACK TO SAVEPOINT before_risky;   -- only if it failed
COMMIT;                                -- the audit row is kept
```

### DDL is transactional

`CREATE`, `ALTER` and `DROP` can be rolled back too, so a migration either fully applies or doesn't at all.

## ACID

| Letter | Meaning |
|---|---|
| **Atomicity** | All statements succeed or none do |
| **Consistency** | Constraints hold before and after |
| **Isolation** | Concurrent transactions don't see each other's partial work (to a chosen degree) |
| **Durability** | Once committed, it survives a crash (written to the **WAL** first) |

## MVCC in brief

Postgres uses **Multi-Version Concurrency Control**. An `UPDATE` writes a **new version** of the row rather than overwriting it, and each transaction sees a **snapshot** of committed data. So:

- **Readers never block writers, and writers never block readers.**
- Writers still block **other writers** on the same row.
- Old row versions pile up until **VACUUM** cleans them (see [MVCC & VACUUM](/notes/postgres/mvcc-and-vacuum)).

## Read phenomena

| Problem | What happens |
|---|---|
| **Dirty read** | Reading another transaction's uncommitted change |
| **Non-repeatable read** | Reading the same row twice gives different values |
| **Phantom read** | Re-running a range query returns new rows |
| **Serialisation anomaly** | The result couldn't happen if transactions ran one at a time |

## Isolation levels

| Level | Behaviour in Postgres |
|---|---|
| `READ UNCOMMITTED` | Behaves as `READ COMMITTED`: Postgres never allows dirty reads |
| `READ COMMITTED` (**default**) | Each **statement** sees data committed before it began |
| `REPEATABLE READ` | The whole **transaction** sees one snapshot; also prevents phantoms |
| `SERIALIZABLE` | As if transactions ran one at a time; may fail with a serialisation error, so **retry** |

```sql
BEGIN ISOLATION LEVEL SERIALIZABLE;
-- …
COMMIT;   -- may fail with SQLSTATE 40001: retry the whole transaction
```

## Row locks

```sql
-- Lock the row you're about to change, so no one else changes it first
BEGIN;
SELECT balance FROM accounts WHERE id = 1 FOR UPDATE;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
COMMIT;
```

| Clause | Does |
|---|---|
| `FOR UPDATE` | Lock selected rows for changing; others wait |
| `FOR SHARE` | Stop others changing the rows, but allow other readers to lock too |
| `NOWAIT` | Error immediately instead of waiting |
| `SKIP LOCKED` | Skip rows that are already locked (job queues) |

### A job queue with `SKIP LOCKED`

```sql
-- Each worker claims a different job without blocking the others
UPDATE jobs SET status = 'running', started_at = now()
WHERE id = (
    SELECT id FROM jobs
    WHERE status = 'queued'
    ORDER BY id
    FOR UPDATE SKIP LOCKED
    LIMIT 1
)
RETURNING *;
```

## Table locks

Most DDL takes a lock on the table. Some `ALTER TABLE` forms take an `ACCESS EXCLUSIVE` lock that blocks **everything**, including reads, while it runs.

> **Tip:** In migrations, set `SET lock_timeout = '5s';` so a schema change waiting behind a long query fails fast instead of queueing every other query behind it.

**Advisory locks** (`pg_advisory_xact_lock(42)`) are app-defined locks, useful for "only one instance runs this job".

## Deadlocks

Transaction A locks row 1 and wants row 2; B locks row 2 and wants row 1. Postgres detects this after `deadlock_timeout` (1 s), aborts one transaction with `deadlock detected`, and lets the other continue.

Reduce them by locking rows **in a consistent order**, keeping transactions **short** and **retrying** the failed one.

## Optimistic concurrency

To stop lost updates in web apps, keep a version number and check it when saving:

```sql
UPDATE products
SET price = 12.50, version = version + 1
WHERE id = 7 AND version = 3;      -- 0 rows updated = someone else saved first
```

EF Core with Npgsql can use the hidden `xmin` system column as a concurrency token.

## Quick recap

- `BEGIN … COMMIT`/`ROLLBACK`; an error aborts the transaction; savepoints recover; DDL is transactional.
- MVCC: readers never block writers; VACUUM cleans old versions.
- Default `READ COMMITTED`; `SERIALIZABLE` needs retries on error 40001.
- `FOR UPDATE` locks rows; `SKIP LOCKED` for job queues; `lock_timeout` in migrations.
- Deadlocks: consistent lock order, short transactions, retry.
