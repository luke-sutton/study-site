# Procedures, Functions, Transactions & Concurrency

> **Remember:** A **transaction** is all-or-nothing. **ACID**: Atomic, Consistent, Isolated, Durable.

## Stored procedures

```sql
CREATE OR ALTER PROCEDURE dbo.GetCustomerOrders
    @CustomerId INT,
    @From DATE = NULL                 -- default parameter
AS
BEGIN
    SET NOCOUNT ON;                   -- don't send "n rows affected" messages
    SELECT OrderId, OrderDate, Total
    FROM dbo.Orders
    WHERE CustomerId = @CustomerId
      AND (@From IS NULL OR OrderDate >= @From);
END;

EXEC dbo.GetCustomerOrders @CustomerId = 7;
```

Benefits: reusable, security (grant EXECUTE without table access), plan reuse, fewer round trips.

## Functions

| Type | Returns | Notes |
|---|---|---|
| Scalar function | One value | Can be slow when called per row (improved by inlining in SQL 2019+) |
| Inline table-valued function (iTVF) | A table from one `SELECT` | Fast — expanded into the query like a view with parameters |
| Multi-statement TVF | A table variable | Often slow; poor estimates |

Functions **can't** modify data; procedures can. Functions can be used inside `SELECT`; procedures can't.

## Views

```sql
CREATE VIEW dbo.ActiveCustomers AS
SELECT CustomerId, Name, Email FROM dbo.Customers WHERE IsActive = 1;
```

A saved query. Simplifies access and security. An **indexed view** materialises the result (with restrictions).

## Temp tables vs table variables

| | `#Temp` table | `@Table` variable |
|---|---|---|
| Stored in | tempdb | tempdb |
| Statistics | Yes | Limited (deferred compilation in 2019+) |
| Indexes | Any | Inline only |
| Scope | Session/procedure | Batch |
| Rolled back by transaction | Yes | **No** |
| Best for | Larger sets | Small sets |

`##Global` temp tables are visible to all sessions.

## Transactions

```sql
BEGIN TRY
    BEGIN TRANSACTION;

    UPDATE dbo.Accounts SET Balance = Balance - 100 WHERE AccountId = 1;
    UPDATE dbo.Accounts SET Balance = Balance + 100 WHERE AccountId = 2;

    COMMIT TRANSACTION;
END TRY
BEGIN CATCH
    IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
    THROW;   -- re-raise the original error
END CATCH;
```

`SET XACT_ABORT ON;` makes SQL Server roll back the whole transaction on most runtime errors — recommended in procedures that use transactions.

## ACID

| Letter | Meaning |
|---|---|
| **Atomicity** | All statements succeed or none do |
| **Consistency** | Constraints hold before and after |
| **Isolation** | Concurrent transactions don't see each other's partial work (to a chosen degree) |
| **Durability** | Once committed, it survives crashes (transaction log) |

## Isolation levels & read phenomena

| Level | Dirty read | Non-repeatable read | Phantom read |
|---|---|---|---|
| `READ UNCOMMITTED` (`NOLOCK`) | Possible | Possible | Possible |
| `READ COMMITTED` (**default**) | — | Possible | Possible |
| `REPEATABLE READ` | — | — | Possible |
| `SERIALIZABLE` | — | — | — |
| `SNAPSHOT` | — | — | — (uses row versions) |

- **Dirty read** — reading uncommitted changes that might be rolled back.
- **Non-repeatable read** — reading the same row twice gives different values.
- **Phantom read** — re-running a range query returns new rows.

**RCSI** (Read Committed Snapshot Isolation) makes readers use row versions instead of shared locks, so **readers don't block writers** (and vice versa). Azure SQL has it on by default.

> **Warning:** `WITH (NOLOCK)` isn't a free speed-up. It can return uncommitted, duplicated or missing rows.

## Locking & deadlocks

- **Shared (S)** locks for reads, **exclusive (X)** for writes, **update (U)** to avoid conversion deadlocks.
- Lock granularity: row → page → table (**lock escalation** happens with many locks).
- **Blocking**: one session waits for another's lock.
- **Deadlock**: two sessions each wait for the other. SQL Server kills one (the **victim**, error 1205). Fix: access tables in the same order, keep transactions short, add good indexes; retry the victim.

## Triggers

```sql
CREATE TRIGGER trg_Products_Audit ON dbo.Products AFTER UPDATE AS
BEGIN
    INSERT INTO dbo.ProductAudit (ProductId, OldPrice, NewPrice)
    SELECT d.ProductId, d.Price, i.Price
    FROM deleted d JOIN inserted i ON i.ProductId = d.ProductId;
END;
```

`inserted` and `deleted` pseudo-tables hold new/old rows. Triggers fire **once per statement**, not per row. Use sparingly — they hide logic.

## Dynamic SQL safely

```sql
DECLARE @sql NVARCHAR(MAX) = N'SELECT * FROM dbo.Products WHERE Name = @name';
EXEC sp_executesql @sql, N'@name NVARCHAR(100)', @name = @UserInput;   -- parameterised ✅
-- EXEC('... WHERE Name = ''' + @UserInput + '''')                       -- SQL injection ❌
```

## Other SQL Server features

- **Temporal tables** — automatic history of every row change (`FOR SYSTEM_TIME AS OF`).
- **Query Store** — records plans and performance over time.
- **JSON** — `FOR JSON`, `OPENJSON`, `JSON_VALUE`.
- **Columnstore indexes** — compressed, column-oriented; great for analytics.
- **SSMS** / **Azure Data Studio** — the main tools. **SQL Agent** — scheduled jobs.
- **Backups**: full, differential, transaction log; **recovery models**: Simple, Full, Bulk-logged.

## Quick recap

- Procedures can modify data; functions can't. Prefer inline TVFs.
- `BEGIN TRY / BEGIN TRAN / COMMIT` with `ROLLBACK` + `THROW` in CATCH; `XACT_ABORT ON`.
- Default isolation is READ COMMITTED; RCSI/SNAPSHOT use row versioning.
- Deadlocks: consistent access order, short transactions, retry.
- `sp_executesql` with parameters for dynamic SQL.
