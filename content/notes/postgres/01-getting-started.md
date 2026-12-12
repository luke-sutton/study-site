# Getting Started

> **Remember:** PostgreSQL ("Postgres") is a free, open-source relational database. Data lives in **tables** inside **schemas** inside **databases**. You connect with `psql` or a GUI. Use **lowercase `snake_case` names**, because unquoted names are folded to lowercase.

## What is a relational database?

A **relational database** keeps data in **tables**. Each table describes one kind of thing:

| id | name | email |
|---|---|---|
| 1 | Ann | ann@example.com |
| 2 | Ben | ben@example.com |

- A **row** is one record (one customer).
- A **column** is one property, with a fixed **data type**.
- A **primary key** (`id`) uniquely identifies each row.
- Tables are **related** through keys: an `orders` table stores a `customer_id` to say who placed each order.

**SQL** is the language for creating tables and reading or changing data. Most SQL works the same in every database. Postgres follows the SQL standard closely and adds many extras: `JSONB`, arrays, `RETURNING`, extensions.

## Why Postgres?

- **Free and open source**, with no paid editions.
- **Standards-compliant** and reliable, with strong transactional guarantees.
- **Rich types**: `JSONB`, arrays, ranges, `UUID`, full-text search.
- **Extensible**: PostGIS (maps), pgvector (AI embeddings) and many more.
- Offered by every cloud: AWS RDS/Aurora, Azure, Google Cloud SQL, Supabase, Neon.

## Installing and connecting

```bash
# Quickest local server: Docker
docker run --name pg -e POSTGRES_PASSWORD=secret -p 5432:5432 -d postgres:17

# Connect with psql (the command-line client)
psql -h localhost -U postgres -d postgres
```

A **connection string** (used by apps) looks like `postgresql://postgres:secret@localhost:5432/shop`.

GUI tools: **pgAdmin**, **DBeaver**, JetBrains **DataGrip**, the VS Code PostgreSQL extension.

### Useful `psql` commands

| Command | Does |
|---|---|
| `\l` | List databases |
| `\c shop` | Connect to the `shop` database |
| `\dt` | List tables |
| `\d customers` | Describe a table (columns, indexes, constraints) |
| `\dn` | List schemas |
| `\df` | List functions |
| `\x` | Toggle expanded (vertical) output |
| `\timing` | Show how long each query takes |
| `\i file.sql` | Run a script file |
| `\?` / `\h SELECT` | Help for psql commands / SQL syntax |
| `\q` | Quit |

SQL statements in `psql` run when you type `;` and press Enter.

## How a server is organised

**Cluster** (one server) → **databases** → **schemas** → **tables, views, functions…**

- A **database** is isolated: one query can't join tables in two databases.
- A **schema** groups objects inside a database. The default is `public`.
- `schema.table` names a table explicitly: `sales.orders`. Without a schema, Postgres looks along the **`search_path`** (normally `public`).

```sql
CREATE DATABASE shop;
\c shop
CREATE SCHEMA sales;
```

## Your first table and query

```sql
CREATE TABLE customers (
    id    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,   -- 1, 2, 3… generated for you
    name  TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE
);

INSERT INTO customers (name, email)
VALUES ('Ann', 'ann@example.com'),
       ('Ben', 'ben@example.com');

SELECT id, name, email
FROM customers
WHERE name = 'Ann';
```

The next pages explain each statement in detail.

## Syntax basics

- Keywords aren't case-sensitive. `SELECT` in capitals is the common style.
- **Single quotes** are for text: `'Ann'`. Escape a quote by doubling it: `'O''Brien'`.
- **Double quotes** are for identifiers: `"Order"`. They make the name **case-sensitive**.
- Unquoted names are folded to **lowercase**: `SELECT * FROM Customers` reads the table `customers`.
- End statements with `;`. Comments: `-- line` and `/* block */`.
- Text comparisons are **case-sensitive**: `'ann' = 'Ann'` is false.

> **Tip:** Use lowercase `snake_case` for every table and column (`order_lines`, `created_at`). Then you never need double quotes.

## Quick recap

- Tables of rows and columns; primary keys identify rows; foreign keys relate tables.
- Connect with `psql` (`\dt`, `\d table`, `\c db`, `\q`) or a GUI such as pgAdmin or DataGrip.
- Cluster → database → schema (`public`) → objects.
- `'single quotes'` for text, `"double quotes"` for names; unquoted names become lowercase.
