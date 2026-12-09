# Data Types, JSONB & Arrays

> **Remember:** Postgres has **rich built-in types**. Use the most specific type: `TIMESTAMPTZ` for moments in time, `NUMERIC` for money, `JSONB` for flexible documents, `UUID` for GUIDs.

## Common types

| Category | Types | Notes |
|---|---|---|
| Integers | `SMALLINT`, `INTEGER`, `BIGINT` | `SERIAL`/`BIGSERIAL` = integer + sequence |
| Exact decimals | `NUMERIC(p, s)` | Money and anything that must be exact |
| Floating | `REAL`, `DOUBLE PRECISION` | Approximate |
| Text | `TEXT`, `VARCHAR(n)`, `CHAR(n)` | `TEXT` is idiomatic; no performance difference |
| Boolean | `BOOLEAN` | `true`, `false`, `NULL` |
| Date/time | `DATE`, `TIME`, `TIMESTAMP`, `TIMESTAMPTZ`, `INTERVAL` | Prefer `TIMESTAMPTZ` |
| IDs | `UUID` | `gen_random_uuid()` |
| JSON | `JSON`, `JSONB` | Prefer `JSONB` |
| Arrays | `INT[]`, `TEXT[]`, … | Any type can be an array |
| Ranges | `INT4RANGE`, `TSTZRANGE`, `DATERANGE` | Bookings, validity periods |
| Network | `INET`, `CIDR`, `MACADDR` | IP addresses |
| Other | `ENUM`, `BYTEA` (binary), `TSVECTOR` (full-text), geometric types | |

## Timestamps

- `TIMESTAMP` (without time zone) — a wall-clock reading, no zone info.
- `TIMESTAMPTZ` — an absolute moment. Stored as UTC, shown in the session's time zone.

```sql
SELECT now();                                   -- timestamptz
SELECT now() - INTERVAL '7 days';
SELECT date_trunc('month', created_at) FROM orders;
SELECT extract(year FROM created_at) FROM orders;
SELECT created_at AT TIME ZONE 'Europe/London' FROM orders;
```

## Enums

```sql
CREATE TYPE order_status AS ENUM ('pending', 'paid', 'shipped', 'cancelled');
ALTER TABLE orders ALTER COLUMN status TYPE order_status USING status::order_status;
```

Enums are compact and validated, but removing values is awkward. A `CHECK` constraint or lookup table is more flexible.

## JSON vs JSONB

| | `JSON` | `JSONB` |
|---|---|---|
| Stored as | Exact text | Decomposed binary |
| Keeps whitespace/key order/duplicate keys | Yes | No |
| Faster to query | No | **Yes** |
| Indexable with GIN | No | **Yes** |

### JSONB operators

```sql
-- preferences = {"theme": "dark", "notify": {"email": true}, "langs": ["en", "fr"]}

SELECT preferences -> 'notify'               FROM customers;  -- JSON object  {"email": true}
SELECT preferences ->> 'theme'               FROM customers;  -- text         dark
SELECT preferences #>> '{notify,email}'      FROM customers;  -- text at path true
SELECT * FROM customers WHERE preferences @> '{"theme": "dark"}';  -- contains
SELECT * FROM customers WHERE preferences ? 'theme';              -- key exists
SELECT * FROM customers WHERE preferences -> 'langs' ? 'fr';      -- array contains string

UPDATE customers SET preferences = jsonb_set(preferences, '{theme}', '"light"');
UPDATE customers SET preferences = preferences || '{"beta": true}';  -- merge
UPDATE customers SET preferences = preferences - 'beta';             -- remove key
```

| Operator | Returns |
|---|---|
| `->` | JSON value (by key or array index) |
| `->>` | **Text** value |
| `#>` / `#>>` | JSON / text at a path |
| `@>` | Left contains right |
| `?`, `?\|`, `?&` | Key exists / any / all |

Useful functions: `jsonb_build_object`, `jsonb_agg`, `jsonb_array_elements`, `jsonb_each`, `to_jsonb`, `jsonb_path_query` (SQL/JSON path).

```sql
-- Build JSON from rows
SELECT c.id, jsonb_agg(jsonb_build_object('id', o.id, 'total', o.total)) AS orders
FROM customers c JOIN orders o ON o.customer_id = c.id
GROUP BY c.id;
```

> **Tip:** JSONB is great for flexible attributes, but don't put everything in JSON. Columns you filter, join or constrain often belong in real columns.

## Arrays

```sql
SELECT * FROM customers WHERE 'vip' = ANY(tags);       -- contains element
SELECT * FROM customers WHERE tags @> ARRAY['vip'];    -- contains (GIN-indexable)
SELECT * FROM customers WHERE tags && ARRAY['vip', 'beta'];  -- overlap
SELECT array_length(tags, 1), tags[1] FROM customers;   -- arrays are 1-indexed!
SELECT unnest(tags) FROM customers;                    -- array → rows
SELECT array_agg(name) FROM customers;                 -- rows → array
UPDATE customers SET tags = array_append(tags, 'new');
```

> **Gotcha:** Postgres arrays are **1-indexed**.

## Ranges

```sql
CREATE TABLE bookings (
    room_id INT,
    during  TSTZRANGE,
    EXCLUDE USING gist (room_id WITH =, during WITH &&)   -- no overlapping bookings per room
);
SELECT * FROM bookings WHERE during @> now();           -- happening now
```

(The exclusion constraint needs the `btree_gist` extension for `room_id WITH =`.)

## Generated columns & sequences

```sql
ALTER TABLE orders ADD COLUMN total_with_vat NUMERIC GENERATED ALWAYS AS (total * 1.2) STORED;

SELECT nextval('orders_id_seq'), currval('orders_id_seq');
```

## Quick recap

- `TIMESTAMPTZ`, `NUMERIC`, `TEXT`, `UUID`, `JSONB` are the go-to types.
- `->` gives JSON, `->>` gives text; `@>` for containment.
- Arrays: `ANY`, `@>`, `&&`, `unnest`, `array_agg` — and they're 1-indexed.
- Ranges + exclusion constraints prevent overlaps.
