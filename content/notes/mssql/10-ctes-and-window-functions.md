# CTEs & Window Functions

> **Remember:** A **CTE** (`WITH name AS (…)`) names a subquery so a complex query reads top to bottom. **Window functions** (`… OVER (PARTITION BY … ORDER BY …)`) calculate across related rows **without collapsing them**: rankings, running totals and previous/next values.

## Common Table Expressions

```sql
WITH CustomerTotals AS (
    SELECT CustomerId, SUM(Total) AS Spent
    FROM dbo.Orders
    GROUP BY CustomerId
)
SELECT c.Name, ct.Spent
FROM CustomerTotals AS ct
JOIN dbo.Customers AS c ON c.CustomerId = ct.CustomerId
WHERE ct.Spent > 1000;
```

- A CTE exists only for the **one statement** that follows it.
- Separate several CTEs with commas. Later ones can use earlier ones:

```sql
WITH Paid AS (
    SELECT * FROM dbo.Orders WHERE Status = 'Paid'
),
Totals AS (
    SELECT CustomerId, SUM(Total) AS Spent FROM Paid GROUP BY CustomerId
)
SELECT * FROM Totals WHERE Spent > 500;
```

> **Gotcha:** The statement **before** a `WITH` must end with `;`. That's why you sometimes see `;WITH`.

## Recursive CTEs for hierarchies

A recursive CTE has an **anchor** (starting rows) `UNION ALL` a **recursive part** that joins back to the CTE:

```sql
WITH OrgChart AS (
    SELECT EmployeeId, Name, ManagerId, 0 AS Level
    FROM dbo.Employees
    WHERE ManagerId IS NULL                              -- anchor: the boss
    UNION ALL
    SELECT e.EmployeeId, e.Name, e.ManagerId, oc.Level + 1
    FROM dbo.Employees AS e
    JOIN OrgChart AS oc ON e.ManagerId = oc.EmployeeId   -- recursive part
)
SELECT * FROM OrgChart
OPTION (MAXRECURSION 100);                               -- default limit is 100 levels
```

Recursive CTEs also generate series:

```sql
WITH Numbers AS (SELECT 1 AS n UNION ALL SELECT n + 1 FROM Numbers WHERE n < 10)
SELECT n FROM Numbers;
```

(SQL Server 2022 also has `GENERATE_SERIES(1, 10)`.)

## Window functions

`GROUP BY` returns one row per group. A window function keeps **every row** and adds a calculated value:

```sql
SELECT OrderId, CustomerId, OrderDate, Total,
       SUM(Total)   OVER (PARTITION BY CustomerId)                       AS CustomerTotal,
       ROW_NUMBER() OVER (PARTITION BY CustomerId ORDER BY OrderDate)    AS OrderNumber,
       SUM(Total)   OVER (PARTITION BY CustomerId ORDER BY OrderDate
                          ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS RunningTotal,
       LAG(Total)   OVER (PARTITION BY CustomerId ORDER BY OrderDate)    AS PreviousTotal
FROM dbo.Orders;
```

| Part of `OVER (…)` | Meaning |
|---|---|
| `PARTITION BY` | Split rows into groups (like `GROUP BY`, but rows stay) |
| `ORDER BY` | Order rows inside each partition |
| `ROWS BETWEEN …` | The **frame**: which rows around the current one to include |

> **Gotcha:** With `ORDER BY` but no frame, the default is `RANGE … CURRENT ROW`, which includes **ties** and is slower. Write `ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW` for running totals.

### Ranking functions

| Function | Values 10, 20, 20, 30 |
|---|---|
| `ROW_NUMBER()` | 1, 2, 3, 4 (always unique) |
| `RANK()` | 1, 2, 2, 4 (gaps after ties) |
| `DENSE_RANK()` | 1, 2, 2, 3 (no gaps) |
| `NTILE(2)` | 1, 1, 2, 2 (split into buckets) |

### Offset and value functions

| Function | Returns |
|---|---|
| `LAG(col, n, default)` | Value `n` rows **before** |
| `LEAD(col, n, default)` | Value `n` rows **after** |
| `FIRST_VALUE(col)` / `LAST_VALUE(col)` | First/last value in the frame |

```sql
-- Month-on-month change
SELECT Month, Sales,
       Sales - LAG(Sales) OVER (ORDER BY Month) AS ChangeFromLastMonth
FROM dbo.MonthlySales;
```

## Top N per group

A very common interview question. Number the rows per group, then filter:

```sql
WITH Ranked AS (
    SELECT *,
           ROW_NUMBER() OVER (PARTITION BY CategoryId ORDER BY Price DESC) AS rn
    FROM dbo.Products
)
SELECT * FROM Ranked WHERE rn <= 3;      -- 3 most expensive products per category
```

You can't put a window function in `WHERE` directly (it runs at the `SELECT` step), hence the CTE.

## Removing duplicates

```sql
WITH Dupes AS (
    SELECT *, ROW_NUMBER() OVER (PARTITION BY Email ORDER BY CustomerId) AS rn
    FROM dbo.Customers
)
DELETE FROM Dupes WHERE rn > 1;          -- keep the first row per email
```

## Quick recap

- `WITH name AS (…)` for readable, step-by-step queries; recursive CTEs walk hierarchies.
- `OVER (PARTITION BY … ORDER BY …)` calculates without collapsing rows.
- `ROW_NUMBER` / `RANK` / `DENSE_RANK` differ on ties; `LAG`/`LEAD` read neighbours.
- Use an explicit `ROWS` frame for running totals.
- Top N per group and de-duplication: `ROW_NUMBER()` in a CTE, then filter.
