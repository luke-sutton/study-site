# CTEs & Window Functions

> **Remember:** A **CTE** (`WITH name AS (…)`) names a subquery so a complex query reads top to bottom. **Window functions** (`… OVER (PARTITION BY … ORDER BY …)`) calculate across related rows **without collapsing them**: rankings, running totals and previous/next values.

## Common Table Expressions

```sql
WITH customer_totals AS (
    SELECT customer_id, sum(total) AS spent
    FROM orders
    GROUP BY customer_id
)
SELECT c.name, ct.spent
FROM customer_totals AS ct
JOIN customers AS c ON c.id = ct.customer_id
WHERE ct.spent > 1000;
```

- A CTE exists only for the **one statement** that follows it.
- Chain several with commas; later ones can use earlier ones.
- Since Postgres 12, simple CTEs are **inlined** into the main query, so they're no slower than subqueries. `AS MATERIALIZED` forces one to be computed once.

### Data-changing CTEs

Postgres lets a CTE contain `INSERT`, `UPDATE` or `DELETE … RETURNING`, so you can move rows in one statement:

```sql
WITH moved AS (
    DELETE FROM orders WHERE created_at < '2020-01-01'
    RETURNING *
)
INSERT INTO orders_archive SELECT * FROM moved;
```

## Recursive CTEs for hierarchies

```sql
WITH RECURSIVE org_chart AS (
    SELECT id, name, manager_id, 0 AS level
    FROM employees
    WHERE manager_id IS NULL                           -- anchor: the boss
    UNION ALL
    SELECT e.id, e.name, e.manager_id, oc.level + 1
    FROM employees AS e
    JOIN org_chart AS oc ON e.manager_id = oc.id       -- recursive part
)
SELECT * FROM org_chart ORDER BY level, name;
```

Postgres needs the word `RECURSIVE`. There's no default depth limit, so make sure the recursion ends.

## Window functions

`GROUP BY` returns one row per group. A window function keeps **every row** and adds a calculated value:

```sql
SELECT id, customer_id, created_at, total,
       sum(total)   OVER (PARTITION BY customer_id)                        AS customer_total,
       row_number() OVER (PARTITION BY customer_id ORDER BY created_at)    AS order_number,
       sum(total)   OVER (PARTITION BY customer_id ORDER BY created_at
                          ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) AS running_total,
       lag(total)   OVER (PARTITION BY customer_id ORDER BY created_at)    AS previous_total
FROM orders;
```

| Part of `OVER (…)` | Meaning |
|---|---|
| `PARTITION BY` | Split rows into groups (rows stay) |
| `ORDER BY` | Order inside each partition |
| `ROWS BETWEEN …` | The **frame**: which nearby rows to include |

A named window avoids repetition: `… OVER w … WINDOW w AS (PARTITION BY customer_id ORDER BY created_at)`.

### Ranking functions

| Function | Values 10, 20, 20, 30 |
|---|---|
| `row_number()` | 1, 2, 3, 4 (always unique) |
| `rank()` | 1, 2, 2, 4 (gaps after ties) |
| `dense_rank()` | 1, 2, 2, 3 (no gaps) |
| `ntile(2)` | 1, 1, 2, 2 (buckets) |

### Offset and value functions

| Function | Returns |
|---|---|
| `lag(col, n, default)` | Value `n` rows **before** |
| `lead(col, n, default)` | Value `n` rows **after** |
| `first_value(col)` / `last_value(col)` | First/last in the frame |

```sql
SELECT month, sales,
       sales - lag(sales) OVER (ORDER BY month) AS change_from_last_month
FROM monthly_sales;
```

## Top N per group

```sql
WITH ranked AS (
    SELECT *,
           row_number() OVER (PARTITION BY category_id ORDER BY price DESC) AS rn
    FROM products
)
SELECT * FROM ranked WHERE rn <= 3;      -- 3 most expensive products per category
```

Window functions run at the `SELECT` step, so you can't filter on them in `WHERE` directly. Hence the CTE. For **top 1** per group, `DISTINCT ON` is a shorter Postgres alternative.

## Removing duplicates

```sql
DELETE FROM customers
WHERE id IN (
    SELECT id FROM (
        SELECT id, row_number() OVER (PARTITION BY email ORDER BY id) AS rn
        FROM customers
    ) AS t
    WHERE rn > 1
);
```

## Quick recap

- `WITH name AS (…)` for readable queries; `WITH RECURSIVE` for hierarchies.
- CTEs can contain `INSERT`/`UPDATE`/`DELETE … RETURNING`.
- `OVER (PARTITION BY … ORDER BY …)` calculates without collapsing rows.
- `row_number` / `rank` / `dense_rank` differ on ties; `lag`/`lead` read neighbours.
- Top N per group: `row_number()` in a CTE, then filter (or `DISTINCT ON` for top 1).
