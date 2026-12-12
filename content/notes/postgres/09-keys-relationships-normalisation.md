# Keys, Relationships & Normalisation

> **Remember:** A **primary key** identifies each row; a **foreign key** points at a row in another table and keeps the link valid. Constraints (`NOT NULL`, `UNIQUE`, `CHECK`, `DEFAULT`) stop bad data getting in. **Normalise** so each fact is stored once: "the key, the whole key, and nothing but the key".

## Constraints

```sql
CREATE TABLE customers (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email      TEXT NOT NULL CONSTRAINT customers_email_key UNIQUE,
    name       TEXT NOT NULL,
    age        INTEGER CHECK (age >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE orders (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_id BIGINT NOT NULL REFERENCES customers (id) ON DELETE CASCADE,
    total       NUMERIC(10,2) NOT NULL CHECK (total >= 0),
    status      TEXT NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'paid', 'shipped', 'cancelled'))
);
```

| Constraint | Ensures |
|---|---|
| `PRIMARY KEY` | Unique and not null; identifies each row (one per table) |
| `FOREIGN KEY` / `REFERENCES` | The value exists in the referenced table |
| `UNIQUE` | No duplicates (multiple `NULL`s allowed unless `NULLS NOT DISTINCT`) |
| `CHECK` | A condition is true |
| `DEFAULT` | Value used when none is supplied |
| `NOT NULL` | A value is required |
| `EXCLUDE` | No two rows "overlap" (see [Advanced Data Types](/notes/postgres/advanced-data-types)) |

Postgres names constraints automatically (`orders_customer_id_fkey`), or you can name them yourself.

```sql
ALTER TABLE customers ADD CONSTRAINT customers_name_not_blank CHECK (trim(name) <> '');
ALTER TABLE customers DROP CONSTRAINT customers_name_not_blank;
```

## Choosing a primary key

| | Natural key | Surrogate key |
|---|---|---|
| What | A real-world value (email, ISBN) | A generated value (identity, UUID) |
| Pros | Meaningful | Never changes, narrow, simple joins |
| Cons | Can change, can be wide | Needs a separate `UNIQUE` for the real value |

Most tables use a `BIGINT` identity or a `UUID` plus `UNIQUE` constraints on natural values. A **composite key** uses several columns: `PRIMARY KEY (order_id, line_no)`.

## What foreign keys do on delete

| Option | When the parent row is deleted |
|---|---|
| `NO ACTION` / `RESTRICT` (default) | The delete **fails** while children exist |
| `CASCADE` | Child rows are deleted too |
| `SET NULL` | Child's foreign key becomes `NULL` |
| `SET DEFAULT` | Child's foreign key becomes its default |

> **Tip:** Postgres doesn't index foreign key columns automatically. Add `CREATE INDEX ON orders (customer_id);` so joins and parent deletes stay fast.

## Relationships

| Relationship | How it's stored | Example |
|---|---|---|
| **One-to-many** | Foreign key on the "many" side | `orders.customer_id` → `customers` |
| **Many-to-many** | A **junction table** with two foreign keys | `student_courses (student_id, course_id)` |
| **One-to-one** | Shared primary key, or a unique foreign key | `users` ↔ `user_profiles` |

```sql
CREATE TABLE student_courses (
    student_id  BIGINT NOT NULL REFERENCES students (id),
    course_id   BIGINT NOT NULL REFERENCES courses (id),
    enrolled_on DATE NOT NULL DEFAULT current_date,
    PRIMARY KEY (student_id, course_id)
);
```

## Normalisation

Normalisation splits data so each fact is stored **once**. That avoids **update anomalies**, where changing a customer's address in one row leaves an old copy elsewhere.

| Form | Rule (simplified) | Breaks it |
|---|---|---|
| **1NF** | Atomic values; no repeating groups | `phones = '0123, 0456'` |
| **2NF** | 1NF + every non-key column depends on the **whole** key | `order_lines(order_id, product_id, product_name)` |
| **3NF** | 2NF + no non-key column depends on **another non-key column** | `orders(…, customer_id, customer_city)` |

"Every non-key column depends on **the key, the whole key, and nothing but the key**."

> **Note:** Postgres arrays and `JSONB` let you store lists in one column. That's fine for data you read as a whole (tags, settings). Data you join, filter or constrain belongs in proper tables.

### Denormalisation

Deliberately duplicating data for read speed (a cached `order_total`, a reporting table or a materialised view). The cost is keeping copies in sync, so do it only when you've measured a need.

## Naming conventions

- Lowercase `snake_case` everywhere: `order_lines`, `created_at`.
- Plural table names (`customers`) are common; pick one style.
- Primary key `id`; foreign keys `<singular>_id` (`customer_id`).

## Quick recap

- PK identifies rows; FK keeps links valid; `UNIQUE`, `CHECK`, `DEFAULT`, `NOT NULL` guard data.
- Identity or UUID surrogate keys plus `UNIQUE` natural values.
- One-to-many = FK on the many side; many-to-many = junction table.
- Index foreign key columns yourself.
- 1NF atomic, 2NF whole key, 3NF nothing but the key; denormalise only on purpose.
