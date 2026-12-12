# Joins

> **Remember:** A join combines rows from two tables using a matching condition. `INNER JOIN` keeps only rows that match on **both** sides. `LEFT JOIN` keeps **every** row from the left table and fills `NULL`s where the right side has no match.

## Why joins exist

Related data lives in separate tables (see [Keys, Relationships & Normalisation](/notes/mssql/keys-relationships-normalisation)). A join puts it back together for a query:

```text
Customers                    Orders
CustomerId | Name            OrderId | CustomerId | Total
1          | Ann             10      | 1          | 20.00
2          | Ben             11      | 1          | 35.00
3          | Cat             12      | 2          | 15.00
```

## Join types

| Join | Returns |
|---|---|
| `INNER JOIN` | Rows with a match in **both** tables |
| `LEFT [OUTER] JOIN` | All rows from the left + matches from the right (`NULL`s if none) |
| `RIGHT [OUTER] JOIN` | All rows from the right + matches from the left |
| `FULL [OUTER] JOIN` | All rows from both, matched where possible |
| `CROSS JOIN` | Every combination (rows in A × rows in B) |

## Matching rows only with `INNER JOIN`

```sql
SELECT c.Name, o.OrderId, o.Total
FROM dbo.Customers AS c
INNER JOIN dbo.Orders AS o ON o.CustomerId = c.CustomerId;
```

Result: Ann twice (orders 10 and 11), Ben once. **Cat doesn't appear** because she has no orders. `JOIN` on its own means `INNER JOIN`.

## Keeping every row with `LEFT JOIN`

```sql
SELECT c.Name, o.OrderId, o.Total
FROM dbo.Customers AS c
LEFT JOIN dbo.Orders AS o ON o.CustomerId = c.CustomerId;
```

Cat now appears with `OrderId` and `Total` as `NULL`.

### Finding rows with no match

```sql
-- Customers who have never ordered
SELECT c.Name
FROM dbo.Customers AS c
LEFT JOIN dbo.Orders AS o ON o.CustomerId = c.CustomerId
WHERE o.OrderId IS NULL;
```

This is an **anti-join**. `NOT EXISTS` does the same job (see [Subqueries & Set Operators](/notes/mssql/subqueries-and-set-operators)).

> **Gotcha:** A filter on the right table in `WHERE` turns a `LEFT JOIN` back into an inner join, because the `NULL` rows fail it. Put that condition in the `ON` clause instead:
>
> `LEFT JOIN dbo.Orders o ON o.CustomerId = c.CustomerId AND o.Status = 'Paid'`

## Joining more than two tables

```sql
SELECT c.Name, o.OrderId, p.Name AS Product, ol.Quantity
FROM dbo.Customers  AS c
JOIN dbo.Orders     AS o  ON o.CustomerId = c.CustomerId
JOIN dbo.OrderLines AS ol ON ol.OrderId   = o.OrderId
JOIN dbo.Products   AS p  ON p.ProductId  = ol.ProductId
WHERE o.OrderDate >= '2025-01-01';
```

## Joining a table to itself

A **self join** uses the same table twice with different aliases, for example employees and their managers:

```sql
SELECT e.Name AS Employee, m.Name AS Manager
FROM dbo.Employees AS e
LEFT JOIN dbo.Employees AS m ON m.EmployeeId = e.ManagerId;
```

## Every combination with `CROSS JOIN`

```sql
SELECT s.Size, c.Colour
FROM dbo.Sizes AS s
CROSS JOIN dbo.Colours AS c;     -- 3 sizes × 4 colours = 12 rows
```

## Joins with grouping

```sql
SELECT c.Name, COUNT(o.OrderId) AS Orders, COALESCE(SUM(o.Total), 0) AS Spent
FROM dbo.Customers AS c
LEFT JOIN dbo.Orders AS o ON o.CustomerId = c.CustomerId
GROUP BY c.CustomerId, c.Name;
```

`COUNT(o.OrderId)` counts 0 for Cat. `COUNT(*)` would count her `NULL` row as 1.

> **Gotcha:** Joining to two "many" tables at once (orders **and** reviews) multiplies rows, so sums come out too big. Aggregate each one in a subquery or CTE first, then join.

## Per-row joins with `APPLY`

`CROSS APPLY` / `OUTER APPLY` run a subquery **once per row** of the left table. They're good for "latest N per row":

```sql
SELECT c.Name, last.OrderDate, last.Total
FROM dbo.Customers AS c
OUTER APPLY (
    SELECT TOP (1) o.OrderDate, o.Total
    FROM dbo.Orders AS o
    WHERE o.CustomerId = c.CustomerId
    ORDER BY o.OrderDate DESC
) AS last;
```

`CROSS APPLY` drops customers with no result (like `INNER`); `OUTER APPLY` keeps them (like `LEFT`).

## Quick recap

- `INNER JOIN` = matches only; `LEFT JOIN` = all left rows + `NULL`s.
- Anti-join: `LEFT JOIN … WHERE right.Id IS NULL` (or `NOT EXISTS`).
- Conditions on the right table of a `LEFT JOIN` go in `ON`, not `WHERE`.
- Self joins use two aliases; `CROSS JOIN` gives every combination.
- `COUNT(right.Id)` with `LEFT JOIN` counts zero correctly; beware row multiplication.
- `CROSS APPLY` / `OUTER APPLY` for per-row subqueries like "latest order".
