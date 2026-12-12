# Keys, Relationships & Normalisation

> **Remember:** A **primary key** identifies each row; a **foreign key** points at a row in another table and keeps the link valid. Constraints (`NOT NULL`, `UNIQUE`, `CHECK`, `DEFAULT`) stop bad data getting in. **Normalise** so each fact is stored once: "the key, the whole key, and nothing but the key".

## Constraints

```sql
CREATE TABLE dbo.Customers (
    CustomerId INT IDENTITY(1, 1) NOT NULL CONSTRAINT PK_Customers PRIMARY KEY,
    Email      NVARCHAR(256) NOT NULL CONSTRAINT UQ_Customers_Email UNIQUE,
    Name       NVARCHAR(100) NOT NULL,
    CreatedAt  DATETIME2 NOT NULL CONSTRAINT DF_Customers_CreatedAt DEFAULT SYSUTCDATETIME(),
    Age        INT NULL CONSTRAINT CK_Customers_Age CHECK (Age >= 0)
);

CREATE TABLE dbo.Orders (
    OrderId    INT IDENTITY PRIMARY KEY,
    CustomerId INT NOT NULL
        CONSTRAINT FK_Orders_Customers REFERENCES dbo.Customers (CustomerId)
        ON DELETE CASCADE,
    Total      DECIMAL(10, 2) NOT NULL
);
```

| Constraint | Ensures |
|---|---|
| `PRIMARY KEY` | Unique and not null; identifies each row (one per table) |
| `FOREIGN KEY` | The value exists in the referenced table (**referential integrity**) |
| `UNIQUE` | No duplicates (SQL Server allows only **one** `NULL`) |
| `CHECK` | A condition is true |
| `DEFAULT` | Value used when none is supplied |
| `NOT NULL` | A value is required |

> **Tip:** Name your constraints (`PK_Customers`, `FK_Orders_Customers`). Error messages then make sense and they're easy to drop later.

Adding constraints to an existing table:

```sql
ALTER TABLE dbo.Orders ADD CONSTRAINT CK_Orders_Total CHECK (Total >= 0);
ALTER TABLE dbo.Orders DROP CONSTRAINT CK_Orders_Total;
```

## Choosing a primary key

| | Natural key | Surrogate key |
|---|---|---|
| What | A real-world value (email, ISBN) | A generated value (`IDENTITY`, GUID) |
| Pros | Meaningful, no extra column | Never changes, narrow, simple joins |
| Cons | Can change, can be wide | Needs a separate `UNIQUE` for the real value |

Most tables use a surrogate `INT`/`BIGINT IDENTITY` key plus `UNIQUE` constraints on natural values. A **composite key** uses several columns, e.g. `PRIMARY KEY (OrderId, LineNumber)`.

## What foreign keys do on delete

| Option | When the parent row is deleted |
|---|---|
| `NO ACTION` (default) | The delete **fails** while children exist |
| `CASCADE` | Child rows are deleted too |
| `SET NULL` | Child's foreign key becomes `NULL` |
| `SET DEFAULT` | Child's foreign key becomes its default |

> **Tip:** SQL Server doesn't index foreign key columns automatically. Add an index on `Orders.CustomerId` so joins and parent deletes stay fast.

## Relationships

| Relationship | How it's stored | Example |
|---|---|---|
| **One-to-many** | Foreign key on the "many" side | `Orders.CustomerId` → `Customers` |
| **Many-to-many** | A **junction table** with two foreign keys | `StudentCourses (StudentId, CourseId)` |
| **One-to-one** | Shared primary key, or a unique foreign key | `Users` ↔ `UserProfiles` |

```sql
CREATE TABLE dbo.StudentCourses (
    StudentId INT NOT NULL REFERENCES dbo.Students (StudentId),
    CourseId  INT NOT NULL REFERENCES dbo.Courses (CourseId),
    EnrolledOn DATE NOT NULL,
    PRIMARY KEY (StudentId, CourseId)          -- each student once per course
);
```

## Normalisation

Normalisation splits data so each fact is stored **once**. That avoids **update anomalies**, where changing a customer's address in one row leaves an old copy in another.

| Form | Rule (simplified) | Breaks it |
|---|---|---|
| **1NF** | Atomic values; no lists or repeating groups | `Phones = '0123, 0456'` |
| **2NF** | 1NF + every non-key column depends on the **whole** key | `OrderLines(OrderId, ProductId, ProductName)`: the name depends only on `ProductId` |
| **3NF** | 2NF + no non-key column depends on **another non-key column** | `Orders(…, CustomerId, CustomerCity)`: the city depends on the customer |

"Every non-key column depends on **the key, the whole key, and nothing but the key**."

### Worked example

Unnormalised:

```text
OrderId | CustomerName | CustomerEmail   | Products
1       | Ann          | ann@example.com | Pen, Pad
```

Normalised into `Customers`, `Orders` (with `CustomerId`), `Products` and `OrderLines (OrderId, ProductId, Quantity)`.

### Denormalisation

Sometimes you deliberately duplicate data for read speed: a stored `OrderTotal`, or a reporting table. The cost is keeping the copies in sync. Do it only when you've measured a need.

## Naming conventions

- Pick one style and stick to it: `PascalCase` (common in SQL Server) or `snake_case`.
- Singular or plural table names. Plural (`Customers`) is common in SQL Server.
- Primary key `<Table>Id` (`CustomerId`); foreign keys use the same name as the key they point at.

## Quick recap

- PK identifies rows; FK keeps links valid; `UNIQUE`, `CHECK`, `DEFAULT`, `NOT NULL` guard data.
- Surrogate `IDENTITY` keys plus `UNIQUE` natural values is the common pattern.
- One-to-many = FK on the many side; many-to-many = junction table.
- Index foreign key columns yourself.
- 1NF atomic, 2NF whole key, 3NF nothing but the key; denormalise only on purpose.
