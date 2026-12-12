# Joins

> **Remember:** A join combines rows from two tables using a matching condition. `INNER JOIN` keeps only rows that match on **both** sides. `LEFT JOIN` keeps **every** row from the left table and fills `NULL`s where the right side has no match. `LATERAL` runs a subquery once per row.

## Why joins exist

Related data lives in separate tables (see [Keys, Relationships & Normalisation](/notes/postgres/keys-relationships-normalisation)). A join puts it back together:

```text
customers               orders
id | name               id | customer_id | total
1  | Ann                10 | 1           | 20.00
2  | Ben                11 | 1           | 35.00
3  | Cat                12 | 2           | 15.00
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
SELECT c.name, o.id AS order_id, o.total
FROM customers AS c
INNER JOIN orders AS o ON o.customer_id = c.id;
```

Ann appears twice, Ben once. **Cat doesn't appear** because she has no orders. `JOIN` on its own means `INNER JOIN`.

When both tables use the same column name, `USING` is shorter: `JOIN order_lines USING (order_id)`.

## Keeping every row with `LEFT JOIN`

```sql
SELECT c.name, o.id AS order_id, o.total
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.id;
```

Cat now appears with `order_id` and `total` as `NULL`.

### Finding rows with no match

```sql
SELECT c.name
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.id
WHERE o.id IS NULL;          -- customers who have never ordered
```

> **Gotcha:** A filter on the right table in `WHERE` turns a `LEFT JOIN` back into an inner join, because the `NULL` rows fail it. Put it in `ON` instead: `LEFT JOIN orders o ON o.customer_id = c.id AND o.status = 'paid'`.

## Joining more than two tables

```sql
SELECT c.name, o.id AS order_id, p.name AS product, ol.quantity
FROM customers   AS c
JOIN orders      AS o  ON o.customer_id = c.id
JOIN order_lines AS ol ON ol.order_id   = o.id
JOIN products    AS p  ON p.id          = ol.product_id
WHERE o.created_at >= '2025-01-01';
```

## Joining a table to itself

```sql
SELECT e.name AS employee, m.name AS manager
FROM employees AS e
LEFT JOIN employees AS m ON m.id = e.manager_id;
```

## Every combination with `CROSS JOIN`

```sql
SELECT s.size, c.colour
FROM sizes AS s
CROSS JOIN colours AS c;     -- 3 sizes × 4 colours = 12 rows
```

## Joins with grouping

```sql
SELECT c.id, c.name, count(o.id) AS orders, COALESCE(sum(o.total), 0) AS spent
FROM customers AS c
LEFT JOIN orders AS o ON o.customer_id = c.id
GROUP BY c.id;          -- grouping by the primary key lets us select c.name
```

`count(o.id)` counts 0 for Cat; `count(*)` would count her `NULL` row as 1.

> **Gotcha:** Joining to two "many" tables at once (orders **and** reviews) multiplies rows, so sums come out too big. Aggregate each in a subquery or CTE first, then join.

## Per-row subqueries with `LATERAL`

A `LATERAL` subquery can refer to columns from tables before it, so it runs **once per row**. That's ideal for "latest N per row":

```sql
SELECT c.name, latest.created_at, latest.total
FROM customers AS c
LEFT JOIN LATERAL (
    SELECT o.created_at, o.total
    FROM orders AS o
    WHERE o.customer_id = c.id
    ORDER BY o.created_at DESC
    LIMIT 1
) AS latest ON true;
```

`CROSS JOIN LATERAL` drops customers with no result; `LEFT JOIN LATERAL … ON true` keeps them. (SQL Server calls these `CROSS APPLY` / `OUTER APPLY`.)

## Quick recap

- `INNER JOIN` = matches only; `LEFT JOIN` = all left rows + `NULL`s; `USING (col)` for same-named columns.
- Anti-join: `LEFT JOIN … WHERE right.id IS NULL` (or `NOT EXISTS`).
- Right-table conditions of a `LEFT JOIN` go in `ON`.
- Self joins use two aliases; `CROSS JOIN` gives every combination.
- `LATERAL` for per-row subqueries like "latest order per customer".
