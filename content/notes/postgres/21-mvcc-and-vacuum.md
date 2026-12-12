# MVCC & VACUUM

> **Remember:** Postgres never overwrites a row in place. An `UPDATE` writes a **new row version** and marks the old one dead; a `DELETE` marks it dead. **VACUUM** later reclaims dead rows. **Autovacuum** does this automatically, so never turn it off, and avoid long-running transactions that stop it working.

## How MVCC works

**Multi-Version Concurrency Control** keeps several versions of a row so each transaction can see a consistent snapshot:

- Every row version has hidden system columns: `xmin` (the transaction that created it) and `xmax` (the transaction that deleted or replaced it).
- Each transaction takes a **snapshot**: the list of transactions committed at that moment. It only sees row versions created by those.
- `UPDATE` = mark the old version dead (set `xmax`) + insert a new version.
- `DELETE` = mark the version dead.
- Dead versions (**dead tuples**) stay on disk until VACUUM removes them.

```sql
SELECT xmin, xmax, * FROM orders WHERE id = 1;   -- see the hidden columns
```

The result: **readers never block writers and writers never block readers**. The cost: tables accumulate dead rows that need cleaning.

## What `VACUUM` does

| Command | Does |
|---|---|
| `VACUUM` | Marks dead-row space reusable; updates the visibility map; runs alongside normal reads and writes |
| `VACUUM ANALYZE` | VACUUM + refresh planner statistics |
| `VACUUM FULL` | Rewrites the whole table to shrink it on disk. Takes an **exclusive lock**, so it's slow and blocks everything |
| `ANALYZE` | Statistics only |

Normal `VACUUM` doesn't usually shrink the file. It makes space reusable for future rows.

> **Tip:** To shrink a bloated table without long locks, use the `pg_repack` extension instead of `VACUUM FULL`.

## Autovacuum

A background process that VACUUMs and ANALYZEs tables once enough rows have changed (by default about 20% of a table, plus 50 rows).

- On very large or busy tables, the defaults can be too lazy. Tune per table:

```sql
ALTER TABLE events SET (autovacuum_vacuum_scale_factor = 0.02);   -- vacuum after 2% changes
```

- Check how it's doing:

```sql
SELECT relname, n_live_tup, n_dead_tup, last_autovacuum, last_autoanalyze
FROM pg_stat_user_tables
ORDER BY n_dead_tup DESC;
```

## Bloat

When dead rows pile up faster than VACUUM removes them, tables and indexes grow bigger than they need to be (**bloat**). Queries then read more pages and get slower.

Common causes:

- **Long-running transactions** (or sessions left `idle in transaction`). VACUUM can't remove rows that an open snapshot might still need.
- Autovacuum settings too lazy for a hot table.
- Abandoned **replication slots** holding back cleanup.

```sql
-- Sessions holding old snapshots
SELECT pid, state, xact_start, query
FROM pg_stat_activity
WHERE state LIKE 'idle in transaction%' OR xact_start < now() - INTERVAL '5 minutes';
```

> **Tip:** Set `idle_in_transaction_session_timeout` so forgotten transactions are closed automatically.

## Transaction ID wraparound

Transaction IDs are 32-bit, so they run out after about 4 billion and wrap around. VACUUM **freezes** old rows so they stay visible forever. If freezing falls too far behind, Postgres eventually **stops accepting writes** to protect your data.

Autovacuum handles this automatically. It's one more reason never to disable autovacuum.

## HOT updates

If an `UPDATE` doesn't change any indexed column and there's free space on the same page, Postgres does a **HOT** (heap-only tuple) update: no index entries need changing, so it's much cheaper. Avoid indexing columns that change constantly, and consider a lower `fillfactor` on update-heavy tables to leave room.

## MVCC compared with SQL Server

| | Postgres | SQL Server (default) |
|---|---|---|
| Old row versions | Kept in the table itself | No versions (locks), or in tempdb with RCSI/SNAPSHOT |
| Readers block writers? | Never | Yes, unless RCSI is on |
| Cleanup | VACUUM | Automatic version store cleanup |

## Quick recap

- `UPDATE` = new version + dead old version; `DELETE` = dead version; `xmin`/`xmax` track them.
- VACUUM reclaims dead rows; `VACUUM FULL` shrinks files but locks the table.
- Never disable autovacuum; tune it for hot tables.
- Long or idle-in-transaction sessions cause bloat; set timeouts.
- VACUUM also prevents transaction ID wraparound.
