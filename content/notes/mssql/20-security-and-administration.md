# Security & Administration

> **Remember:** A **login** gets you into the server; a **user** gets you into a database; **roles** and **GRANT** decide what you can do. Give apps the **least privilege** they need. Protect data with **backups you've tested restoring**, and choose a **recovery model** that matches how much data you can afford to lose.

## Logins, users and roles

| Level | Object | Example |
|---|---|---|
| Server | **Login** (SQL or Windows/Entra ID authentication) | `CREATE LOGIN ShopApp WITH PASSWORD = '…';` |
| Database | **User**, mapped to a login | `CREATE USER ShopApp FOR LOGIN ShopApp;` |
| Database | **Role**, a group of permissions | `ALTER ROLE db_datareader ADD MEMBER ShopApp;` |

```sql
CREATE ROLE AppRole;
GRANT SELECT, INSERT, UPDATE ON SCHEMA::Sales TO AppRole;   -- a whole schema
GRANT EXECUTE ON dbo.PlaceOrder TO AppRole;                 -- one procedure
DENY DELETE ON dbo.Orders TO AppRole;                       -- DENY beats GRANT
REVOKE INSERT ON SCHEMA::Sales FROM AppRole;                -- remove a grant
ALTER ROLE AppRole ADD MEMBER ShopApp;
```

| Built-in role | Can |
|---|---|
| `db_owner` | Everything in the database |
| `db_datareader` / `db_datawriter` | Read / change all tables |
| `db_ddladmin` | Create and change objects |
| `sysadmin` (server) | Everything on the server |

> **Warning:** Don't connect apps as `sa` or `db_owner`. If the app is compromised, so is everything. Give it a user with only the permissions it needs, and keep migrations on a separate, more powerful account.

### Authentication options

- **Windows / Microsoft Entra ID** authentication: no passwords in connection strings; best where available. Azure apps can use **managed identities**.
- **SQL authentication**: username and password; keep them in a secret store, not in source code.

## Protecting data

| Feature | Protects against |
|---|---|
| **Parameterised queries** | SQL injection (the biggest risk; see [Security](/notes/security/injection-attacks)) |
| **TLS** (`Encrypt=True` in the connection string) | Snooping on the network |
| **Transparent Data Encryption (TDE)** | Someone stealing the data or backup files |
| **Always Encrypted** | Even DBAs reading sensitive columns |
| **Dynamic Data Masking** | Casual exposure (`****1234`) to low-privilege users |
| **Row-Level Security** | Users seeing other tenants' rows |
| **Auditing** | Not knowing who did what |

## Backups and recovery models

| Backup | Contains |
|---|---|
| **Full** | The whole database |
| **Differential** | Changes since the last full backup |
| **Transaction log** | Every change since the last log backup (enables point-in-time restore) |

| Recovery model | Log backups? | Can restore to |
|---|---|---|
| **Simple** | No (log truncates itself) | Last full/differential backup only |
| **Full** | Yes, and you **must** take them or the log grows forever | Any point in time |
| **Bulk-logged** | Yes | Like Full, minus some bulk operations |

```sql
BACKUP DATABASE Shop TO DISK = 'D:\Backups\Shop_full.bak' WITH COMPRESSION, CHECKSUM;
BACKUP LOG Shop TO DISK = 'D:\Backups\Shop_log.trn';
RESTORE DATABASE Shop FROM DISK = 'D:\Backups\Shop_full.bak' WITH NORECOVERY;
RESTORE LOG Shop FROM DISK = 'D:\Backups\Shop_log.trn' WITH STOPAT = '2025-03-14 09:29', RECOVERY;
```

> **Tip:** A backup you've never restored is a hope, not a backup. Test restores regularly. Know your **RPO** (how much data you can lose) and **RTO** (how long you can be down).

Azure SQL Database takes backups automatically and supports point-in-time restore from the portal.

## High availability

| Option | Gives you |
|---|---|
| **Always On availability groups** | Replicas of databases on other servers; automatic failover; readable secondaries |
| **Failover cluster instance** | The whole instance moves to another node on shared storage |
| **Log shipping** | Log backups restored on a standby server (manual failover) |
| **Azure SQL** | High availability built in |

## Everyday administration

- **SQL Server Agent** runs scheduled **jobs**: backups, index maintenance, statistics updates, ETL.
- **Index and statistics maintenance**: regular jobs (for example Ola Hallengren's maintenance scripts).
- `DBCC CHECKDB` checks the database for corruption. Run it regularly.
- **tempdb**: shared scratch space (temp tables, sorts, row versions). Give it several files and fast disks.
- **Monitoring**: Query Store, Activity Monitor, DMVs like `sys.dm_exec_requests` and `sys.dm_os_wait_stats`.

```sql
-- What's running right now, and what's blocking it?
SELECT session_id, status, blocking_session_id, wait_type, command, DB_NAME(database_id) AS db
FROM sys.dm_exec_requests
WHERE session_id > 50;
```

## Migrations

Change schemas with versioned scripts kept in source control: **EF Core migrations**, DbUp, Flyway or SQL Server Data Tools (`.sqlproj` / DACPAC). Never make changes by hand in production. See [Entity Framework Core](/notes/dotnet-api/entity-framework-core).

## Quick recap

- Login (server) → user (database) → roles and `GRANT`/`DENY`/`REVOKE`; least privilege for apps.
- Prefer Windows/Entra ID auth; encrypt connections; TDE, Always Encrypted, masking and RLS for sensitive data.
- Full, differential and log backups; Full recovery model needs log backups; test restores.
- Availability groups for HA; Agent jobs, `DBCC CHECKDB` and DMVs for day-to-day running.
- Schema changes go through versioned migrations.
