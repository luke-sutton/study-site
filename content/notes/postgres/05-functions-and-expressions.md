# Built-in Functions & Expressions

> **Remember:** Built-in functions transform values inside a query: `CASE` for if/else, `::type` or `CAST` to change types, `||` to join text, `now()`/`date_trunc`/`INTERVAL` for dates, and `COALESCE`/`NULLIF` for `NULL`s.

## If/else with `CASE`

```sql
SELECT name,
       CASE
           WHEN price < 10  THEN 'budget'
           WHEN price < 100 THEN 'standard'
           ELSE 'premium'
       END AS tier
FROM products;

-- "Simple" CASE compares one value
SELECT CASE status WHEN 'p' THEN 'paid' WHEN 's' THEN 'shipped' ELSE 'other' END
FROM orders;
```

The first matching `WHEN` wins. With no `ELSE`, unmatched rows get `NULL`.

## Changing types with casts

```sql
SELECT CAST('42' AS INTEGER);     -- standard SQL
SELECT '42'::integer;             -- Postgres shorthand
SELECT '2025-03-14'::date + 7;    -- 2025-03-21
SELECT 7 / 2, 7 / 2.0, 7::numeric / 2;   -- 3, 3.5000000000000000, 3.5000000000000000
SELECT round(7::numeric / 2, 2);  -- 3.50
```

A failed cast is an **error** (`'abc'::integer`). Validate input before casting, or use a regex check such as `value ~ '^\d+$'`.

## String functions

| Function | Example | Result |
|---|---|---|
| `length(s)` | `length('Hello')` | `5` |
| `upper`, `lower`, `initcap` | `initcap('ann smith')` | `'Ann Smith'` |
| `trim`, `ltrim`, `rtrim` | `trim('  hi  ')` | `'hi'` |
| `left`, `right` | `left('Hello', 2)` | `'He'` |
| `substring(s from x for n)` | `substring('Hello' from 2 for 3)` | `'ell'` (1-based) |
| `position(x in s)` / `strpos(s, x)` | `strpos('Hello', 'l')` | `3` (0 if not found) |
| `replace(s, a, b)` | `replace('a-b', '-', '+')` | `'a+b'` |
| `\|\|` | `'a' \|\| 'b'` | `'ab'` (`NULL` if either side is `NULL`) |
| `concat(a, b, …)` | `concat('a', NULL, 'b')` | `'ab'` (skips `NULL`s) |
| `concat_ws(sep, …)` | `concat_ws(', ', 'a', 'b')` | `'a, b'` |
| `split_part(s, sep, n)` | `split_part('a,b,c', ',', 2)` | `'b'` |
| `string_agg(col, sep)` | Rows → `'a, b, c'` | An aggregate |
| `format(fmt, …)` | `format('%s has %s', 'Ann', 3)` | `'Ann has 3'` |
| `regexp_replace(s, pattern, repl)` | `regexp_replace('a1b2', '\d', '', 'g')` | `'ab'` |

## Date and time functions

```sql
SELECT now();                                     -- current moment (TIMESTAMPTZ), fixed for the transaction
SELECT current_date;                              -- today's DATE
SELECT now() - INTERVAL '7 days';                 -- a week ago
SELECT '2025-03-01'::date + INTERVAL '1 month';   -- 2025-04-01 00:00:00
SELECT date_trunc('month', now());                -- start of this month
SELECT extract(year FROM now()), extract(dow FROM now());   -- year; day of week (0 = Sunday)
SELECT age('2025-03-14', '1990-06-01');           -- 34 years 9 mons 13 days
SELECT '2025-03-08'::date - '2025-03-01'::date;   -- 7 (whole days, an integer)
SELECT to_char(now(), 'DD Mon YYYY HH24:MI');     -- formatted text
SELECT now() AT TIME ZONE 'Europe/London';        -- local wall-clock time in London
```

> **Tip:** `now()` returns the same value for the whole transaction. Use `clock_timestamp()` if you need the time to keep moving.

## Number functions

| Function | Example | Result |
|---|---|---|
| `round(n, d)` | `round(2.567, 2)` | `2.57` |
| `ceil`, `floor` | `ceil(2.1)` | `3` |
| `abs` | `abs(-5)` | `5` |
| `power`, `sqrt` | `power(2, 10)` | `1024` |
| `%` / `mod` | `10 % 3` | `1` |
| `greatest`, `least` | `greatest(3, 7, 5)` | `7` |
| `random()` | | A float from 0 up to 1 |

## `NULL` functions

| Function | Does |
|---|---|
| `COALESCE(a, b, c…)` | First non-`NULL` argument |
| `NULLIF(a, b)` | `NULL` if `a = b`, else `a` |

```sql
SELECT total / NULLIF(quantity, 0) FROM order_lines;   -- avoids divide-by-zero errors
```

## Generating rows with `generate_series`

```sql
SELECT generate_series(1, 5);                                         -- 1..5
SELECT d::date FROM generate_series('2025-03-01'::date, '2025-03-07', INTERVAL '1 day') AS d;
```

Handy for filling gaps in reports, for example a row for every day even when there were no orders.

## Quick recap

- `CASE WHEN … THEN … ELSE … END` for conditional values.
- `::type` or `CAST`; integer division truncates; a failed cast is an error.
- Strings: `||`, `concat`, `length`, `substring` (1-based), `split_part`, `string_agg`, regex functions.
- Dates: `now()`, `current_date`, `INTERVAL`, `date_trunc`, `extract`, `to_char`, `AT TIME ZONE`.
- `COALESCE`, `NULLIF`; `generate_series` makes rows of numbers or dates.
