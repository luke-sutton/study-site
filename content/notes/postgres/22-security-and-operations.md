# Security & Operations

> **Remember:** Postgres permissions are built on **roles** (users and groups are both roles) and `GRANT`. Give apps the least privilege they need. **Row-Level Security** filters rows per user. The **WAL** makes data durable and powers **replication** and point-in-time recovery. Back up, and test your restores.

## Roles and privileges

```sql
CREATE ROLE app_user LOGIN PASSWORD 'use-a-secret-store';   -- a role that can log in = a "user"
CREATE ROLE readonly;                                        -- a group role

GRANT CONNECT ON DATABASE shop TO readonly;
GRANT USAGE ON SCHEMA public TO readonly;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO readonly;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO readonly;  -- future tables too

GRANT readonly TO reporting_user;                            -- membership
GRANT SELECT, INSERT, UPDATE ON orders TO app_user;
REVOKE DELETE ON orders FROM app_user;
```

| Concept | Meaning |
|---|---|
| **Superuser** | Bypasses every check. Only for administration |
| **Owner** | The role that created an object; can do anything to it |
| `USAGE` on a schema | Needed before you can use anything inside it |
| `ALTER DEFAULT PRIVILEGES` | Grants applied automatically to objects created later |

> **Warning:** Don't let the app connect as `postgres` (a superuser) or as the owner of the tables. Use a separate role for migrations.

Client authentication rules (which users may connect from where, and how) live in **`pg_hba.conf`**. Use `scram-sha-256` passwords and TLS (`sslmode=require` or `verify-full`).

## Row-Level Security

**RLS** adds a hidden `WHERE` to every query on a table, based on who's asking. It's ideal for multi-tenant apps:

```sql
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON documents
    USING (tenant_id = current_setting('app.tenant_id')::bigint)          -- which rows you can see
    WITH CHECK (tenant_id = current_setting('app.tenant_id')::bigint);   -- which rows you can write

-- The app sets the tenant at the start of each transaction:
SET LOCAL app.tenant_id = '42';
SELECT * FROM documents;      -- only tenant 42's rows
```

- Table owners and superusers bypass RLS unless you use `ALTER TABLE … FORCE ROW LEVEL SECURITY`.
- Supabase uses RLS with `auth.uid()` so browsers can query the database directly and safely.

## Other protections

- **Parameterised queries** to prevent SQL injection (see [Injection Attacks](/notes/security/injection-attacks)).
- `pgcrypto` for hashing or encrypting individual values; disk encryption from your host.
- `REVOKE ALL ON SCHEMA public FROM PUBLIC;` on older versions. Since Postgres 15, only the owner can create objects in `public` by default.

## The write-ahead log (WAL)

Every change is first written to the **WAL**, an append-only log, before the data files. After a crash, Postgres replays the WAL to recover. The WAL also drives:

- **Streaming replication**: replicas apply the primary's WAL continuously and can serve read-only queries.
- **Logical replication**: publish changes to specific tables to another database, even a different Postgres version. It's also used for change data capture into other systems.
- **Point-in-time recovery**: a base backup plus archived WAL lets you restore to any moment.

## Backups

| Method | What | Good for |
|---|---|---|
| `pg_dump` / `pg_restore` | A logical dump of one database (SQL or custom format) | Small/medium databases, moving between versions |
| `pg_dumpall` | All databases plus roles | Whole-server logical copies |
| `pg_basebackup` + WAL archiving | A physical copy of the data files | Large databases, point-in-time recovery |
| Tools: **pgBackRest**, **Barman**, **WAL-G** | Managed physical backups with retention | Production |

```bash
pg_dump -Fc -d shop -f shop.dump          # custom format: compressed, selective restore
pg_restore -d shop_copy shop.dump
```

> **Tip:** Managed services (RDS, Azure, Cloud SQL, Supabase, Neon) handle backups and point-in-time restore for you. Still practise a restore so you know it works.

## High availability and scaling

- **Replicas** for read scaling and failover. Tools like **Patroni** automate failover for self-hosted clusters.
- **Connection pooling** with **PgBouncer**, because every connection is a process.
- **Partitioning** for huge tables; **Citus** for sharding across servers.

## Upgrades

- **Minor versions** (17.1 → 17.2): bug and security fixes. Install and restart.
- **Major versions** (16 → 17): use `pg_upgrade` (fast, in place), dump and restore, or logical replication for near-zero downtime.

## Monitoring

| View / tool | Shows |
|---|---|
| `pg_stat_activity` | Current sessions, queries, waits, blocking |
| `pg_stat_user_tables` | Scans, dead rows, last vacuum/analyze |
| `pg_stat_statements` | Slowest and most frequent queries |
| `pg_locks` | Locks held and awaited |
| Logs | Slow queries (`log_min_duration_statement`), deadlocks, checkpoints |

```sql
SELECT pid, pg_blocking_pids(pid) AS blocked_by, state, query
FROM pg_stat_activity
WHERE cardinality(pg_blocking_pids(pid)) > 0;     -- who is waiting on whom
```

## Migrations

Keep schema changes in versioned migrations (EF Core, Flyway, Prisma, Alembic, sqitch). In production, use `CREATE INDEX CONCURRENTLY` and a `lock_timeout`, and add columns without a volatile default to avoid long locks.

## Quick recap

- Roles are users and groups; `GRANT`/`REVOKE`; least privilege for apps; `pg_hba.conf` controls who can connect.
- RLS policies filter rows per user or tenant.
- WAL gives durability, replication and point-in-time recovery.
- `pg_dump` for logical backups; base backups + WAL for large systems; test restores.
- PgBouncer for connections; `pg_upgrade` for major versions; monitor with `pg_stat_*` views.
