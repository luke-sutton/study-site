# Stored Procedures & Functions

> **Remember:** A **stored procedure** is a named, saved batch of T-SQL called with `EXEC`. It can **modify data**, use transactions and return result sets, `OUTPUT` parameters and a return code. A **function** returns a value or a table and is used **inside** a query, but can't modify data. Prefer **inline table-valued functions**.

## Why use stored procedures?

| Benefit | Explanation |
|---|---|
| **Security** | Grant `EXECUTE` on the procedure without giving access to the underlying tables |
| **Fewer round trips** | Several statements run in one call to the database |
| **Encapsulation** | Business rules for data live in one place, reused by every app |
| **Plan reuse** | The compiled execution plan is cached and reused |
| **SQL injection protection** | Parameters are never executed as code (unless you build dynamic SQL from them) |

Trade-offs: logic split between app and database, harder to unit test and version, and harder to switch databases.

## Creating and calling a procedure

```sql
CREATE OR ALTER PROCEDURE dbo.GetCustomerOrders
    @CustomerId INT,
    @From DATE = NULL                      -- optional: has a default
AS
BEGIN
    SET NOCOUNT ON;                        -- don't send "n rows affected" messages

    SELECT OrderId, OrderDate, Total
    FROM dbo.Orders
    WHERE CustomerId = @CustomerId
      AND (@From IS NULL OR OrderDate >= @From)
    ORDER BY OrderDate DESC;
END;
GO

EXEC dbo.GetCustomerOrders @CustomerId = 7;                         -- named parameters (clearest)
EXEC dbo.GetCustomerOrders @CustomerId = 7, @From = '2025-01-01';
EXEC dbo.GetCustomerOrders 7, '2025-01-01';                         -- positional
```

- `CREATE OR ALTER` creates it or replaces it (SQL Server 2016 SP1+).
- `DROP PROCEDURE dbo.GetCustomerOrders;` removes it.
- `sp_helptext 'dbo.GetCustomerOrders'` or `OBJECT_DEFINITION` shows the source.
- Always schema-qualify (`dbo.`). Don't prefix your own procedures with `sp_` — SQL Server looks for those in `master` first.

## Ways to return data

### 1. Result sets

Any `SELECT` inside the procedure returns rows to the caller — a procedure can return several result sets.

### 2. OUTPUT parameters

```sql
CREATE OR ALTER PROCEDURE dbo.PlaceOrder
    @CustomerId INT,
    @Total DECIMAL(10, 2),
    @NewOrderId INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.Orders (CustomerId, Total, OrderDate)
    VALUES (@CustomerId, @Total, SYSUTCDATETIME());

    SET @NewOrderId = SCOPE_IDENTITY();
END;
GO

DECLARE @Id INT;
EXEC dbo.PlaceOrder @CustomerId = 7, @Total = 49.99, @NewOrderId = @Id OUTPUT;   -- OUTPUT in the call too!
SELECT @Id AS NewOrderId;
```

### 3. Return codes

`RETURN n` sends back an **integer status** — by convention `0` = success. Use it for status, not data.

```sql
CREATE OR ALTER PROCEDURE dbo.DeactivateCustomer @CustomerId INT
AS
BEGIN
    SET NOCOUNT ON;
    IF NOT EXISTS (SELECT 1 FROM dbo.Customers WHERE CustomerId = @CustomerId)
        RETURN 1;                                   -- not found
    UPDATE dbo.Customers SET IsActive = 0 WHERE CustomerId = @CustomerId;
    RETURN 0;
END;
GO

DECLARE @Status INT;
EXEC @Status = dbo.DeactivateCustomer @CustomerId = 7;
```

| Mechanism | Returns | Use for |
|---|---|---|
| `SELECT` result set | Rows | Query results |
| `OUTPUT` parameter | Scalar values | New IDs, totals, flags |
| `RETURN` | One integer | Success/error status |

## Error handling and transactions

```sql
CREATE OR ALTER PROCEDURE dbo.TransferFunds
    @FromAccount INT,
    @ToAccount INT,
    @Amount DECIMAL(12, 2)
AS
BEGIN
    SET NOCOUNT ON;
    SET XACT_ABORT ON;              -- roll back automatically on most runtime errors

    IF @Amount <= 0
        THROW 50001, 'Amount must be positive.', 1;

    BEGIN TRY
        BEGIN TRANSACTION;

        UPDATE dbo.Accounts SET Balance = Balance - @Amount
        WHERE AccountId = @FromAccount AND Balance >= @Amount;

        IF @@ROWCOUNT = 0
            THROW 50002, 'Insufficient funds or account not found.', 1;

        UPDATE dbo.Accounts SET Balance = Balance + @Amount
        WHERE AccountId = @ToAccount;

        COMMIT TRANSACTION;
    END TRY
    BEGIN CATCH
        IF @@TRANCOUNT > 0 ROLLBACK TRANSACTION;
        THROW;                      -- re-raise the original error to the caller
    END CATCH;
END;
```

- `THROW number, message, state` raises an error (custom numbers ≥ 50000).
- `THROW;` with no arguments inside `CATCH` re-raises the original error.
- Error details in `CATCH`: `ERROR_NUMBER()`, `ERROR_MESSAGE()`, `ERROR_LINE()`, `ERROR_PROCEDURE()`.

## Table-valued parameters

Pass a whole list of values in one call:

```sql
CREATE TYPE dbo.IntList AS TABLE (Id INT PRIMARY KEY);
GO

CREATE OR ALTER PROCEDURE dbo.GetProductsByIds @Ids dbo.IntList READONLY
AS
BEGIN
    SET NOCOUNT ON;
    SELECT p.* FROM dbo.Products p JOIN @Ids i ON i.Id = p.ProductId;
END;
GO

DECLARE @List dbo.IntList;
INSERT INTO @List VALUES (1), (5), (9);
EXEC dbo.GetProductsByIds @Ids = @List;
```

## Dynamic SQL inside procedures

When the query shape must change (e.g. a user-chosen sort column), use **`sp_executesql` with parameters** and whitelist identifiers:

```sql
CREATE OR ALTER PROCEDURE dbo.SearchProducts
    @Name NVARCHAR(100),
    @SortColumn SYSNAME = N'Name'
AS
BEGIN
    SET NOCOUNT ON;
    IF @SortColumn NOT IN (N'Name', N'Price', N'CreatedAt')
        THROW 50003, 'Invalid sort column.', 1;

    DECLARE @sql NVARCHAR(MAX) = N'
        SELECT ProductId, Name, Price FROM dbo.Products
        WHERE Name LIKE @Pattern
        ORDER BY ' + QUOTENAME(@SortColumn) + N';';

    DECLARE @Pattern NVARCHAR(102) = CONCAT(N'%', @Name, N'%');   -- EXEC arguments can't be expressions
    EXEC sp_executesql @sql, N'@Pattern NVARCHAR(102)', @Pattern = @Pattern;
END;
```

> **Warning:** Concatenating parameter **values** into SQL (`'... WHERE Name = ''' + @Name + ''''`) inside a procedure is still SQL injection.

## Security

```sql
CREATE ROLE app_user;
GRANT EXECUTE ON dbo.GetCustomerOrders TO app_user;     -- no SELECT on dbo.Orders needed
GRANT EXECUTE ON SCHEMA::dbo TO app_user;               -- or every procedure in a schema
```

This works through **ownership chaining**: if the procedure and tables have the same owner, permissions on the tables aren't checked.

## Performance notes

- The first execution compiles a plan that's cached and reused.
- **Parameter sniffing**: that plan is optimised for the first parameter values used. If data is skewed, consider `OPTION (RECOMPILE)` on the problem statement, `OPTIMIZE FOR`, or better indexes.
- `WITH RECOMPILE` on the whole procedure recompiles every call (costly).
- Avoid `SELECT *`; return only the columns callers need.
- Prefer set-based statements over cursors and row-by-row loops.

## User-defined functions

| Type | Returns | Notes |
|---|---|---|
| **Scalar function** | One value | Can be slow when called per row (SQL Server 2019+ can inline simple ones) |
| **Inline table-valued function** (iTVF) | A table from one `SELECT` | Fast: expanded into the calling query like a view with parameters |
| **Multi-statement TVF** | A table variable filled by several statements | Often slow; poor row estimates |

```sql
-- Scalar
CREATE OR ALTER FUNCTION dbo.PriceWithVat (@Price DECIMAL(10, 2))
RETURNS DECIMAL(10, 2)
AS
BEGIN
    RETURN @Price * 1.2;
END;
GO

-- Inline table-valued: a "view with parameters"
CREATE OR ALTER FUNCTION dbo.OrdersForCustomer (@CustomerId INT)
RETURNS TABLE
AS
RETURN
    SELECT OrderId, OrderDate, Total
    FROM dbo.Orders
    WHERE CustomerId = @CustomerId;
GO

SELECT Name, dbo.PriceWithVat(Price) AS Gross FROM dbo.Products;   -- schema prefix required
SELECT * FROM dbo.OrdersForCustomer(7) WHERE Total > 50;
SELECT c.Name, o.Total
FROM dbo.Customers AS c
CROSS APPLY dbo.OrdersForCustomer(c.CustomerId) AS o;            -- one call per customer
```

Functions **can't** change data, use `TRY…CATCH` or call procedures, and must be **deterministic** to be used in indexed computed columns.

## Stored procedure vs function vs view

| | Stored procedure | Function | View |
|---|---|---|---|
| Called with | `EXEC` | Inside a query (`SELECT dbo.fn(...)`) | `SELECT ... FROM dbo.View` |
| Parameters | Input + OUTPUT | Input only | None |
| Modify data | ✅ | ❌ | Via updatable views only |
| Transactions / TRY…CATCH | ✅ | ❌ | ❌ |
| Use in a JOIN / WHERE | ❌ | ✅ | ✅ |
| Returns | Result sets, OUTPUT values, return code | A value or a table | A virtual table |

## Calling from applications

From .NET use EF Core `FromSql` / `ExecuteSql`, Dapper with `CommandType.StoredProcedure`, or ADO.NET `SqlCommand` — see [Calling Stored Procedures](/notes/dotnet-api/calling-stored-procedures) in the .NET notes.

## Quick recap

- `CREATE OR ALTER PROCEDURE`, `SET NOCOUNT ON`, call with `EXEC` and named parameters.
- Return data via result sets, `OUTPUT` parameters (`OUTPUT` in the call too) and `RETURN` codes.
- `SET XACT_ABORT ON` + `TRY…CATCH` + transactions; `THROW` to raise and re-raise.
- Table-valued parameters for lists; `sp_executesql` + `QUOTENAME` for safe dynamic SQL.
- `GRANT EXECUTE` for least-privilege security; watch for parameter sniffing.
- Functions are used inside queries and can't modify data; inline TVFs are fast "views with parameters".
