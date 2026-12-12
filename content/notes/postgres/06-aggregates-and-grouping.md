# Aggregates & Grouping

> **Remember:** Aggregates (`count`, `sum`, `avg`, `min`, `max`) turn many rows into one value. `GROUP BY` gives one row per group. `WHERE` filters **rows before** grouping; `HAVING` filters **groups after**. Postgres's `FILTER (WHERE …)` makes conditional totals tidy.

## Aggregate functions

```sql
SELECT count(*)                    AS products,       -- counts rows
       count(discount)             AS with_discount,  -- counts non-NULL values
       count(DISTINCT category_id) AS categories,
       sum(stock)                  AS units_in_stock,
       avg(price)                  AS avg_price,
       min(price)                  AS cheapest,
       max(price)                  AS dearest
FROM products;
```

- Aggregates **ignore `NULL`s** (apart from `count(*)`).
- `count(*)` returns a `BIGINT`; `avg` of integers returns a `NUMERIC` (so `3.5` is kept).
- `sum` over no rows returns `NULL`, not `0`. Wrap it: `COALESCE(sum(total), 0)`.

## One row per group with `GROUP BY`

```sql
SELECT category_id,
       count(*)   AS product_count,
       avg(price) AS avg_price
FROM products
GROUP BY category_id;
```

Every column in the `SELECT` must be in the `GROUP BY` or inside an aggregate. The exception: if you group by a table's **primary key**, you can select that table's other columns.

```sql
SELECT date_trunc('month', created_at) AS month, sum(total) AS sales
FROM orders
GROUP BY 1                -- "the first SELECT column"; handy but less clear
ORDER BY 1;
```

## Filtering groups with `HAVING`

```sql
SELECT customer_id, count(*) AS orders, sum(total) AS spent
FROM orders
WHERE status = 'paid'          -- rows: only paid orders count
GROUP BY customer_id
HAVING count(*) >= 5           -- groups: only customers with 5+ paid orders
ORDER BY spent DESC;
```

## Conditional aggregates with `FILTER`

```sql
SELECT customer_id,
       count(*)                                  AS all_orders,
       count(*)   FILTER (WHERE status = 'paid') AS paid_orders,
       sum(total) FILTER (WHERE status = 'paid') AS paid_value
FROM orders
GROUP BY customer_id;
```

`FILTER` is standard SQL; other databases need `sum(CASE WHEN … THEN … END)`, which also works here.

## Collecting values

```sql
SELECT category_id,
       string_agg(name, ', ' ORDER BY name) AS product_names,   -- text
       array_agg(id ORDER BY id)           AS product_ids,      -- an array
       jsonb_agg(jsonb_build_object('id', id, 'name', name)) AS products_json
FROM products
GROUP BY category_id;
```

Other handy aggregates: `bool_and` / `bool_or` (all / any true), and `percentile_cont(0.5) WITHIN GROUP (ORDER BY price)` for the median.

## Subtotals with `ROLLUP`

```sql
SELECT category_id, sum(stock) AS units
FROM products
GROUP BY ROLLUP (category_id);   -- extra row with category_id NULL holds the grand total
```

`CUBE` and `GROUPING SETS` produce other combinations.

## The logical processing order

| Step | Clause | What it does |
|---|---|---|
| 1 | `FROM` / `JOIN` | Pick and combine tables |
| 2 | `WHERE` | Filter **rows** |
| 3 | `GROUP BY` | Group rows |
| 4 | `HAVING` | Filter **groups** |
| 5 | `SELECT` | Choose columns, compute expressions and aliases |
| 6 | `DISTINCT` | Remove duplicates |
| 7 | `ORDER BY` | Sort |
| 8 | `LIMIT` / `OFFSET` | Limit rows |

> **Gotcha:** That's why a `SELECT` alias **can't** be used in `WHERE` or `HAVING`, but **can** be used in `ORDER BY`. (Postgres also lets you use output aliases in `GROUP BY`, which is non-standard.)

## Quick recap

- `count(*)` counts rows; `count(col)` counts non-NULLs; aggregates skip NULLs.
- `GROUP BY` → one row per group; `WHERE` before, `HAVING` after.
- `FILTER (WHERE …)` for conditional aggregates.
- `string_agg`, `array_agg`, `jsonb_agg` collect values; `ROLLUP` adds subtotals.
- Order of evaluation: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT.
