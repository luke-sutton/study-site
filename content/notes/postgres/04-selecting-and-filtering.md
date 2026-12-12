# Selecting & Filtering Rows

> **Remember:** `SELECT` columns `FROM` a table, filter with `WHERE`, sort with `ORDER BY`, limit with `LIMIT`/`OFFSET`. Without `ORDER BY` the row order is **not guaranteed**. Test for missing values with `IS NULL`, and use `ILIKE` for case-insensitive matching.

## Choosing columns with `SELECT`

```sql
SELECT name, price FROM products;                  -- chosen columns
SELECT * FROM products;                            -- every column (fine for exploring)
SELECT name, price * 1.2 AS price_with_vat         -- calculated column with an alias
FROM products AS p;                                -- table alias
```

## Filtering rows with `WHERE`

```sql
SELECT name, price
FROM products
WHERE price > 10
  AND is_active;          -- a BOOLEAN column can be used directly
```

| Operator | Meaning | Example |
|---|---|---|
| `=`, `<>` (or `!=`) | Equal, not equal | `status = 'paid'` |
| `<`, `<=`, `>`, `>=` | Comparisons | `price >= 5` |
| `AND`, `OR`, `NOT` | Combine conditions | `a AND (b OR c)` |
| `IN (…)` | Matches any value in a list | `category_id IN (1, 2, 3)` |
| `BETWEEN a AND b` | Inclusive range | `price BETWEEN 5 AND 10` |
| `LIKE` / `ILIKE` | Pattern match (case-sensitive / insensitive) | `name ILIKE 'pro%'` |
| `IS NULL`, `IS NOT NULL` | Missing / present | `discontinued_at IS NULL` |
| `IS DISTINCT FROM` | "Not equal", treating `NULL` as a value | `a IS DISTINCT FROM b` |

> **Gotcha:** `AND` binds tighter than `OR`. `WHERE a OR b AND c` means `a OR (b AND c)`. Add brackets.

### Patterns

| Pattern | Matches |
|---|---|
| `'Pro%'` | Starts with "Pro" (`%` = any number of characters) |
| `'%pen'` | Ends with "pen" |
| `'%ink%'` | Contains "ink" |
| `'_at'` | Three characters ending "at" (`_` = exactly one) |
| `~ '^[BC]at$'` | Regular expression (`~*` for case-insensitive) |

> **Gotcha:** `LIKE` is **case-sensitive** in Postgres. `name LIKE 'pen%'` won't match `'Pen'`. Use `ILIKE`, or compare `lower(name)`.

### Dates in a `WHERE`

```sql
-- All of March 2025: >= start and < the day after the end
WHERE created_at >= '2025-03-01' AND created_at < '2025-04-01'

-- The last 7 days
WHERE created_at >= now() - INTERVAL '7 days'
```

## Handling `NULL`

`NULL` means **unknown**, so `NULL = NULL` is unknown, not true. `WHERE` keeps only rows where the condition is **true**.

```sql
SELECT * FROM customers WHERE phone = NULL;     -- ❌ always returns nothing
SELECT * FROM customers WHERE phone IS NULL;    -- ✅
SELECT * FROM customers WHERE phone <> '123';   -- also skips rows where phone is NULL!

SELECT name, COALESCE(mobile, phone, 'none') AS contact   -- first non-NULL value
FROM customers;
```

## Removing duplicates with `DISTINCT`

```sql
SELECT DISTINCT city FROM customers;
SELECT DISTINCT city, country FROM customers;

-- Postgres extra: the first row for each customer (here, the latest order)
SELECT DISTINCT ON (customer_id) customer_id, id, created_at
FROM orders
ORDER BY customer_id, created_at DESC;
```

## Sorting with `ORDER BY`

```sql
SELECT name, price
FROM products
ORDER BY price DESC, name;            -- ASC is the default

SELECT * FROM products ORDER BY discontinued_at DESC NULLS LAST;
```

- `NULL`s sort **last** in ascending order and **first** in descending order. Override with `NULLS FIRST` / `NULLS LAST`.
- You can sort by an alias from the `SELECT`.

## Limiting and paging rows

```sql
SELECT name, price FROM products ORDER BY price DESC LIMIT 5;       -- 5 most expensive

SELECT name, price FROM products ORDER BY id LIMIT 20 OFFSET 40;    -- page 3 (20 per page)

SELECT name FROM products ORDER BY id FETCH FIRST 5 ROWS ONLY;      -- the SQL-standard form
```

> **Tip:** `OFFSET` still reads and throws away the skipped rows, so deep pages get slow. **Keyset paging** stays fast: `WHERE id > $last_seen_id ORDER BY id LIMIT 20`.

## Quick recap

- `SELECT cols FROM table WHERE … ORDER BY … LIMIT …`; alias with `AS`.
- `AND`/`OR` (use brackets), `IN`, `BETWEEN`, `LIKE` (case-sensitive), `ILIKE`, `~` regex.
- `IS NULL` / `IS NOT NULL`; `COALESCE` for fallbacks; `IS DISTINCT FROM` for NULL-safe comparison.
- `DISTINCT`, and `DISTINCT ON` for the first row per group.
- `NULLS FIRST/LAST`; `LIMIT`/`OFFSET` or keyset paging.
