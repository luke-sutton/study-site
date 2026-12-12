# Subqueries & Set Operators

> **Remember:** A **subquery** is a query inside another query. It can return one value, a list or a whole table. Prefer `EXISTS` / `NOT EXISTS` for "is there a matching row?". **Set operators** (`UNION`, `INTERSECT`, `EXCEPT`) stack the results of two queries.

## A single value: scalar subqueries

```sql
SELECT name, price,
       price - (SELECT avg(price) FROM products) AS diff_from_average
FROM products
WHERE price > (SELECT avg(price) FROM products);
```

A scalar subquery must return **at most one row and one column**. With no rows it gives `NULL`; with more than one row it's an error.

## A list of values with `IN` and `ANY`

```sql
SELECT name FROM customers
WHERE id IN (SELECT customer_id FROM orders WHERE total > 100);

-- = ANY works with subqueries and with arrays
SELECT name FROM customers WHERE id = ANY (ARRAY[1, 5, 9]);
```

`= ANY($1)` with an array parameter is the usual way to pass a list of IDs from an app.

## Checking for matches with `EXISTS`

```sql
-- Customers with at least one order
SELECT c.name FROM customers AS c
WHERE EXISTS (SELECT 1 FROM orders AS o WHERE o.customer_id = c.id);

-- Customers with no orders
SELECT c.name FROM customers AS c
WHERE NOT EXISTS (SELECT 1 FROM orders AS o WHERE o.customer_id = c.id);
```

> **Gotcha:** `NOT IN (subquery)` returns **no rows at all** if the subquery returns a `NULL`, because `x NOT IN (1, NULL)` is unknown. Use `NOT EXISTS`.

## Correlated subqueries

A **correlated** subquery refers to the outer row, so conceptually it runs once per row:

```sql
SELECT p.name, p.price,
       (SELECT avg(p2.price) FROM products AS p2 WHERE p2.category_id = p.category_id) AS category_avg
FROM products AS p;
```

A window function is usually clearer and faster: `avg(price) OVER (PARTITION BY category_id)` (see [CTEs & Window Functions](/notes/postgres/ctes-and-window-functions)).

## A whole table: derived tables

```sql
SELECT t.customer_id, t.spent
FROM (
    SELECT customer_id, sum(total) AS spent
    FROM orders
    GROUP BY customer_id
) AS t
WHERE t.spent > 1000;
```

A CTE (`WITH t AS (…)`) does the same and reads better.

## Set operators

| Operator | Result |
|---|---|
| `UNION` | Rows from both queries, **duplicates removed** |
| `UNION ALL` | Rows from both queries, **duplicates kept** (faster) |
| `INTERSECT` | Rows in both |
| `EXCEPT` | Rows in the first but not the second |

```sql
SELECT email FROM customers
UNION
SELECT email FROM newsletter_subscribers;    -- everyone to contact, once each

SELECT id FROM products
EXCEPT
SELECT product_id FROM order_lines;          -- products never ordered
```

- Same number of columns, compatible types; column names come from the first query.
- `ORDER BY` and `LIMIT` go once, at the end.

> **Tip:** Use `UNION ALL` unless you really need duplicates removed.

## Quick recap

- Scalar subqueries return one value; `IN`/`= ANY` take a list or array; `FROM (…) AS t` is a derived table.
- `EXISTS` / `NOT EXISTS` for match checks; avoid `NOT IN` with possible `NULL`s.
- Correlated subqueries reference the outer row; window functions are often clearer.
- `UNION` de-duplicates, `UNION ALL` doesn't; `INTERSECT`, `EXCEPT` compare results.
