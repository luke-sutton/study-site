# Advanced Data Types

> **Remember:** Postgres has types most databases don't: **ranges** (with exclusion constraints that prevent overlaps), **enums**, **domains**, network types and more. A well-chosen type lets the database enforce rules you'd otherwise write in code.

## Ranges

A range stores a start and an end as one value:

| Type | Range of |
|---|---|
| `INT4RANGE`, `INT8RANGE` | Integers |
| `NUMRANGE` | Numerics |
| `DATERANGE` | Dates |
| `TSRANGE`, `TSTZRANGE` | Timestamps |

```sql
SELECT '[2025-03-01, 2025-03-05)'::daterange;    -- [ includes, ) excludes: 1st to 4th
SELECT daterange('2025-03-01', '2025-03-05') @> '2025-03-04'::date;   -- true: contains
SELECT int4range(1, 10) && int4range(5, 20);                          -- true: overlaps
SELECT upper(int4range(1, 10)), lower(int4range(1, 10));             -- 10, 1
```

| Operator | Meaning |
|---|---|
| `@>` | Contains (an element or a range) |
| `&&` | Overlaps |
| `<<`, `>>` | Strictly left of / right of |
| `-\|-` | Adjacent |

> **Tip:** Half-open ranges `[start, end)` are the default and the easiest to work with: one booking can end at 10:00 and the next start at 10:00 without overlapping.

### No double bookings with exclusion constraints

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;     -- lets GiST handle "room_id WITH ="

CREATE TABLE bookings (
    id      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    room_id INT NOT NULL,
    during  TSTZRANGE NOT NULL,
    EXCLUDE USING gist (room_id WITH =, during WITH &&)   -- same room AND overlapping → rejected
);

INSERT INTO bookings (room_id, during) VALUES (1, '[2025-03-14 09:00, 2025-03-14 10:00)');
INSERT INTO bookings (room_id, during) VALUES (1, '[2025-03-14 09:30, 2025-03-14 11:00)');  -- ❌ conflicts
```

This is safe under concurrency, unlike checking for overlaps in application code.

## Enums

```sql
CREATE TYPE order_status AS ENUM ('pending', 'paid', 'shipped', 'cancelled');

CREATE TABLE orders (
    id     BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    status order_status NOT NULL DEFAULT 'pending'
);

ALTER TYPE order_status ADD VALUE 'refunded';
SELECT * FROM orders WHERE status > 'paid';    -- enums sort in declaration order
```

Enums are compact and validated, but values can't easily be **removed or renamed**. A `CHECK (status IN (…))` or a lookup table is more flexible if the list changes often.

## Domains

A **domain** is a type with rules attached. Define it once, reuse it everywhere:

```sql
CREATE DOMAIN email AS TEXT CHECK (VALUE ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$');
CREATE DOMAIN positive_money AS NUMERIC(12,2) CHECK (VALUE >= 0);

CREATE TABLE invoices (
    id       BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    send_to  email NOT NULL,
    amount   positive_money NOT NULL
);
```

## UUIDs

```sql
CREATE TABLE api_keys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),   -- random version 4 UUID, built in
    name TEXT NOT NULL
);
```

Random UUIDs scatter inserts across the index. Postgres 18 adds `uuidv7()`, which is time-ordered and friendlier to indexes.

## Generated columns and sequences

```sql
ALTER TABLE order_lines
ADD COLUMN line_total NUMERIC(12,2) GENERATED ALWAYS AS (quantity * unit_price) STORED;

CREATE SEQUENCE invoice_numbers START 1000;
SELECT nextval('invoice_numbers');          -- 1000, then 1001…
```

Identity columns use a sequence behind the scenes. Sequences never roll back, so **gaps are normal**.

## Other handy types

| Type | Stores | Example |
|---|---|---|
| `INTERVAL` | A duration | `'1 day 2 hours'` |
| `INET`, `CIDR` | IP addresses and networks | `'192.168.1.5'::inet << '192.168.1.0/24'` |
| `MACADDR` | MAC addresses | |
| `BYTEA` | Binary data | File contents, hashes |
| `TSVECTOR`, `TSQUERY` | Full-text search documents and queries | See [Full-Text Search & Extensions](/notes/postgres/full-text-search-and-extensions) |
| `POINT`, `POLYGON`… | Simple geometry (use PostGIS for real maps) | |
| `MONEY` | Currency (locale-dependent) | Prefer `NUMERIC` |

## Composite types

```sql
CREATE TYPE address AS (line1 TEXT, city TEXT, postcode TEXT);
CREATE TABLE suppliers (id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, name TEXT, addr address);
SELECT (addr).city FROM suppliers;
```

Mostly useful as function return types; separate columns are usually simpler for tables.

## Quick recap

- Ranges (`daterange`, `tstzrange`) with `@>` and `&&`; half-open `[start, end)`.
- `EXCLUDE USING gist (… WITH =, … WITH &&)` prevents overlapping bookings.
- Enums are compact but hard to change; domains attach reusable rules to a type.
- `gen_random_uuid()` for UUIDs; generated columns; sequences have gaps.
- `INET`, `INTERVAL`, `BYTEA`, full-text and geometric types are built in.
