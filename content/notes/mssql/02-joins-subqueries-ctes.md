# Joins, Subqueries, CTEs & Window Functions

> **Remember:** `INNER JOIN` keeps only matches; `LEFT JOIN` keeps **all** rows from the left and fills NULLs where the right has no match.

## Join types

```text
Customers (A)        Orders (B)
```

| Join | Returns |
|---|---|
| `INNER JOIN` | Rows with a match in **both** |
| `LEFT [OUTER] JOIN` | All of A + matches from B (NULLs if none) |
| `RIGHT [OUTER] JOIN` | All of B + matches from A |
| `FULL [OUTER] JOIN` | All rows from both, matched where possible |
| `CROSS JOIN` | Every combination (A × B rows) |
| Self join | A table joined to itself (e.g. employee → manager) |

```sql
-- Customers and their orders (customers with no orders excluded)
SELECT c.Name, o.OrderId
FROM dbo.Customers c
INNER JOIN dbo.Orders o ON o.CustomerId = c.CustomerId;

-- Customers with NO orders
SELECT c.Name
FROM dbo.Customers c
LEFT JOIN dbo.Orders o ON o.CustomerId = c.CustomerId
WHERE o.OrderId IS NULL;

-- Self join
SELECT e.Name AS Employee, m.Name AS Manager
FROM dbo.Employees e
LEFT JOIN dbo.Employees m ON m.EmployeeId = e.ManagerId;
```

> **Gotcha:** Putting a condition on the right table in `WHERE` turns a `LEFT JOIN` into an inner join (NULL rows fail the filter). Put it in the `ON` clause instead.

## Per-row joins with `APPLY`

`CROSS APPLY` / `OUTER APPLY` run a table expression **per row** — like a join to a function or "top N per group":

```sql
SELECT c.Name, lastOrder.OrderDate
FROM dbo.Customers c
OUTER APPLY (
    SELECT TOP (1) o.OrderDate
    FROM dbo.Orders o
    WHERE o.CustomerId = c.CustomerId
    ORDER BY o.OrderDate DESC
) AS lastOrder;
```

## Subqueries

```sql
-- Scalar subquery
SELECT Name, Price, (SELECT AVG(Price) FROM dbo.Products) AS AvgPrice FROM dbo.Products;

-- IN
SELECT * FROM dbo.Customers WHERE CustomerId IN (SELECT CustomerId FROM dbo.Orders);

-- EXISTS (often faster, stops at first match, NULL-safe)
SELECT * FROM dbo.Customers c
WHERE EXISTS (SELECT 1 FROM dbo.Orders o WHERE o.CustomerId = c.CustomerId);
```

A **correlated subquery** references the outer query (like the `EXISTS` above) and conceptually runs per outer row.

> **Gotcha:** `NOT IN (subquery)` returns **no rows** if the subquery contains a NULL. Prefer `NOT EXISTS`.

## Set operators

| Operator | Result |
|---|---|
| `UNION` | Combined rows, duplicates removed (extra sort/work) |
| `UNION ALL` | Combined rows, keeps duplicates (faster) |
| `INTERSECT` | Rows in both |
| `EXCEPT` | Rows in the first but not the second |

Columns must match in number and compatible types.

## CTEs (Common Table Expressions)

```sql
WITH CustomerTotals AS (
    SELECT CustomerId, SUM(Total) AS Spent
    FROM dbo.Orders
    GROUP BY CustomerId
)
SELECT c.Name, ct.Spent
FROM CustomerTotals ct
JOIN dbo.Customers c ON c.CustomerId = ct.CustomerId
WHERE ct.Spent > 1000;
```

CTEs make queries readable. They exist only for the next statement.

### Recursive CTE (hierarchies)

```sql
WITH OrgChart AS (
    SELECT EmployeeId, Name, ManagerId, 0 AS Level
    FROM dbo.Employees WHERE ManagerId IS NULL          -- anchor
    UNION ALL
    SELECT e.EmployeeId, e.Name, e.ManagerId, oc.Level + 1
    FROM dbo.Employees e
    JOIN OrgChart oc ON e.ManagerId = oc.EmployeeId     -- recursive part
)
SELECT * FROM OrgChart OPTION (MAXRECURSION 100);
```

## Window functions

Calculate across related rows **without collapsing them** (unlike GROUP BY).

```sql
SELECT
    OrderId, CustomerId, Total,
    ROW_NUMBER() OVER (PARTITION BY CustomerId ORDER BY OrderDate DESC) AS rn,
    SUM(Total)   OVER (PARTITION BY CustomerId) AS CustomerTotal,
    SUM(Total)   OVER (ORDER BY OrderDate ROWS UNBOUNDED PRECEDING) AS RunningTotal,
    LAG(Total)   OVER (PARTITION BY CustomerId ORDER BY OrderDate) AS PreviousTotal
FROM dbo.Orders;
```

| Function | Ties behaviour (values 10, 20, 20, 30) |
|---|---|
| `ROW_NUMBER()` | 1, 2, 3, 4 — always unique |
| `RANK()` | 1, 2, 2, 4 — gaps after ties |
| `DENSE_RANK()` | 1, 2, 2, 3 — no gaps |
| `NTILE(4)` | Splits into 4 buckets |

`LAG`/`LEAD` read previous/next rows; `FIRST_VALUE`/`LAST_VALUE` read the window's edges.

### Top N per group

```sql
WITH ranked AS (
    SELECT *, ROW_NUMBER() OVER (PARTITION BY CategoryId ORDER BY Price DESC) AS rn
    FROM dbo.Products
)
SELECT * FROM ranked WHERE rn <= 3;
```

## Quick recap

- INNER = matches only; LEFT = all left rows; filter right-table columns in `ON`.
- `EXISTS`/`NOT EXISTS` over `IN`/`NOT IN` (NULL trap).
- `UNION ALL` unless you need de-duplication.
- CTEs for readability and recursion.
- Window functions: `ROW_NUMBER`, `RANK`, `DENSE_RANK`, `LAG`/`LEAD`, running totals.
