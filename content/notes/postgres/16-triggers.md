# Triggers

> **Remember:** A trigger runs a **trigger function** automatically when rows are inserted, updated or deleted. Postgres triggers can fire **for each row** (with `NEW` and `OLD`) or **once per statement**, and `BEFORE`, `AFTER` or `INSTEAD OF` the change. Use them sparingly: they hide logic.

## Two parts: function + trigger

```sql
-- 1. A function that RETURNS trigger
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;               -- the (modified) row to write
END;
$$;

-- 2. The trigger that calls it
CREATE TRIGGER trg_orders_updated_at
BEFORE UPDATE ON orders
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();
```

One function can be reused by triggers on many tables.

## Timing and level

| | `BEFORE` | `AFTER` | `INSTEAD OF` |
|---|---|---|---|
| Runs | Before the row is written | After the change | Instead of the change (views only) |
| Can change the row | ✅ (modify `NEW`) | ❌ | — |
| Can skip the row | ✅ (`RETURN NULL`) | ❌ | — |
| Typical use | Defaults, normalising values, validation | Auditing, syncing other tables | Writable views |

- `FOR EACH ROW` runs once per affected row, with `NEW` (new row) and `OLD` (previous row).
- `FOR EACH STATEMENT` (the default) runs once per statement. Use `REFERENCING NEW TABLE AS new_rows` to see all changed rows at once.

| Variable | Holds |
|---|---|
| `NEW` | New row (`INSERT`, `UPDATE`) |
| `OLD` | Old row (`UPDATE`, `DELETE`) |
| `TG_OP` | `'INSERT'`, `'UPDATE'`, `'DELETE'` or `'TRUNCATE'` |
| `TG_TABLE_NAME` | The table that fired it |

## An audit trigger

```sql
CREATE TABLE price_audit (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    product_id BIGINT NOT NULL,
    old_price  NUMERIC(10,2),
    new_price  NUMERIC(10,2),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    changed_by TEXT NOT NULL DEFAULT current_user
);

CREATE OR REPLACE FUNCTION audit_price_change()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO price_audit (product_id, old_price, new_price)
    VALUES (NEW.id, OLD.price, NEW.price);
    RETURN NULL;              -- return value is ignored for AFTER triggers
END;
$$;

CREATE TRIGGER trg_products_price_audit
AFTER UPDATE OF price ON products
FOR EACH ROW
WHEN (OLD.price IS DISTINCT FROM NEW.price)     -- only real changes
EXECUTE FUNCTION audit_price_change();
```

`UPDATE OF price` and `WHEN (…)` stop the trigger running when it has nothing to do.

## Stopping a change

```sql
CREATE OR REPLACE FUNCTION prevent_paid_delete()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
    IF OLD.status = 'paid' THEN
        RAISE EXCEPTION 'Paid order % cannot be deleted', OLD.id;
    END IF;
    RETURN OLD;
END;
$$;

CREATE TRIGGER trg_orders_no_paid_delete
BEFORE DELETE ON orders
FOR EACH ROW EXECUTE FUNCTION prevent_paid_delete();
```

Raising an exception aborts the statement (and the transaction). A `CHECK` or foreign key is simpler when it can express the rule.

## Managing triggers

```sql
ALTER TABLE orders DISABLE TRIGGER trg_orders_updated_at;
ALTER TABLE orders ENABLE TRIGGER trg_orders_updated_at;
DROP TRIGGER trg_orders_updated_at ON orders;
```

`\d orders` in psql lists a table's triggers.

## Pros and cons

| Pros | Cons |
|---|---|
| Runs no matter which app changes the data | Hidden: easy to forget they exist |
| Good for `updated_at`, auditing, cross-table rules | Row triggers slow bulk writes |
| Same transaction as the change | Can cascade into other triggers; harder to test |

Alternatives: constraints, generated columns, logic in the app, and **logical replication** or `LISTEN`/`NOTIFY` to tell other systems about changes.

## Quick recap

- A trigger = a function `RETURNS trigger` + `CREATE TRIGGER … EXECUTE FUNCTION`.
- `BEFORE` can modify `NEW` or skip the row; `AFTER` for auditing; `INSTEAD OF` for views.
- `FOR EACH ROW` gives `NEW`/`OLD`; statement triggers can use transition tables.
- `UPDATE OF col` and `WHEN (…)` limit when it fires; `RAISE EXCEPTION` stops the change.
