# Stored Procedures & Functions

> **Remember:** Postgres **functions** return a value or a set of rows and are called inside queries (`SELECT my_func()`). **Procedures** (`CALL my_proc()`) return nothing but can `COMMIT` inside. Write simple ones in plain `SQL` and logic-heavy ones in **PL/pgSQL**. The body goes between `$$ … $$`.

## A simple SQL function

```sql
CREATE OR REPLACE FUNCTION customer_total(p_customer_id BIGINT)
RETURNS NUMERIC
LANGUAGE sql
STABLE
AS $$
    SELECT COALESCE(sum(total), 0) FROM orders WHERE customer_id = p_customer_id;
$$;

SELECT name, customer_total(id) FROM customers;
```

- `$$ … $$` is **dollar quoting**: the body is a string, but you don't need to escape quotes inside it.
- Prefix parameters (`p_`) so they don't clash with column names.

## Functions that return rows

```sql
CREATE OR REPLACE FUNCTION orders_for_customer(p_customer_id BIGINT)
RETURNS TABLE (id BIGINT, created_at TIMESTAMPTZ, total NUMERIC)
LANGUAGE sql
STABLE
AS $$
    SELECT o.id, o.created_at, o.total
    FROM orders AS o
    WHERE o.customer_id = p_customer_id;
$$;

SELECT * FROM orders_for_customer(7) WHERE total > 50;
```

`RETURNS SETOF orders` returns whole rows of an existing table type.

## PL/pgSQL: variables, IF and errors

```sql
CREATE OR REPLACE FUNCTION apply_discount(p_order_id BIGINT, p_pct NUMERIC)
RETURNS NUMERIC
LANGUAGE plpgsql
AS $$
DECLARE
    v_total NUMERIC;
BEGIN
    IF p_pct <= 0 OR p_pct >= 100 THEN
        RAISE EXCEPTION 'Discount must be between 0 and 100, got %', p_pct;
    END IF;

    SELECT total INTO v_total FROM orders WHERE id = p_order_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Order % not found', p_order_id;
    END IF;

    UPDATE orders SET total = v_total * (1 - p_pct / 100)
    WHERE id = p_order_id
    RETURNING total INTO v_total;

    RETURN v_total;
END;
$$;

SELECT apply_discount(10, 15);
```

| PL/pgSQL feature | Syntax |
|---|---|
| Variables | `DECLARE v_count INTEGER := 0;` |
| Assign from a query | `SELECT … INTO v_x FROM …;` |
| Conditions | `IF … THEN … ELSIF … ELSE … END IF;` |
| Loops | `FOR r IN SELECT … LOOP … END LOOP;`, `WHILE … LOOP` |
| Did the last statement find rows? | `FOUND` |
| Raise errors / messages | `RAISE EXCEPTION '…%', value;` / `RAISE NOTICE` |
| Catch errors | `BEGIN … EXCEPTION WHEN unique_violation THEN … END;` |
| Dynamic SQL | `EXECUTE format('SELECT … FROM %I WHERE id = $1', tbl) USING p_id;` |

> **Warning:** In dynamic SQL, use `format()` with `%I` for identifiers and `%L` for literals, or pass values with `USING`. Never concatenate user input.

### When `SELECT … INTO` finds no row

If the query finds **no row**, `SELECT … INTO` doesn't raise an error: it sets the variable to `NULL` and carries on. Without a check, `NULL` then flows through the rest of the function (`v_total * 0.9` is `NULL` too). Check `FOUND` straight afterwards, as in the example above, or add `STRICT`, which raises an error when there are zero rows (or more than one):

```sql
SELECT total INTO STRICT v_total FROM orders WHERE id = p_order_id;
-- no matching order → ERROR: query returned no rows
```

If the query returns several rows, plain `INTO` quietly keeps the first one.

## Volatility

Tell the planner how the function behaves:

| Volatility | Meaning | Example |
|---|---|---|
| `IMMUTABLE` | Same inputs → same result, forever | `lower()`, maths; required for expression indexes |
| `STABLE` | Same result within one statement; reads but doesn't change data | Lookups |
| `VOLATILE` (default) | Can change each call or modify data | `random()`, `now()`-dependent writes |

## Procedures

```sql
CREATE OR REPLACE PROCEDURE archive_old_orders(p_before DATE)
LANGUAGE plpgsql
AS $$
BEGIN
    LOOP
        WITH batch AS (
            DELETE FROM orders
            WHERE id IN (SELECT id FROM orders WHERE created_at < p_before LIMIT 10000)
            RETURNING *
        )
        INSERT INTO orders_archive SELECT * FROM batch;

        EXIT WHEN NOT FOUND;
        COMMIT;                                   -- only procedures can commit inside
    END LOOP;
END;
$$;

CALL archive_old_orders('2020-01-01');
```

## Function vs procedure

| | Function | Procedure |
|---|---|---|
| Called with | Inside a query: `SELECT f()` | `CALL p()` |
| Returns | A value, a row or a set of rows | Nothing (or `INOUT` parameters) |
| `COMMIT` / `ROLLBACK` inside | ❌ | ✅ |
| Use in `WHERE`, `JOIN`, indexes | ✅ | ❌ |

## Pros and cons of logic in the database

| Pros | Cons |
|---|---|
| Fewer round trips; data rules in one place | Logic split between app and database |
| Can grant `EXECUTE` without table access (`SECURITY DEFINER`) | Harder to test, debug and version |
| Close to the data for bulk work | Ties you to Postgres |

Keep functions in migrations in source control, like any schema change.

## Quick recap

- `CREATE OR REPLACE FUNCTION … RETURNS … LANGUAGE sql|plpgsql AS $$ … $$`.
- `RETURNS TABLE (…)` / `SETOF` for row-returning functions used in `FROM`.
- PL/pgSQL: `DECLARE`, `IF`, loops, `FOUND`, `RAISE EXCEPTION`, `EXCEPTION WHEN`.
- `SELECT … INTO` with no row sets the variable to `NULL`: check `FOUND` or use `INTO STRICT`.
- Mark volatility (`IMMUTABLE`/`STABLE`/`VOLATILE`).
- Procedures use `CALL` and can `COMMIT` inside; functions can't.
