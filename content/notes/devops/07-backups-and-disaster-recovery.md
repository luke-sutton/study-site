# Backups & Disaster Recovery

> **Remember:** Decide **how much data you can afford to lose** (the **RPO**) and **how quickly you must be back** (the **RTO**), then design backups to meet them. Back up the **database**, **uploaded files** and anything else you can't rebuild; keep copies **somewhere else**, encrypted and protected from deletion; and **test restoring** regularly. A backup you've never restored is a hope, not a plan.

## Why it matters

Sooner or later something will destroy data: a bad migration, a bug that overwrites rows, someone running `DELETE` without a `WHERE`, ransomware, a deleted cloud resource, or a whole data centre going offline. Most of these aren't solved by having two servers, because a mistake is copied to both instantly. Only **backups** let you go back in time.

## RPO and RTO

Two numbers drive every backup decision. Agree them with the business during [planning](/notes/architecture/planning-an-application):

| Term | Question | Example |
|---|---|---|
| **RPO** (Recovery Point Objective) | How much data, measured in time, can we afford to **lose**? | 15 minutes: losing the last quarter-hour of bookings is acceptable; losing a day isn't |
| **RTO** (Recovery Time Objective) | How long can we be **down** while we recover? | 4 hours |

A nightly backup gives an RPO of up to **24 hours**. If that's not good enough, you need more frequent backups or **point-in-time restore**.

## What to back up

| Thing | How | Notes |
|---|---|---|
| **Database** | Automated backups with point-in-time restore | The most important one |
| **Uploaded files** | Object storage with **versioning** and **soft delete**, or replication to another region | See [Background Jobs, Files & Email](/notes/dotnet-api/background-jobs-files-and-email) |
| **Secrets and keys** | Your vault's backup / soft-delete features | Losing an encryption key can make other backups useless |
| **Configuration and infrastructure** | **In Git** (infrastructure as code, pipeline files) | Rebuild servers rather than backing them up |
| **The code** | Git, hosted remotely (GitHub, Azure DevOps) | Already distributed, but protect the main branch |

Servers and containers themselves usually **aren't** backed up: they're rebuilt from code and images. That's one of the big benefits of [Docker](/notes/devops/docker-and-containers) and [CI/CD](/notes/devops/ci-cd-pipelines).

## Kinds of database backup

| Type | Contains | Used for |
|---|---|---|
| **Full** | The whole database | The starting point of every restore |
| **Differential** | Changes since the last full backup | Faster restores than replaying every log |
| **Transaction log / WAL** | Every change, continuously | **Point-in-time restore**: "put it back to 14:02, just before the bad deploy" |

**Managed databases** do this for you: Azure SQL Database, Amazon RDS and managed PostgreSQL services take full, differential and log backups automatically and let you restore to any point in the last 7–35 days. Check the **retention period**, and add **long-term retention** if you need older copies.

### Backing up by hand

Useful for self-hosted databases, before risky changes, or to copy data to another environment:

```sql
-- SQL Server: a compressed full backup, with checksums to detect corruption
BACKUP DATABASE Shop
TO DISK = N'/var/opt/mssql/backup/Shop-2026-03-01.bak'
WITH COMPRESSION, CHECKSUM;

-- Check the file can be read (this doesn't prove a full restore works)
RESTORE VERIFYONLY FROM DISK = N'/var/opt/mssql/backup/Shop-2026-03-01.bak';
```

```bash
# PostgreSQL: dump one database in the compressed "custom" format…
pg_dump --format=custom --file=shop-2026-03-01.dump "$DATABASE_URL"

# …and restore it into a new, empty database
createdb shop_restore_test
pg_restore --dbname=shop_restore_test --no-owner shop-2026-03-01.dump
```

## The 3-2-1 rule

A long-standing rule of thumb:

- **3** copies of your data (the live one plus two backups),
- on **2** different kinds of storage,
- with **1** copy **off-site** (another region, or another provider).

Modern additions: keep at least one copy **immutable** (can't be changed or deleted for a set time, even by an administrator) to survive ransomware or a compromised account, and **encrypt** backups, because a backup holds all your data, including personal data.

## Protect the backups

- **Separate access.** The account that runs the app shouldn't be able to delete backups. An attacker who gets in, or a script with a bug, shouldn't be able to wipe both.
- **Encrypt** them, and keep the keys safe (and backed up).
- **Expire** them on a schedule. Old backups contain data you may have promised to delete (see [Privacy & Data Protection](/notes/security/privacy-and-data-protection)).
- **Monitor** them: alert if a backup job fails or doesn't run.

## Test your restores

Most failed recoveries fail because nobody had tried before. Schedule a regular **restore test**, at least every few months and after big changes:

1. Restore the latest backup to a **separate**, temporary environment (never over production).
2. Check the data: row counts, the newest records, the app starts and can log in.
3. Time it. Does it meet your **RTO**?
4. Write down every step that wasn't obvious, and update the **runbook**.
5. Delete the test copy (it's full of real personal data).

## Disaster recovery

**Disaster recovery** (DR) is the plan for getting the whole service back when something big fails: a region outage, a lost account, ransomware. It builds on backups:

| Approach | How it works | RTO | Cost |
|---|---|---|---|
| **Backup and restore** | Rebuild everything from code and backups in another region | Hours | Low |
| **Warm standby** | A smaller copy runs in a second region, with replicated data | Minutes to an hour | Medium |
| **Active-active** | Both regions serve users all the time | Seconds | High |

Pick the cheapest one that meets the agreed RTO and RPO. For most business apps, **backup and restore** with infrastructure as code is enough.

### The runbook

Write a short, step-by-step **runbook** before you need it, and keep it somewhere you can reach when production is down (not only on the server that failed):

- who decides to declare a disaster, and who does what,
- how to restore the database to a point in time, and how to find the right time,
- how to redeploy the app and point DNS at the new environment,
- how to check it worked, and who to tell (see [incident response](/notes/security/logging-monitoring-and-incident-response)).

Practise it with a **DR drill** once or twice a year.

## Before risky changes

Some moments deserve an extra backup or safety net:

- before a **database migration** that changes or deletes data,
- before a bulk update or data fix script (and run it inside a **transaction** first, checking the row count before committing),
- before upgrading the database server.

Pair this with [safe releases and rollbacks](/notes/devops/monitoring-and-rollbacks), and remember that rolling back the **code** doesn't roll back the **data**.

## Quick recap

- Agree **RPO** (how much data you can lose) and **RTO** (how long you can be down).
- Back up the database (with point-in-time restore), uploaded files and keys; keep infrastructure and config in Git.
- Full, differential and log backups; managed databases do it automatically (check retention).
- 3-2-1 rule, with an immutable, encrypted, off-site copy and separate access.
- Test restores regularly and time them; write and practise a DR runbook.
- Take extra backups before risky migrations and data fixes.
