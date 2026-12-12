# Triggers

> **Remember:** A **trigger** is code that runs automatically when rows are inserted, updated or deleted. In SQL Server it fires **once per statement**, not once per row, and reads the changed rows from the `inserted` and `deleted` pseudo-tables. Use triggers sparingly: they hide logic.

## Kinds of trigger

| Kind | Fires | Typical use |
|---|---|---|
| `AFTER` (or `FOR`) | After the change succeeded, inside the same transaction | Auditing, keeping summary tables in sync |
| `INSTEAD OF` | **Instead of** the change | Making complex views updatable |
| DDL trigger | On `CREATE`, `ALTER`, `DROP`… | Blocking or logging schema changes |
| Logon trigger | When someone logs in | Restricting logins |

## The `inserted` and `deleted` tables

| Statement | `inserted` holds | `deleted` holds |
|---|---|---|
| `INSERT` | New rows | — (empty) |
| `UPDATE` | Rows **after** the change | Rows **before** the change |
| `DELETE` | — (empty) | Removed rows |

## An audit trigger

```sql
CREATE TABLE dbo.PriceAudit (
    AuditId   INT IDENTITY PRIMARY KEY,
    ProductId INT NOT NULL,
    OldPrice  DECIMAL(10, 2) NOT NULL,
    NewPrice  DECIMAL(10, 2) NOT NULL,
    ChangedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    ChangedBy SYSNAME NOT NULL DEFAULT SUSER_SNAME()
);
GO

CREATE OR ALTER TRIGGER dbo.trg_Products_PriceAudit
ON dbo.Products
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT UPDATE(Price) RETURN;               -- Price wasn't in the SET list

    INSERT INTO dbo.PriceAudit (ProductId, OldPrice, NewPrice)
    SELECT d.ProductId, d.Price, i.Price
    FROM deleted AS d
    JOIN inserted AS i ON i.ProductId = d.ProductId
    WHERE d.Price <> i.Price;                  -- only real changes
END;
```

> **Gotcha:** Don't write triggers that assume one row, like `SELECT @Id = ProductId FROM inserted`. An `UPDATE` of 500 rows fires the trigger **once** with 500 rows in `inserted`. Always work set-based with joins.

## Keeping a column up to date

```sql
CREATE OR ALTER TRIGGER dbo.trg_Orders_UpdatedAt
ON dbo.Orders
AFTER UPDATE
AS
BEGIN
    SET NOCOUNT ON;
    UPDATE o
    SET UpdatedAt = SYSUTCDATETIME()
    FROM dbo.Orders AS o
    JOIN inserted AS i ON i.OrderId = o.OrderId;
END;
```

## Stopping a change

A trigger runs inside the statement's transaction, so throwing an error undoes the change:

```sql
CREATE OR ALTER TRIGGER dbo.trg_Orders_NoDeletePaid
ON dbo.Orders
AFTER DELETE
AS
BEGIN
    IF EXISTS (SELECT 1 FROM deleted WHERE Status = 'Paid')
        THROW 50010, 'Paid orders cannot be deleted.', 1;
END;
```

A `CHECK` or foreign key constraint is simpler and faster when it can express the rule.

## Managing triggers

```sql
DISABLE TRIGGER dbo.trg_Orders_UpdatedAt ON dbo.Orders;
ENABLE TRIGGER dbo.trg_Orders_UpdatedAt ON dbo.Orders;
DROP TRIGGER dbo.trg_Orders_UpdatedAt;
SELECT name, is_disabled FROM sys.triggers;
```

## Pros and cons

| Pros | Cons |
|---|---|
| Runs no matter which app changes the data | Hidden: developers forget they exist |
| Good for auditing and enforcing cross-table rules | Slows every write; can cascade into other triggers |
| Same transaction as the change | Hard to test and debug |

Alternatives: constraints, logic in stored procedures or the app, **temporal tables** for history (see [JSON, Temporal Tables & More](/notes/mssql/json-temporal-and-more)), and **Change Data Capture** for feeding other systems.

## Quick recap

- `AFTER` triggers run after the change; `INSTEAD OF` replaces it (views).
- Fires once per **statement**; read `inserted` (new) and `deleted` (old) set-based.
- `THROW` in a trigger rolls back the change.
- Prefer constraints and temporal tables where they fit; keep triggers small and few.
