# Inserting, Updating & Deleting

> **Remember:** `INSERT` adds rows, `UPDATE` changes them, `DELETE` removes them. **Always write the `WHERE` first** on `UPDATE` and `DELETE`. Add `RETURNING` to get back the rows you changed, and `ON CONFLICT` for upserts.

## Adding rows with `INSERT`

```sql
-- One row; list the columns
INSERT INTO products (sku, name, price)
VALUES ('PEN-1', 'Blue pen', 1.50);

-- Several rows at once
INSERT INTO products (sku, name, price)
VALUES ('PAD-1', 'Notepad', 3.00),
       ('INK-1', 'Ink refill', 4.25);

-- Rows copied from a query
INSERT INTO product_archive (id, name, price)
SELECT id, name, price FROM products WHERE NOT is_active;
```

- Columns you leave out get their `DEFAULT` (or `NULL`).
- `CREATE TABLE new_table AS SELECT …` creates a new table from a query.
- For bulk loading, `COPY products FROM '/path/file.csv' WITH (FORMAT csv, HEADER)` (or `\copy` in psql) is much faster than many `INSERT`s.

## Getting rows back with `RETURNING`

```sql
INSERT INTO orders (customer_id, total)
VALUES (7, 49.99)
RETURNING id, created_at;

UPDATE products SET price = price * 1.1 WHERE id = 3 RETURNING id, price;
DELETE FROM sessions WHERE expires_at < now() RETURNING id;
```

`RETURNING` saves a second query to find generated IDs or defaults.

## Changing rows with `UPDATE`

```sql
UPDATE products
SET price = price * 1.10,
    is_active = true
WHERE category_id = 2;

-- Update using values from another table
UPDATE products AS p
SET stock = p.stock + d.quantity
FROM deliveries AS d
WHERE d.product_id = p.id
  AND d.delivered_on = current_date;
```

> **Warning:** `UPDATE products SET price = 0;` with no `WHERE` changes **every** row. Run the matching `SELECT … WHERE …` first to check which rows you'll hit.

`psql` prints the number of affected rows, for example `UPDATE 3`.

### When several rows match in `UPDATE … FROM`

Each target row is updated **once**, even if the `FROM` table has several matching rows. Postgres uses just one of them (you can't tell which), so the others are silently ignored. If product 1 has stock 10 and two deliveries of 5 and 3, the update above gives 15 or 13, not 18.

Combine the matches first, so there's one row per target:

```sql
UPDATE products AS p
SET stock = p.stock + d.total
FROM (
    SELECT product_id, SUM(quantity) AS total
    FROM deliveries
    GROUP BY product_id
) AS d
WHERE d.product_id = p.id;   -- stock is now 18
```

## Removing rows with `DELETE`

```sql
DELETE FROM products WHERE id = 42;

-- Delete using another table
DELETE FROM orders AS o
USING customers AS c
WHERE c.id = o.customer_id
  AND c.is_test_account;
```

### `DELETE` vs `TRUNCATE` vs `DROP`

| | `DELETE` | `TRUNCATE` | `DROP TABLE` |
|---|---|---|---|
| Removes | Chosen rows | All rows | The whole table |
| `WHERE`? | Yes | No | — |
| Row triggers fire? | Yes | No | — |
| Speed on big tables | Slow (and leaves dead rows for `VACUUM`) | Instant | Instant |
| Resets identity | No | With `RESTART IDENTITY` | — |
| Can be rolled back | Yes | **Yes** (in Postgres) | **Yes** (in Postgres) |

## Upserts with `ON CONFLICT`

Insert a row, or do something else if it would break a unique constraint:

```sql
-- Add stock, or increase it if the SKU already exists
INSERT INTO stock (sku, qty) VALUES ('PEN-1', 10)
ON CONFLICT (sku) DO UPDATE SET qty = stock.qty + EXCLUDED.qty;

-- Ignore duplicates
INSERT INTO tags (name) VALUES ('sale')
ON CONFLICT DO NOTHING;
```

- `EXCLUDED` is the row you tried to insert.
- The conflict target (`(sku)`) must have a unique index or constraint.
- It's safe under concurrent load. `MERGE` (Postgres 15+) is also available for more complex syncs.

## Soft deletes

Instead of deleting, many apps record when a row was removed:

```sql
UPDATE customers SET deleted_at = now() WHERE id = 7;
SELECT * FROM customers WHERE deleted_at IS NULL;   -- "live" customers
```

## Doing it safely

```sql
BEGIN;
DELETE FROM orders WHERE created_at < '2020-01-01';   -- psql shows: DELETE 1832
-- Number looks right? COMMIT. Otherwise:
ROLLBACK;
```

## Quick recap

- `INSERT INTO t (cols) VALUES (…)`, multi-row `VALUES`, `INSERT … SELECT`; `COPY` for bulk loads.
- `UPDATE … FROM` and `DELETE … USING` join to other tables.
- `UPDATE … FROM` applies only one matching row per target: aggregate the source first.
- `RETURNING` gives back generated IDs and changed rows.
- `ON CONFLICT … DO UPDATE` / `DO NOTHING` for upserts; `EXCLUDED` = the new row.
- `TRUNCATE` is instant and, like all DDL in Postgres, can be rolled back.
