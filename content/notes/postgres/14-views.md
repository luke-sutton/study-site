# Views

> **Remember:** A **view** is a saved `SELECT` you can query like a table. It stores no data, so the query runs each time. A **materialised view** stores its results and must be **refreshed**. Use views to simplify joins, hide columns or rows, and give apps a stable interface.

## Creating and using a view

```sql
CREATE OR REPLACE VIEW active_customer_orders AS
SELECT c.id AS customer_id, c.name, o.id AS order_id, o.created_at, o.total
FROM customers AS c
JOIN orders AS o ON o.customer_id = c.id
WHERE c.deleted_at IS NULL;

SELECT name, sum(total) AS spent
FROM active_customer_orders
WHERE created_at >= '2025-01-01'
GROUP BY name;

DROP VIEW active_customer_orders;
```

The planner **merges** the view into the outer query, so a simple view isn't slower than writing the join yourself.

> **Gotcha:** `CREATE OR REPLACE VIEW` can only **add** columns at the end. To remove or rename columns, `DROP VIEW` and create it again.

## Why use views?

| Purpose | Example |
|---|---|
| **Simplify** | Hide a 5-table join behind `order_summary` |
| **Security** | Expose some columns (no salaries) and grant `SELECT` on the view only |
| **Row filtering** | Only live rows, or one tenant's rows |
| **Stable interface** | Restructure tables while the view keeps the old shape |
| **Reuse** | Define "active customer" once |

```sql
CREATE VIEW employee_directory AS
SELECT id, name, department, email FROM employees;    -- no salary column

GRANT SELECT ON employee_directory TO reporting;
```

For row-level security, add `WITH (security_barrier)` so clever functions in a query can't peek at hidden rows. For per-user rules, see Row-Level Security in [Security & Operations](/notes/postgres/security-and-operations).

## Updatable views

A simple view over **one table** (no aggregates, `DISTINCT`, `GROUP BY`, `UNION` or joins) is automatically updatable:

```sql
UPDATE employee_directory SET email = 'ann@new.com' WHERE id = 7;
```

`WITH CHECK OPTION` stops changes that would make a row disappear from the view:

```sql
CREATE VIEW london_customers AS
SELECT id, name, city FROM customers WHERE city = 'London'
WITH CHECK OPTION;

UPDATE london_customers SET city = 'Leeds' WHERE id = 3;   -- ❌ error: row would leave the view
```

Complex views can be made writable with an `INSTEAD OF` trigger.

## Materialised views

A **materialised view** runs its query once and stores the result, like a cached table. It's ideal for expensive reports read often but needed only periodically:

```sql
CREATE MATERIALIZED VIEW monthly_sales AS
SELECT date_trunc('month', created_at) AS month, sum(total) AS sales
FROM orders
GROUP BY 1;

CREATE UNIQUE INDEX ON monthly_sales (month);

REFRESH MATERIALIZED VIEW monthly_sales;                 -- blocks readers while it runs
REFRESH MATERIALIZED VIEW CONCURRENTLY monthly_sales;    -- doesn't block readers; needs a unique index
```

| | View | Materialised view |
|---|---|---|
| Stores data | No | Yes |
| Always up to date | Yes | Only after `REFRESH` |
| Can be indexed | No | Yes |
| Read speed | Same as the underlying query | Fast |

Schedule refreshes with a cron job or the `pg_cron` extension.

## Views vs other options

| | View | CTE | Function returning a table | Materialised view |
|---|---|---|---|---|
| Saved in the database | ✅ | ❌ (one statement) | ✅ | ✅ |
| Parameters | ❌ | ❌ | ✅ | ❌ |
| Stores data | ❌ | ❌ | ❌ | ✅ |

## System catalogue views

```sql
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';   -- standard
SELECT * FROM pg_stat_activity;          -- current connections and queries
SELECT * FROM pg_stat_user_tables;       -- row counts, dead rows, last vacuum
```

## Quick recap

- A view is a saved `SELECT`; no data stored; merged into your query.
- Use for simplification, security (grant on the view) and stable interfaces.
- Single-table views are updatable; `WITH CHECK OPTION` keeps rows inside.
- Materialised views store results; `REFRESH … CONCURRENTLY` needs a unique index.
