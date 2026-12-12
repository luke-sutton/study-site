# Inserting, Updating & Deleting

> **Remember:** `INSERT` adds rows, `UPDATE` changes them, `DELETE` removes them. **Always write the `WHERE` first** on `UPDATE` and `DELETE`, because without it every row is changed. Use `OUTPUT` to get back the rows you changed.

## Adding rows with `INSERT`

```sql
-- One row; list the columns so the statement survives table changes
INSERT INTO dbo.Products (Sku, Name, Price)
VALUES ('PEN-1', N'Blue pen', 1.50);

-- Several rows at once
INSERT INTO dbo.Products (Sku, Name, Price)
VALUES ('PAD-1', N'Notepad', 3.00),
       ('INK-1', N'Ink refill', 4.25);

-- Rows copied from a query
INSERT INTO dbo.ProductArchive (ProductId, Name, Price)
SELECT ProductId, Name, Price
FROM dbo.Products
WHERE IsActive = 0;
```

- Columns you leave out get their `DEFAULT` (or `NULL`).
- Don't supply `IDENTITY` columns. The database generates them.
- `SELECT … INTO dbo.NewTable FROM …` creates a **new** table from a query's results. It's handy for quick copies.

## Getting generated values back with `OUTPUT`

```sql
INSERT INTO dbo.Orders (CustomerId, Total)
OUTPUT inserted.OrderId, inserted.CreatedAt
VALUES (7, 49.99);

SELECT SCOPE_IDENTITY();   -- last IDENTITY value in this scope (OUTPUT is more flexible)
```

`OUTPUT` also works on `UPDATE` (`deleted.Price` = old value, `inserted.Price` = new value) and `DELETE` (`deleted.*`).

## Changing rows with `UPDATE`

```sql
UPDATE dbo.Products
SET Price = Price * 1.10,
    IsActive = 1
WHERE CategoryId = 2;

-- Update using values from another table
UPDATE p
SET p.Stock = p.Stock + d.Quantity
FROM dbo.Products AS p
JOIN dbo.Deliveries AS d ON d.ProductId = p.ProductId
WHERE d.DeliveredOn = CAST(GETDATE() AS DATE);
```

> **Warning:** `UPDATE dbo.Products SET Price = 0;` with no `WHERE` changes **every** row. Write and run the matching `SELECT … WHERE …` first to check which rows you'll hit.

`@@ROWCOUNT` tells you how many rows the last statement affected.

## Removing rows with `DELETE`

```sql
DELETE FROM dbo.Products WHERE ProductId = 42;

-- Delete using another table
DELETE o
FROM dbo.Orders AS o
JOIN dbo.Customers AS c ON c.CustomerId = o.CustomerId
WHERE c.IsTestAccount = 1;
```

### `DELETE` vs `TRUNCATE` vs `DROP`

| | `DELETE` | `TRUNCATE TABLE` | `DROP TABLE` |
|---|---|---|---|
| Removes | Chosen rows | All rows | The whole table |
| `WHERE`? | Yes | No | — |
| Triggers fire? | Yes | No | — |
| Resets `IDENTITY` | No | Yes | — |
| Logging | Every row | Page deallocations (fast) | — |
| Blocked by foreign keys pointing at it | Only rows in use | Yes, always | Yes |

## Soft deletes

Many apps don't really delete rows. They set a flag or date so data can be restored and audited:

```sql
UPDATE dbo.Customers SET DeletedAt = SYSUTCDATETIME() WHERE CustomerId = 7;
SELECT * FROM dbo.Customers WHERE DeletedAt IS NULL;   -- "live" customers
```

## Insert or update (upsert)

When a row may or may not already exist:

```sql
-- Simple and clear: try UPDATE, INSERT if nothing matched
UPDATE dbo.Stock SET Qty = Qty + @Qty WHERE Sku = @Sku;
IF @@ROWCOUNT = 0
    INSERT INTO dbo.Stock (Sku, Qty) VALUES (@Sku, @Qty);

-- Or MERGE, which compares a source with a target in one statement
MERGE dbo.Products AS target
USING @Incoming AS src ON target.Sku = src.Sku
WHEN MATCHED THEN UPDATE SET Price = src.Price
WHEN NOT MATCHED THEN INSERT (Sku, Name, Price) VALUES (src.Sku, src.Name, src.Price);
```

> **Gotcha:** Under concurrent load both patterns can race (two sessions insert the same key). Wrap them in a transaction with `WITH (UPDLOCK, HOLDLOCK)` on the target, and keep a `UNIQUE` constraint as the safety net. See [Transactions & Concurrency](/notes/mssql/transactions-and-concurrency).

## Doing it safely

```sql
BEGIN TRANSACTION;
DELETE FROM dbo.Orders WHERE CreatedAt < '2020-01-01';
SELECT @@ROWCOUNT AS Deleted;     -- check the number looks right…
ROLLBACK;                          -- …then change to COMMIT when you're sure
```

## Quick recap

- `INSERT INTO t (cols) VALUES (…)`, multi-row `VALUES`, or `INSERT … SELECT`.
- `UPDATE … SET … WHERE` and `DELETE … WHERE`; you can join to other tables.
- `OUTPUT inserted.*` / `deleted.*` returns changed rows; `@@ROWCOUNT` counts them.
- `TRUNCATE` empties a table fast and resets `IDENTITY`; `DROP` removes it.
- Test destructive statements inside a transaction you can roll back.
