# Subqueries & Set Operators

> **Remember:** A **subquery** is a query inside another query. It can return one value, a list or a whole table. Prefer `EXISTS` / `NOT EXISTS` for "is there a matching row?" checks. **Set operators** (`UNION`, `INTERSECT`, `EXCEPT`) stack the results of two queries.

## A single value: scalar subqueries

```sql
SELECT Name, Price,
       Price - (SELECT AVG(Price) FROM dbo.Products) AS DiffFromAverage
FROM dbo.Products
WHERE Price > (SELECT AVG(Price) FROM dbo.Products);
```

A scalar subquery must return **one row and one column**. If it returns more, you get an error.

## A list of values with `IN`

```sql
SELECT Name
FROM dbo.Customers
WHERE CustomerId IN (SELECT CustomerId FROM dbo.Orders WHERE Total > 100);
```

## Checking for matches with `EXISTS`

```sql
-- Customers with at least one order
SELECT c.Name
FROM dbo.Customers AS c
WHERE EXISTS (SELECT 1 FROM dbo.Orders AS o WHERE o.CustomerId = c.CustomerId);

-- Customers with no orders
SELECT c.Name
FROM dbo.Customers AS c
WHERE NOT EXISTS (SELECT 1 FROM dbo.Orders AS o WHERE o.CustomerId = c.CustomerId);
```

`EXISTS` stops at the first match and only cares whether a row exists, so `SELECT 1` is the usual style.

> **Gotcha:** `NOT IN (subquery)` returns **no rows at all** if the subquery returns a `NULL`, because `x NOT IN (1, NULL)` is unknown. Use `NOT EXISTS` instead.

## Correlated subqueries

A **correlated** subquery refers to the outer query (like `o.CustomerId = c.CustomerId` above). Conceptually it runs once per outer row:

```sql
-- Each product's price compared with its category's average
SELECT p.Name, p.Price,
       (SELECT AVG(p2.Price) FROM dbo.Products AS p2 WHERE p2.CategoryId = p.CategoryId) AS CategoryAvg
FROM dbo.Products AS p;
```

The optimiser often rewrites these as joins, but a window function is usually clearer: `AVG(Price) OVER (PARTITION BY CategoryId)` (see [CTEs & Window Functions](/notes/mssql/ctes-and-window-functions)).

## A whole table: derived tables

A subquery in `FROM` acts like a temporary table. It needs an alias:

```sql
SELECT t.CustomerId, t.Spent
FROM (
    SELECT CustomerId, SUM(Total) AS Spent
    FROM dbo.Orders
    GROUP BY CustomerId
) AS t
WHERE t.Spent > 1000;
```

A CTE (`WITH t AS (…)`) does the same thing and is easier to read.

## Comparing with every row: `ANY` and `ALL`

```sql
SELECT Name FROM dbo.Products
WHERE Price > ALL (SELECT Price FROM dbo.Products WHERE CategoryId = 3);  -- dearer than every item in category 3
```

These are rare. `MAX`/`MIN` subqueries usually read better.

## Set operators

| Operator | Result |
|---|---|
| `UNION` | Rows from both queries, **duplicates removed** (extra sort/work) |
| `UNION ALL` | Rows from both queries, **duplicates kept** (faster) |
| `INTERSECT` | Rows that appear in both |
| `EXCEPT` | Rows in the first query but not the second |

```sql
SELECT Email FROM dbo.Customers
UNION
SELECT Email FROM dbo.NewsletterSubscribers;     -- everyone to contact, once each

SELECT ProductId FROM dbo.Products
EXCEPT
SELECT ProductId FROM dbo.OrderLines;            -- products never ordered
```

Rules:

- Each query must return the **same number of columns** with compatible types.
- Column names come from the **first** query.
- `ORDER BY` goes once, at the very end.

> **Tip:** Use `UNION ALL` unless you really need duplicates removed. It skips the de-duplication step.

## Quick recap

- Scalar subqueries return one value; `IN` takes a list; `FROM (…) AS t` is a derived table.
- `EXISTS`/`NOT EXISTS` for match checks; avoid `NOT IN` with subqueries that may contain `NULL`.
- Correlated subqueries reference the outer row; window functions are often clearer.
- `UNION` de-duplicates, `UNION ALL` doesn't; `INTERSECT` and `EXCEPT` compare results.
