# Aggregates & Grouping

> **Remember:** Aggregates (`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`) turn many rows into one value. `GROUP BY` gives you one result row per group. `WHERE` filters **rows before** grouping; `HAVING` filters **groups after**.

## Aggregate functions

```sql
SELECT COUNT(*)          AS Products,       -- counts rows
       COUNT(Discount)   AS WithDiscount,   -- counts non-NULL values
       COUNT(DISTINCT CategoryId) AS Categories,
       SUM(Stock)        AS UnitsInStock,
       AVG(Price)        AS AvgPrice,
       MIN(Price)        AS Cheapest,
       MAX(Price)        AS Dearest
FROM dbo.Products;
```

- Aggregates **ignore `NULL`s** (apart from `COUNT(*)`).
- `AVG` of an `INT` column returns an `INT`. Use `AVG(CAST(Qty AS DECIMAL(10, 2)))` for decimals.
- `SUM` over no rows returns `NULL`, not `0`. Wrap it: `COALESCE(SUM(Total), 0)`.

## One row per group with `GROUP BY`

```sql
SELECT CategoryId,
       COUNT(*)   AS ProductCount,
       AVG(Price) AS AvgPrice
FROM dbo.Products
GROUP BY CategoryId;
```

Every column in the `SELECT` must either be in the `GROUP BY` or inside an aggregate. `SELECT CategoryId, Name, COUNT(*) … GROUP BY CategoryId` fails: which `Name` would it show?

You can group by several columns or by an expression:

```sql
SELECT YEAR(OrderDate) AS OrderYear, MONTH(OrderDate) AS OrderMonth, SUM(Total) AS Sales
FROM dbo.Orders
GROUP BY YEAR(OrderDate), MONTH(OrderDate)
ORDER BY OrderYear, OrderMonth;
```

## Filtering groups with `HAVING`

```sql
SELECT CustomerId, COUNT(*) AS Orders, SUM(Total) AS Spent
FROM dbo.Orders
WHERE Status = 'Paid'          -- rows: only paid orders are counted
GROUP BY CustomerId
HAVING COUNT(*) >= 5           -- groups: only customers with 5+ paid orders
ORDER BY Spent DESC;
```

## Conditional aggregates

Count or sum only some rows by putting a `CASE` inside the aggregate:

```sql
SELECT CustomerId,
       COUNT(*) AS AllOrders,
       SUM(CASE WHEN Status = 'Paid' THEN 1 ELSE 0 END)     AS PaidOrders,
       SUM(CASE WHEN Status = 'Paid' THEN Total ELSE 0 END) AS PaidValue
FROM dbo.Orders
GROUP BY CustomerId;
```

## Joining text with `STRING_AGG`

```sql
SELECT CategoryId,
       STRING_AGG(Name, ', ') WITHIN GROUP (ORDER BY Name) AS ProductNames
FROM dbo.Products
GROUP BY CategoryId;
```

## Subtotals with `ROLLUP`

```sql
SELECT CategoryId, SUM(Stock) AS Units
FROM dbo.Products
GROUP BY ROLLUP (CategoryId);    -- extra row with CategoryId = NULL holds the grand total
```

`CUBE` and `GROUPING SETS` produce other combinations of subtotals.

## The logical processing order

SQL is **written** in one order but **evaluated** in another:

| Step | Clause | What it does |
|---|---|---|
| 1 | `FROM` / `JOIN` | Pick and combine tables |
| 2 | `WHERE` | Filter **rows** |
| 3 | `GROUP BY` | Group rows |
| 4 | `HAVING` | Filter **groups** |
| 5 | `SELECT` | Choose columns, compute expressions and aliases |
| 6 | `DISTINCT` | Remove duplicates |
| 7 | `ORDER BY` | Sort |
| 8 | `TOP` / `OFFSET-FETCH` | Limit rows |

> **Gotcha:** That's why a `SELECT` alias **can't** be used in `WHERE`, `GROUP BY` or `HAVING` (it doesn't exist yet), but **can** be used in `ORDER BY`.

## Quick recap

- `COUNT(*)` counts rows; `COUNT(col)` counts non-NULLs; aggregates skip NULLs.
- `GROUP BY` → one row per group; non-aggregated columns must be grouped.
- `WHERE` filters rows before grouping; `HAVING` filters groups after.
- `SUM(CASE WHEN … THEN … END)` for conditional totals; `STRING_AGG` joins text.
- Order of evaluation: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → TOP.
