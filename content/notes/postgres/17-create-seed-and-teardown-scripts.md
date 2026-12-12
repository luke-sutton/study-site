# Create, Seed & Teardown Scripts

> **Remember:** Keep three kinds of SQL script in source control: **create** (build the schema), **seed** (load reference and sample data) and **teardown** (reset or remove it all). Make them **idempotent** (safe to run twice) with `IF NOT EXISTS` and `ON CONFLICT`, run them with `psql -v ON_ERROR_STOP=1`, and guard teardown scripts so they can never run against production.

## Why script your database?

Clicking tables together in pgAdmin works once. Scripts give you a database you can **rebuild in seconds**:

- Every developer gets the same schema and the same test data.
- Automated tests and CI start from a known state every time.
- A broken local database is fixed by running one command.
- Changes are reviewed in pull requests like any other code.

| Script | Job | Run when |
|---|---|---|
| **Create** | Schemas, tables, constraints, indexes, views, functions | Setting up a new database |
| **Seed** | Insert data: **reference data** (lookup values the app needs) and **sample data** (realistic fake rows for development) | After create; again whenever you want fresh data |
| **Teardown** | Empty the tables, or drop everything | Before re-seeding, between test runs, when you're finished |

> **Note:** Production schemas usually evolve through **migrations** (EF Core, Flyway, sqitch), which change an existing database step by step without losing data. Create/seed/teardown scripts are for **local development, tests and demos**, where throwing the database away is fine. See the table at the end of this page.

## A folder layout

```text
db/
  init/
    00-create-database.sql   run once as an admin: database and roles
    01-create-schema.sql     tables, constraints, indexes
    02-seed-reference.sql    lookup data the app needs in every environment
    03-seed-sample.sql       fake data for development and demos only
  teardown/
    reset-data.sql           empty the tables, keep the schema
    drop-all.sql             remove the schema and everything in it
  reset.sh                   teardown + create + seed in one command
```

Number the files so they run in the right order. Keep teardown scripts in their **own folder** so nothing runs them by accident (for example Docker, which runs everything in `init/`).

## Creating the database and roles

`CREATE DATABASE` has no `IF NOT EXISTS` and can't run inside a transaction. In psql, the `\gexec` trick builds the command only when it's needed:

```sql
-- db/init/00-create-database.sql   (run as an admin, connected to the "postgres" database)
SELECT 'CREATE DATABASE shop_dev'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'shop_dev')\gexec

DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'shop_app') THEN
        CREATE ROLE shop_app LOGIN PASSWORD 'dev-only-password';
    END IF;
END
$$;
```

`\gexec` runs each value the query returns as a new SQL statement. A `DO` block runs a piece of PL/pgSQL once, which lets you use `IF`.

## The create script

```sql
-- db/init/01-create-schema.sql
BEGIN;

CREATE SCHEMA IF NOT EXISTS shop;

CREATE TABLE IF NOT EXISTS shop.categories (
    id   BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code TEXT NOT NULL UNIQUE,                 -- stable natural key used by seed scripts
    name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS shop.products (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sku         TEXT NOT NULL UNIQUE,
    name        TEXT NOT NULL,
    price       NUMERIC(10,2) NOT NULL CHECK (price >= 0),
    category_id BIGINT NOT NULL REFERENCES shop.categories (id)
);

CREATE TABLE IF NOT EXISTS shop.customers (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name       TEXT NOT NULL,
    email      TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS shop.orders (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_id BIGINT NOT NULL REFERENCES shop.customers (id) ON DELETE CASCADE,
    status      TEXT NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'paid', 'shipped', 'cancelled')),
    total       NUMERIC(10,2) NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS shop.order_lines (
    order_id   BIGINT NOT NULL REFERENCES shop.orders (id) ON DELETE CASCADE,
    product_id BIGINT NOT NULL REFERENCES shop.products (id),
    quantity   INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10,2) NOT NULL,
    PRIMARY KEY (order_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_products_category ON shop.products (category_id);
CREATE INDEX IF NOT EXISTS idx_orders_customer   ON shop.orders (customer_id);
CREATE INDEX IF NOT EXISTS idx_order_lines_product ON shop.order_lines (product_id);

GRANT USAGE ON SCHEMA shop TO shop_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA shop TO shop_app;

COMMIT;
```

What makes it a good create script:

- **Dependency order**: a table is created before any table whose foreign key points at it (categories → products; customers → orders → order_lines).
- **Idempotent**: `IF NOT EXISTS` on the schema, tables and indexes means running it twice does nothing the second time.
- **One transaction**: DDL is transactional in Postgres, so if any statement fails, nothing is half-created.
- **Schema-qualified names** (`shop.orders`) so it doesn't depend on the `search_path`.

> **Gotcha:** `CREATE TABLE IF NOT EXISTS` only checks the **name**. If the table exists with an older design, it's silently left as it is. When the design changes, tear down and recreate (or write a migration).

## Seeding reference data

Reference data is the fixed list of values the app relies on: categories, countries, order statuses. It belongs in **every** environment, so the script must be safe to run again and again. Upsert by a **natural key** (`code`) rather than hard-coding IDs:

```sql
-- db/init/02-seed-reference.sql
INSERT INTO shop.categories (code, name)
VALUES ('PENS',  'Pens & pencils'),
       ('PAPER', 'Paper & notebooks'),
       ('INK',   'Ink & refills')
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name;   -- re-running updates names, never duplicates
```

### When you need fixed IDs

Sometimes code refers to an ID directly (`status_id = 3`). Insert explicit values with `OVERRIDING SYSTEM VALUE`, then move the identity on so new rows don't clash:

```sql
INSERT INTO shop.categories (id, code, name) OVERRIDING SYSTEM VALUE
VALUES (100, 'GIFTS', 'Gifts')
ON CONFLICT (id) DO NOTHING;

SELECT setval(pg_get_serial_sequence('shop.categories', 'id'),
              (SELECT max(id) FROM shop.categories));       -- next generated id is 101
```

## Seeding sample data

Sample data makes the app look real in development: enough rows to test paging and searching, with predictable values so tests can rely on them. Generate rows with `generate_series` instead of typing hundreds of `INSERT`s:

```sql
-- db/init/03-seed-sample.sql   (development and test databases only)
BEGIN;

-- Products: a hand-written list, looked up by category code
INSERT INTO shop.products (sku, name, price, category_id)
SELECT p.sku, p.name, p.price, c.id
FROM (VALUES
    ('PEN-BLUE',  'Blue pen',        1.50, 'PENS'),
    ('PEN-RED',   'Red pen',         1.50, 'PENS'),
    ('PAD-A4',    'A4 notepad',      3.00, 'PAPER'),
    ('BOOK-A5',   'A5 notebook',     4.75, 'PAPER'),
    ('INK-BLACK', 'Black ink refill', 4.25, 'INK')
) AS p (sku, name, price, category_code)
JOIN shop.categories AS c ON c.code = p.category_code
ON CONFLICT (sku) DO UPDATE SET name = EXCLUDED.name, price = EXCLUDED.price;

-- 100 customers: customer1@example.com … customer100@example.com
INSERT INTO shop.customers (name, email)
SELECT 'Customer ' || n, 'customer' || n || '@example.com'
FROM generate_series(1, 100) AS n
ON CONFLICT (email) DO NOTHING;

-- 3 orders per customer, only if there are no orders yet
INSERT INTO shop.orders (customer_id, status, created_at)
SELECT c.id,
       (ARRAY['pending', 'paid', 'shipped'])[1 + (c.id + n) % 3],
       now() - ((c.id * n) % 90) * INTERVAL '1 day'          -- spread over the last 90 days
FROM shop.customers AS c
CROSS JOIN generate_series(1, 3) AS n
WHERE NOT EXISTS (SELECT 1 FROM shop.orders);

-- 1 or 2 lines per order, picked by a simple formula so the data is repeatable
INSERT INTO shop.order_lines (order_id, product_id, quantity, unit_price)
SELECT o.id, p.id, 1 + (o.id + p.id) % 3, p.price
FROM shop.orders AS o
JOIN shop.products AS p ON (o.id + p.id) % 3 = 0
ON CONFLICT DO NOTHING;

-- Keep the stored totals consistent with the lines
UPDATE shop.orders AS o
SET total = t.total
FROM (
    SELECT order_id, sum(quantity * unit_price) AS total
    FROM shop.order_lines
    GROUP BY order_id
) AS t
WHERE t.order_id = o.id;

COMMIT;
```

Techniques used:

| Technique | Why |
|---|---|
| `VALUES (…) AS p (…) JOIN categories` | Write readable rows using codes; the join finds the real IDs |
| `generate_series(1, 100)` | Make many rows from a pattern |
| `ON CONFLICT … DO NOTHING / DO UPDATE` | Re-running doesn't create duplicates |
| `WHERE NOT EXISTS (SELECT 1 FROM shop.orders)` | Only seed a table that's still empty |
| Formulas instead of `random()` | The same data every time, so tests and screenshots are stable |

> **Tip:** If you want random-looking data that's still repeatable, call `SELECT setseed(0.42);` first. `random()` then returns the same sequence on every run.

For large or realistic data sets, keep them in CSV files and load them with psql's `\copy`:

```sql
\copy shop.customers (name, email) FROM 'db/data/customers.csv' WITH (FORMAT csv, HEADER)
```

> **Warning:** Never seed real customer data copied from production into development. It's personal data. Generate fake data instead (see [Privacy & Data Protection](/notes/security/privacy-and-data-protection)).

## Teardown scripts

### Guarding against the wrong database

Every teardown script should check where it's running before it destroys anything:

```sql
DO $$
BEGIN
    IF current_database() NOT LIKE '%\_dev' AND current_database() NOT LIKE '%\_test' THEN
        RAISE EXCEPTION 'Refusing to tear down database "%"', current_database();
    END IF;
END
$$;
```

With `ON_ERROR_STOP=1`, psql stops at the exception and the rest of the file never runs.

### Reset the data, keep the schema

```sql
-- db/teardown/reset-data.sql   (after the guard above)
TRUNCATE shop.order_lines, shop.orders, shop.customers, shop.products
RESTART IDENTITY;              -- IDs start again at 1
```

- `TRUNCATE` is instant, and listing every related table together satisfies the foreign keys.
- `RESTART IDENTITY` resets the identity columns, so re-seeded rows get the same IDs as last time.
- Reference data (`categories`) is left alone. Add it to the list if you want a completely empty database.
- `CASCADE` would also truncate any table that references these. It's convenient, but it can empty tables you didn't mean to, so list them explicitly.

### Drop everything

```sql
-- db/teardown/drop-all.sql   (after the guard above)
DROP SCHEMA IF EXISTS shop CASCADE;      -- every table, view, function and index in the schema
```

Putting all your objects in one schema makes teardown a single line. Without a schema, drop tables in **reverse dependency order** (children first): `DROP TABLE IF EXISTS shop.order_lines, shop.orders, …;`.

### Drop the whole database

```sql
-- Connected to a different database, e.g. "postgres"
DROP DATABASE IF EXISTS shop_dev WITH (FORCE);   -- FORCE disconnects other sessions (Postgres 13+)
DROP ROLE IF EXISTS shop_app;
```

## Running the scripts

```bash
# One file; stop at the first error
psql -v ON_ERROR_STOP=1 -h localhost -U postgres -d shop_dev -f db/init/01-create-schema.sql
```

> **Gotcha:** Without `-v ON_ERROR_STOP=1`, psql prints an error and **carries on** with the next statement, so a failed create script can be followed by a seed script that half-works. Always set it in scripts and CI.

A reset script ties it all together:

```bash
#!/usr/bin/env bash
# db/reset.sh: rebuild the local database from scratch
set -euo pipefail
DB="${1:-shop_dev}"

psql -v ON_ERROR_STOP=1 -d "$DB" -f db/teardown/drop-all.sql
for file in db/init/0[1-9]*.sql; do
  echo "Running $file"
  psql -v ON_ERROR_STOP=1 -d "$DB" -f "$file"
done
```

### With Docker

The official `postgres` image runs every `.sql` and `.sh` file in `/docker-entrypoint-initdb.d` in name order, **the first time** it starts with an empty data volume:

```bash
docker run --name shop-db -e POSTGRES_PASSWORD=secret -e POSTGRES_DB=shop_dev \
  -v "$PWD/db/init:/docker-entrypoint-initdb.d" -p 5432:5432 -d postgres:17
```

`POSTGRES_DB` creates the database for you. `00-create-database.sql` still runs, but its `\gexec` check sees the database already exists, so only the role is created. To start again from nothing, remove the container and its volume: `docker rm -f -v shop-db`.

### In automated tests

| Approach | How | Trade-off |
|---|---|---|
| Rebuild per test run | Run teardown + create + seed before the suite | Simple; slower for big schemas |
| Transaction per test | Begin before each test, roll back after | Very fast; can't test code that commits itself |
| Truncate per test | Run `reset-data.sql` + seed before each test | Reliable; a bit slower |
| Template database | Build once, then `CREATE DATABASE shop_test TEMPLATE shop_template;` per run | Copies a seeded database in moments |
| Testcontainers | Start a throwaway Postgres container from the test code | Real database, fully isolated |

See [Integration & End-to-End Tests](/notes/testing/integration-and-end-to-end-tests).

## Scripts vs migrations

| | Create/seed/teardown scripts | Migrations |
|---|---|---|
| Purpose | Build a database from nothing | Change an existing database step by step |
| Keeps existing data | No: teardown throws it away | Yes |
| Used for | Local development, tests, demos | Every environment, including production |
| Tools | psql, shell scripts, Docker | EF Core migrations, Flyway, sqitch, Prisma |

Many projects use both: migrations define the schema, and seed scripts add development data on top.

## Quick recap

- Create, seed and teardown scripts in source control; number them to set the order.
- Idempotent: `IF NOT EXISTS`, `ON CONFLICT`, `WHERE NOT EXISTS`, `\gexec` for `CREATE DATABASE`.
- Create in dependency order inside a transaction; drop in reverse (or drop the schema).
- Seed reference data by natural key; generate sample data with `generate_series` and formulas.
- `TRUNCATE … RESTART IDENTITY` resets data; guard teardown scripts by database name.
- Run with `psql -v ON_ERROR_STOP=1`; Docker runs `docker-entrypoint-initdb.d` on first start.
