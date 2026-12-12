# Transactions & Concurrency

> **Remember:** A **transaction** groups statements so they all succeed or none do (**ACID**). The **isolation level** decides what concurrent transactions can see of each other. Keep transactions **short**, and handle **deadlocks** by retrying.

## Transactions

```sql
BEGIN TRANSACTION;
UPDATE dbo.Accounts SET Balance = Balance - 100 WHERE AccountId = 1;
UPDATE dbo.Accounts SET Balance = Balance + 100 WHERE AccountId = 2;
COMMIT TRANSACTION;      -- or ROLLBACK TRANSACTION to undo both
```

Without an explicit `BEGIN TRANSACTION`, each statement is its own transaction (**autocommit**).

### Error handling

```sql
SET XACT_ABORT ON;          -- roll back the whole transaction on most runtime errors

BEGIN TRY
    BEGIN TRANSACTION;

    UPDATE dbo.Accounts SET Balance = Balance - 100 WHERE AccountId = 1;
    UPDATE dbo.Accounts SET Balance = Balance + 100 WHERE AccountId = 2;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;                   -- re-raise the original error to the caller
END CATCH;
```

> **Gotcha:** Without `XACT_ABORT ON`, some errors (like a constraint violation) only fail **that statement**. The transaction carries on and can commit half the work. Always use `SET XACT_ABORT ON` with transactions.

- `@@TRANCOUNT` is how many transactions are open in your session.
- `SAVE TRANSACTION name` creates a savepoint you can roll back to.
- Nested `BEGIN TRANSACTION`s don't create real nested transactions. One `ROLLBACK` undoes everything.

## ACID

| Letter | Meaning |
|---|---|
| **Atomicity** | All statements succeed or none do |
| **Consistency** | Constraints hold before and after |
| **Isolation** | Concurrent transactions don't see each other's partial work (to a chosen degree) |
| **Durability** | Once committed, it survives a crash (written to the transaction log first) |

## Read phenomena

| Problem | What happens |
|---|---|
| **Dirty read** | You read another transaction's uncommitted change, which is then rolled back |
| **Non-repeatable read** | You read the same row twice and get different values |
| **Phantom read** | You re-run a range query and new rows appear |
| **Lost update** | Two transactions read, then both write, and one overwrites the other |

## Isolation levels

| Level | Dirty read | Non-repeatable read | Phantom read | How |
|---|---|---|---|---|
| `READ UNCOMMITTED` (`NOLOCK`) | Possible | Possible | Possible | No shared locks |
| `READ COMMITTED` (**default**) | — | Possible | Possible | Short shared locks |
| `REPEATABLE READ` | — | — | Possible | Holds shared locks to the end |
| `SERIALIZABLE` | — | — | — | Range locks |
| `SNAPSHOT` | — | — | — | Row versions from transaction start |

```sql
SET TRANSACTION ISOLATION LEVEL SERIALIZABLE;
```

### Row versioning: RCSI and SNAPSHOT

By default, readers take **shared locks**, so a long write blocks readers. With **Read Committed Snapshot Isolation** (RCSI), readers instead see the last committed **version** of each row (kept in tempdb), so **readers don't block writers and writers don't block readers**.

```sql
ALTER DATABASE Shop SET READ_COMMITTED_SNAPSHOT ON;   -- on by default in Azure SQL
ALTER DATABASE Shop SET ALLOW_SNAPSHOT_ISOLATION ON;  -- allows SET TRANSACTION ISOLATION LEVEL SNAPSHOT
```

> **Warning:** `WITH (NOLOCK)` isn't a free speed-up. It can return uncommitted, **duplicated or missing** rows. RCSI is the safer fix for blocking.

## Locks

| Lock | Taken by | Notes |
|---|---|---|
| **Shared (S)** | Reads | Many readers at once |
| **Exclusive (X)** | Writes | No one else can read (without versioning) or write |
| **Update (U)** | Reads that intend to write | Prevents a common deadlock |
| **Intent (IS, IX)** | Higher levels | Signals locks lower down |

- Granularity: row → page → table. With thousands of locks, SQL Server may **escalate** to a table lock.
- **Blocking** = one session waits for another's lock. It's normal for a moment; long blocking is a problem.
- Lock hints: `WITH (UPDLOCK)` reads a row you're about to update; `WITH (READPAST)` skips locked rows (job queues).

## Deadlocks

Session A locks row 1 then wants row 2; session B locks row 2 then wants row 1. Neither can continue. SQL Server picks a **victim**, rolls it back and raises **error 1205**.

Reduce them by:

- Accessing tables and rows **in the same order** everywhere.
- Keeping transactions **short** (no user input or HTTP calls inside them).
- Adding indexes so fewer rows are locked.
- Using RCSI so reads don't take shared locks.
- **Retrying** the victim's transaction in the application.

## Optimistic concurrency

To stop **lost updates** in web apps (two users edit the same record), add a `ROWVERSION` column. It changes automatically on every update:

```sql
ALTER TABLE dbo.Products ADD RowVer ROWVERSION;

UPDATE dbo.Products
SET Price = @Price
WHERE ProductId = @Id AND RowVer = @OriginalRowVer;   -- 0 rows = someone else changed it first
```

EF Core supports this as a **concurrency token**.

## Quick recap

- `BEGIN TRAN … COMMIT`/`ROLLBACK`; use `SET XACT_ABORT ON` + `TRY…CATCH` + `THROW`.
- ACID: atomic, consistent, isolated, durable.
- Default `READ COMMITTED`; RCSI/SNAPSHOT use row versions so reads don't block writes.
- Avoid `NOLOCK`; keep transactions short; consistent access order; retry deadlock victims (1205).
- `ROWVERSION` for optimistic concurrency.
