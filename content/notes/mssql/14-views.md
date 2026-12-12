# Views

> **Remember:** A **view** is a saved `SELECT` you can query like a table. It stores **no data** (unless it's an **indexed view**) — the query runs each time. Use views to **simplify** complex joins, **hide** columns or rows for security, and give apps a **stable interface** while tables change underneath.

## Creating and using a view

```sql
CREATE OR ALTER VIEW dbo.ActiveCustomerOrders
AS
SELECT
    c.CustomerId,
    c.Name,
    o.OrderId,
    o.OrderDate,
    o.Total
FROM dbo.Customers AS c
JOIN dbo.Orders AS o ON o.CustomerId = c.CustomerId
WHERE c.IsActive = 1;
GO

SELECT Name, SUM(Total) AS Spent
FROM dbo.ActiveCustomerOrders
WHERE OrderDate >= '2025-01-01'
GROUP BY Name;

DROP VIEW dbo.ActiveCustomerOrders;
```

The optimiser **expands** the view into the outer query, so filters like `OrderDate >= ...` are applied efficiently — a simple view isn't slower than writing the join yourself.

## Why use views?

| Purpose | Example |
|---|---|
| **Simplify** | Hide a 5-table join behind `dbo.OrderSummary` |
| **Security** | Grant `SELECT` on a view that excludes salary or personal columns, without access to the base table |
| **Row filtering** | Only show active rows, or one tenant's rows |
| **Stable interface** | Rename or split tables while the view keeps the old shape for reports and apps |
| **Reuse** | Define business logic (e.g. "active customer") once |

```sql
CREATE VIEW dbo.EmployeeDirectory AS
SELECT EmployeeId, Name, Department, Email     -- no Salary, no NationalInsuranceNumber
FROM dbo.Employees;
GO
GRANT SELECT ON dbo.EmployeeDirectory TO reporting_user;
```

## Rules and restrictions

- `ORDER BY` isn't allowed in a view (unless with `TOP`/`OFFSET`) — sort in the query that **uses** the view.
- Every column needs a **name** (alias calculated columns).
- No parameters — use an **inline table-valued function** for a "parameterised view".
- Avoid `SELECT *` in views: the column list is fixed when the view is created, so later table changes can break or confuse it. `sp_refreshview` updates the metadata.

## Updatable views

You can `INSERT`, `UPDATE` or `DELETE` through a view when the change affects **one base table** and the columns map directly (no aggregates, `DISTINCT`, `GROUP BY` or calculated columns).

```sql
UPDATE dbo.EmployeeDirectory SET Email = 'ann@new.com' WHERE EmployeeId = 7;
```

## Keeping rows inside the view (`WITH CHECK OPTION`)

Stops changes made through the view from producing rows the view itself would hide:

```sql
CREATE OR ALTER VIEW dbo.LondonCustomers
AS
SELECT CustomerId, Name, City FROM dbo.Customers WHERE City = 'London'
WITH CHECK OPTION;
GO

UPDATE dbo.LondonCustomers SET City = 'Leeds' WHERE CustomerId = 3;   -- ❌ fails: the row would leave the view
```

For complex views, an `INSTEAD OF` trigger can define how inserts/updates should be applied.

## Protecting the view's tables (`SCHEMABINDING`)

```sql
CREATE OR ALTER VIEW dbo.ProductPrices
WITH SCHEMABINDING                       -- requires two-part names and no SELECT *
AS
SELECT ProductId, Name, Price FROM dbo.Products;
```

The underlying table **can't be changed in a way that breaks the view** (e.g. dropping `Price`) until the view is changed or dropped. Required for indexed views.

## Indexed (materialised) views

Adding a **unique clustered index** to a view stores its results on disk, and SQL Server keeps them up to date automatically — great for expensive aggregations that are read often.

```sql
CREATE OR ALTER VIEW dbo.SalesByProduct
WITH SCHEMABINDING
AS
SELECT ProductId,
       SUM(Quantity) AS UnitsSold,
       COUNT_BIG(*) AS OrderLines            -- COUNT_BIG(*) is required with GROUP BY
FROM dbo.OrderItems
GROUP BY ProductId;
GO

CREATE UNIQUE CLUSTERED INDEX IX_SalesByProduct ON dbo.SalesByProduct (ProductId);
```

| Pros | Cons |
|---|---|
| Very fast reads of pre-computed results | Every insert/update/delete on the base tables also updates the view — slower writes |
| Can be used by the optimiser even for queries that don't mention the view (Enterprise edition) | Many restrictions: `SCHEMABINDING`, deterministic expressions, no outer joins, `COUNT_BIG(*)`… |

In Standard edition, query the indexed view with `WITH (NOEXPAND)` to make sure its index is used.

## Views vs other options

| | View | CTE | Inline table-valued function | Temp table | Stored procedure |
|---|---|---|---|---|---|
| Saved in the database | ✅ | ❌ (one statement) | ✅ | ❌ (session) | ✅ |
| Parameters | ❌ | ❌ | ✅ | — | ✅ |
| Usable in JOIN / FROM | ✅ | ✅ | ✅ | ✅ | ❌ |
| Stores data | Only if indexed | ❌ | ❌ | ✅ | ❌ |
| Modify data | Updatable views | ❌ | ❌ | ✅ | ✅ |

## System views

SQL Server describes itself through views too:

```sql
SELECT * FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_NAME = 'Orders';   -- ANSI-standard
SELECT name, create_date FROM sys.views;
SELECT * FROM sys.dm_exec_requests;                                     -- dynamic management views
```

## Quick recap

- A view is a saved SELECT; it stores no data unless indexed.
- Use for simplification, security (hide columns/rows) and stable interfaces.
- No ORDER BY or parameters (use an inline TVF); avoid `SELECT *`.
- Updatable when mapping to one table; `WITH CHECK OPTION` keeps rows inside the view.
- `SCHEMABINDING` protects dependencies; indexed views materialise expensive aggregations.
