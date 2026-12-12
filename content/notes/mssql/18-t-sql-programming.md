# T-SQL Programming

> **Remember:** T-SQL adds programming features to SQL: **variables** (`@name`), **batches** (`GO`), `IF`/`WHILE`, **temp tables** (`#name`) and **dynamic SQL**. Think in **sets**: one statement that changes 10,000 rows beats a loop that changes one row 10,000 times.

## Variables

```sql
DECLARE @CustomerId INT = 7,
        @Since DATE = DATEADD(MONTH, -1, CAST(SYSUTCDATETIME() AS DATE));

SET @CustomerId = 8;                                         -- assign one value
SELECT @Since = MIN(OrderDate) FROM dbo.Orders;              -- assign from a query

SELECT OrderId, Total
FROM dbo.Orders
WHERE CustomerId = @CustomerId AND OrderDate >= @Since;
```

- A variable lives until the end of its **batch**.
- If a `SELECT @x = …` query returns no rows, `@x` keeps its **old** value.
- System functions like `@@ROWCOUNT`, `@@TRANCOUNT` and `@@ERROR` look like variables but are built in.

## Batches and `GO`

A **batch** is a group of statements sent to the server together. `GO` (understood by SSMS and `sqlcmd`, not the server) ends a batch.

- Variables don't survive past `GO`.
- `CREATE PROCEDURE`/`VIEW`/`FUNCTION`/`TRIGGER` must be the first statement in a batch.
- `GO 5` runs the previous batch five times (handy for test data).

## Control flow

```sql
IF EXISTS (SELECT 1 FROM dbo.Products WHERE Stock = 0)
BEGIN
    PRINT 'Some products are out of stock';
END
ELSE
BEGIN
    PRINT 'All in stock';
END;

DECLARE @i INT = 1;
WHILE @i <= 3
BEGIN
    PRINT CONCAT('Pass ', @i);
    SET @i += 1;
END;
```

`BEGIN … END` groups statements like `{ }` in other languages. `BREAK` and `CONTINUE` work inside `WHILE`.

## Errors

```sql
BEGIN TRY
    SELECT 1 / 0;
END TRY
BEGIN CATCH
    SELECT ERROR_NUMBER() AS Number, ERROR_MESSAGE() AS Message, ERROR_LINE() AS Line;
END CATCH;

THROW 50001, 'Custom error message', 1;   -- number ≥ 50000, message, state
```

`RAISERROR` is the older way to raise errors. Prefer `THROW` in new code.

## Temp tables and table variables

```sql
CREATE TABLE #RecentOrders (OrderId INT PRIMARY KEY, Total DECIMAL(10, 2));
INSERT INTO #RecentOrders
SELECT OrderId, Total FROM dbo.Orders WHERE OrderDate >= '2025-01-01';

DECLARE @Ids TABLE (Id INT PRIMARY KEY);
INSERT INTO @Ids VALUES (1), (2), (3);
```

| | `#Temp` table | `@Table` variable |
|---|---|---|
| Stored in | tempdb | tempdb |
| Statistics | Yes, so better plans for many rows | Limited (deferred compilation in 2019+) |
| Indexes | Any, added any time | Inline in the declaration only |
| Scope | Session, or the procedure that created it | The batch |
| Undone by `ROLLBACK` | Yes | **No** |
| Best for | Larger intermediate results | Small sets, values that must survive a rollback |

`##Global` temp tables are visible to every session. Temp tables are dropped automatically when the session or procedure ends.

> **Tip:** A CTE is often enough. Use a temp table when you reuse an intermediate result several times, or when breaking a huge query into steps gives better plans.

## Dynamic SQL

Sometimes the query text itself must change, for example a user-chosen sort column or optional filters. Build it as a string and run it with **`sp_executesql` and parameters**:

```sql
DECLARE @sql NVARCHAR(MAX) = N'SELECT ProductId, Name FROM dbo.Products WHERE Name LIKE @Pattern';
DECLARE @Pattern NVARCHAR(102) = N'%' + @Search + N'%';

EXEC sp_executesql @sql, N'@Pattern NVARCHAR(102)', @Pattern = @Pattern;   -- ✅ parameterised
-- EXEC(N'... WHERE Name LIKE ''%' + @Search + '%''');                       -- ❌ SQL injection
```

- **Values** go in as parameters, never concatenated.
- **Identifiers** (table or column names) can't be parameters. Check them against a whitelist and wrap them in `QUOTENAME()`.
- Dynamic SQL runs in its own scope: it can't see your local variables unless you pass them.

## Cursors (and why to avoid them)

A **cursor** loops over a query's rows one at a time:

```sql
DECLARE @Id INT;
DECLARE c CURSOR LOCAL FAST_FORWARD FOR SELECT CustomerId FROM dbo.Customers;
OPEN c;
FETCH NEXT FROM c INTO @Id;
WHILE @@FETCH_STATUS = 0
BEGIN
    EXEC dbo.SendStatement @CustomerId = @Id;
    FETCH NEXT FROM c INTO @Id;
END;
CLOSE c; DEALLOCATE c;
```

Cursors are slow compared with set-based SQL. Use them only for genuinely row-by-row work, such as calling a procedure for each row. Even then, `LOCAL FAST_FORWARD` is the cheapest kind.

```sql
-- ❌ Loop: update one product at a time
-- ✅ Set-based: one statement
UPDATE dbo.Products SET Price = Price * 1.05 WHERE CategoryId = 2;
```

## Quick recap

- `DECLARE @x TYPE = value`; variables last until the end of the batch.
- `GO` ends a batch (a tool command, not T-SQL).
- `IF … ELSE`, `WHILE`, `BEGIN … END`; `TRY…CATCH` and `THROW` for errors.
- `#temp` tables for bigger intermediate results; `@table` variables for small ones.
- Dynamic SQL: `sp_executesql` with parameters, `QUOTENAME` + whitelist for names.
- Think in sets; cursors are a last resort.
