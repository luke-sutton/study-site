# Create, Seed & Teardown Scripts

> **Remember:** Keep three kinds of SQL script in source control: **create** (build the schema), **seed** (load reference and sample data) and **teardown** (reset or remove it all). Make them **idempotent** (safe to run twice) with `IF OBJECT_ID(…) IS NULL`, `MERGE` and `WHERE NOT EXISTS`, run them with `sqlcmd -b` and `:on error exit`, and guard teardown scripts so they can never run against production.

## Why script your database?

Building tables by clicking in SSMS works once. Scripts give you a database you can **rebuild in seconds**:

- Every developer gets the same schema and the same test data.
- Automated tests and CI start from a known state every time.
- A broken local database is fixed by running one command.
- Changes are reviewed in pull requests like any other code.

| Script | Job | Run when |
|---|---|---|
| **Create** | Database, schemas, tables, constraints, indexes, views, procedures | Setting up a new database |
| **Seed** | Insert data: **reference data** (lookup values the app needs) and **sample data** (realistic fake rows for development) | After create; again whenever you want fresh data |
| **Teardown** | Empty the tables, or drop everything | Before re-seeding, between test runs, when you're finished |

> **Note:** Production schemas usually evolve through **migrations** (EF Core migrations, DbUp, Flyway) or a **SQL Server Data Tools** project, which change an existing database without losing data. Create/seed/teardown scripts are for **local development, tests and demos**, where throwing the database away is fine. See the table at the end of this page.

## A folder layout

```text
db/
  init/
    00-create-database.sql   run once as an admin: database, login and user
    01-create-schema.sql     tables, constraints, indexes
    02-seed-reference.sql    lookup data the app needs in every environment
    03-seed-sample.sql       fake data for development and demos only
  teardown/
    reset-data.sql           empty the tables, keep the schema
    drop-all.sql             remove every object in the schema
    drop-database.sql        remove the whole database and login
  run-all.sql                runs init/ in order (sqlcmd :r)
  reset.sh                   teardown + create + seed in one command
```

Number the files so they run in the right order, and keep teardown scripts in their **own folder** so nothing runs them by accident.

## SQLCMD scripting features

`sqlcmd` (and SSMS in **SQLCMD Mode**, from the Query menu) understands extra commands that start with `:`. They're processed by the tool, not the server:

| Command | Does |
|---|---|
| `:setvar Name Value` | Define a variable, used as `$(Name)` anywhere in the script |
| `:on error exit` | Stop the whole script at the first error |
| `:r path/to/file.sql` | Include another script at this point |
| `GO` | End the current batch |

## Creating the database, login and user

```sql
-- db/init/00-create-database.sql   (run as an admin, e.g. sa)
:setvar DatabaseName ShopDev
:on error exit

IF DB_ID(N'$(DatabaseName)') IS NULL
    CREATE DATABASE [$(DatabaseName)];
GO

IF NOT EXISTS (SELECT 1 FROM sys.server_principals WHERE name = N'shop_app')
    CREATE LOGIN shop_app WITH PASSWORD = N'Dev-only-Passw0rd!';
GO

USE [$(DatabaseName)];
GO

IF DATABASE_PRINCIPAL_ID(N'shop_app') IS NULL
    CREATE USER shop_app FOR LOGIN shop_app;
GO
```

`CREATE DATABASE` must run on its own, so each step is a separate batch, with an existence check so the script can run twice.

## The create script

SQL Server has no `CREATE TABLE IF NOT EXISTS`, so each object is wrapped in an existence check:

```sql
-- db/init/01-create-schema.sql
:on error exit
SET XACT_ABORT ON;
BEGIN TRANSACTION;

IF SCHEMA_ID(N'shop') IS NULL
    EXEC (N'CREATE SCHEMA shop');          -- CREATE SCHEMA must be alone in its batch, so run it via EXEC

IF OBJECT_ID(N'shop.Categories', N'U') IS NULL
    CREATE TABLE shop.Categories (
        CategoryId INT IDENTITY(1, 1) CONSTRAINT PK_Categories PRIMARY KEY,
        Code       VARCHAR(20)   NOT NULL CONSTRAINT UQ_Categories_Code UNIQUE,   -- stable key for seeding
        Name       NVARCHAR(100) NOT NULL
    );

IF OBJECT_ID(N'shop.Products', N'U') IS NULL
    CREATE TABLE shop.Products (
        ProductId  INT IDENTITY(1, 1) CONSTRAINT PK_Products PRIMARY KEY,
        Sku        VARCHAR(20)    NOT NULL CONSTRAINT UQ_Products_Sku UNIQUE,
        Name       NVARCHAR(100)  NOT NULL,
        Price      DECIMAL(10, 2) NOT NULL CONSTRAINT CK_Products_Price CHECK (Price >= 0),
        CategoryId INT NOT NULL CONSTRAINT FK_Products_Categories REFERENCES shop.Categories (CategoryId)
    );

IF OBJECT_ID(N'shop.Customers', N'U') IS NULL
    CREATE TABLE shop.Customers (
        CustomerId INT IDENTITY(1, 1) CONSTRAINT PK_Customers PRIMARY KEY,
        Name       NVARCHAR(100) NOT NULL,
        Email      NVARCHAR(256) NOT NULL CONSTRAINT UQ_Customers_Email UNIQUE,
        CreatedAt  DATETIME2 NOT NULL CONSTRAINT DF_Customers_CreatedAt DEFAULT SYSUTCDATETIME()
    );

IF OBJECT_ID(N'shop.Orders', N'U') IS NULL
    CREATE TABLE shop.Orders (
        OrderId    INT IDENTITY(1, 1) CONSTRAINT PK_Orders PRIMARY KEY,
        CustomerId INT NOT NULL
            CONSTRAINT FK_Orders_Customers REFERENCES shop.Customers (CustomerId) ON DELETE CASCADE,
        Status     VARCHAR(20) NOT NULL CONSTRAINT DF_Orders_Status DEFAULT 'Pending'
            CONSTRAINT CK_Orders_Status CHECK (Status IN ('Pending', 'Paid', 'Shipped', 'Cancelled')),
        Total      DECIMAL(10, 2) NOT NULL CONSTRAINT DF_Orders_Total DEFAULT 0,
        CreatedAt  DATETIME2 NOT NULL CONSTRAINT DF_Orders_CreatedAt DEFAULT SYSUTCDATETIME()
    );

IF OBJECT_ID(N'shop.OrderLines', N'U') IS NULL
    CREATE TABLE shop.OrderLines (
        OrderId   INT NOT NULL
            CONSTRAINT FK_OrderLines_Orders REFERENCES shop.Orders (OrderId) ON DELETE CASCADE,
        ProductId INT NOT NULL
            CONSTRAINT FK_OrderLines_Products REFERENCES shop.Products (ProductId),
        Quantity  INT NOT NULL CONSTRAINT CK_OrderLines_Quantity CHECK (Quantity > 0),
        UnitPrice DECIMAL(10, 2) NOT NULL,
        CONSTRAINT PK_OrderLines PRIMARY KEY (OrderId, ProductId)
    );

IF NOT EXISTS (SELECT 1 FROM sys.indexes
               WHERE name = N'IX_Products_CategoryId' AND object_id = OBJECT_ID(N'shop.Products'))
    CREATE INDEX IX_Products_CategoryId ON shop.Products (CategoryId);

IF NOT EXISTS (SELECT 1 FROM sys.indexes
               WHERE name = N'IX_Orders_CustomerId' AND object_id = OBJECT_ID(N'shop.Orders'))
    CREATE INDEX IX_Orders_CustomerId ON shop.Orders (CustomerId);

IF NOT EXISTS (SELECT 1 FROM sys.indexes
               WHERE name = N'IX_OrderLines_ProductId' AND object_id = OBJECT_ID(N'shop.OrderLines'))
    CREATE INDEX IX_OrderLines_ProductId ON shop.OrderLines (ProductId);

GRANT SELECT, INSERT, UPDATE, DELETE ON SCHEMA::shop TO shop_app;

COMMIT TRANSACTION;
```

What makes it a good create script:

- **Dependency order**: a table is created before any table whose foreign key points at it (Categories → Products; Customers → Orders → OrderLines).
- **Idempotent**: `OBJECT_ID(…, N'U')` checks for a table; `sys.indexes` checks for an index. Running it twice does nothing the second time.
- **One transaction** with `SET XACT_ABORT ON`, so an error rolls back everything rather than leaving half a schema.
- **Named constraints** (`PK_Orders`, `FK_Orders_Customers`), so error messages are clear and later scripts can refer to them.
- **Two-part names** (`shop.Orders`) everywhere.

For views, procedures, functions and triggers, use **`CREATE OR ALTER`** (SQL Server 2016 SP1+). It's idempotent by itself and always installs the latest version:

```sql
CREATE OR ALTER VIEW shop.OrderSummary
AS
SELECT o.OrderId, c.Name AS Customer, o.Status, o.Total
FROM shop.Orders AS o
JOIN shop.Customers AS c ON c.CustomerId = o.CustomerId;
```

(`CREATE OR ALTER` must be the first statement in its batch, so put a `GO` before it.)

> **Gotcha:** `IF OBJECT_ID(…) IS NULL CREATE TABLE …` only checks the **name**. If the table exists with an older design, it's silently left as it is. When the design changes, tear down and recreate (or write a migration).

## Seeding reference data

Reference data is the fixed list of values the app relies on: categories, countries, order statuses. It belongs in **every** environment, so the script must be safe to run again and again. `MERGE` compares the wanted rows with the table by a **natural key** and inserts or updates as needed:

```sql
-- db/init/02-seed-reference.sql
:on error exit

MERGE shop.Categories AS target
USING (VALUES
    ('PENS',  N'Pens & pencils'),
    ('PAPER', N'Paper & notebooks'),
    ('INK',   N'Ink & refills')
) AS source (Code, Name)
ON target.Code = source.Code
WHEN MATCHED AND target.Name <> source.Name THEN
    UPDATE SET Name = source.Name
WHEN NOT MATCHED BY TARGET THEN
    INSERT (Code, Name) VALUES (source.Code, source.Name);   -- MERGE must end with ;
```

### When you need fixed IDs

Sometimes code refers to an ID directly (`StatusId = 3`). Turn on `IDENTITY_INSERT` to supply the values yourself:

```sql
SET IDENTITY_INSERT shop.Categories ON;

INSERT INTO shop.Categories (CategoryId, Code, Name)      -- the column list is required
SELECT 100, 'GIFTS', N'Gifts'
WHERE NOT EXISTS (SELECT 1 FROM shop.Categories WHERE CategoryId = 100);

SET IDENTITY_INSERT shop.Categories OFF;                  -- only one table per session can have it ON
```

Inserting a value higher than the current identity moves the identity on automatically, so the next generated ID is 101.

## Seeding sample data

Sample data makes the app look real in development: enough rows to test paging and searching, with predictable values so tests can rely on them. Generate rows from a number series instead of typing hundreds of `INSERT`s:

```sql
-- db/init/03-seed-sample.sql   (development and test databases only)
:on error exit
SET XACT_ABORT ON;
BEGIN TRANSACTION;

-- Products: a hand-written list, looked up by category code
MERGE shop.Products AS target
USING (
    SELECT p.Sku, p.Name, p.Price, c.CategoryId
    FROM (VALUES
        ('PEN-BLUE',  N'Blue pen',         1.50, 'PENS'),
        ('PEN-RED',   N'Red pen',          1.50, 'PENS'),
        ('PAD-A4',    N'A4 notepad',       3.00, 'PAPER'),
        ('BOOK-A5',   N'A5 notebook',      4.75, 'PAPER'),
        ('INK-BLACK', N'Black ink refill', 4.25, 'INK')
    ) AS p (Sku, Name, Price, CategoryCode)
    JOIN shop.Categories AS c ON c.Code = p.CategoryCode
) AS source
ON target.Sku = source.Sku
WHEN MATCHED THEN
    UPDATE SET Name = source.Name, Price = source.Price, CategoryId = source.CategoryId
WHEN NOT MATCHED BY TARGET THEN
    INSERT (Sku, Name, Price, CategoryId)
    VALUES (source.Sku, source.Name, source.Price, source.CategoryId);

-- 100 customers: customer1@example.com … customer100@example.com
INSERT INTO shop.Customers (Name, Email)
SELECT CONCAT(N'Customer ', s.value), CONCAT(N'customer', s.value, N'@example.com')
FROM GENERATE_SERIES(1, 100) AS s                       -- SQL Server 2022+
WHERE NOT EXISTS (SELECT 1 FROM shop.Customers AS c
                  WHERE c.Email = CONCAT(N'customer', s.value, N'@example.com'));

-- 3 orders per customer, only if there are no orders yet
IF NOT EXISTS (SELECT 1 FROM shop.Orders)
    INSERT INTO shop.Orders (CustomerId, Status, CreatedAt)
    SELECT c.CustomerId,
           CHOOSE(1 + (c.CustomerId + s.value) % 3, 'Pending', 'Paid', 'Shipped'),
           DATEADD(DAY, -((c.CustomerId * s.value) % 90), SYSUTCDATETIME())   -- spread over 90 days
    FROM shop.Customers AS c
    CROSS JOIN GENERATE_SERIES(1, 3) AS s;

-- 1 or 2 lines per order, picked by a simple formula so the data is repeatable
INSERT INTO shop.OrderLines (OrderId, ProductId, Quantity, UnitPrice)
SELECT o.OrderId, p.ProductId, 1 + (o.OrderId + p.ProductId) % 3, p.Price
FROM shop.Orders AS o
JOIN shop.Products AS p ON (o.OrderId + p.ProductId) % 3 = 0
WHERE NOT EXISTS (SELECT 1 FROM shop.OrderLines AS ol
                  WHERE ol.OrderId = o.OrderId AND ol.ProductId = p.ProductId);

-- Keep the stored totals consistent with the lines
UPDATE o
SET Total = t.Total
FROM shop.Orders AS o
JOIN (
    SELECT OrderId, SUM(Quantity * UnitPrice) AS Total
    FROM shop.OrderLines
    GROUP BY OrderId
) AS t ON t.OrderId = o.OrderId;

COMMIT TRANSACTION;
```

Techniques used:

| Technique | Why |
|---|---|
| `MERGE … USING (VALUES …)` | Readable rows; inserts new ones and updates changed ones |
| `JOIN shop.Categories ON Code = …` | Write category codes; the join finds the real IDs |
| `GENERATE_SERIES(1, 100)` | Make many rows from a pattern |
| `WHERE NOT EXISTS` / `IF NOT EXISTS` | Re-running doesn't create duplicates |
| `CHOOSE(n, …)` | Pick the nth value from a list |
| Formulas instead of random values | The same data every time, so tests and screenshots are stable |

On versions before SQL Server 2022, make a number series with `ROW_NUMBER()`:

```sql
WITH Numbers AS (
    SELECT TOP (100) ROW_NUMBER() OVER (ORDER BY (SELECT NULL)) AS value
    FROM sys.all_objects
)
SELECT value FROM Numbers;      -- 1 … 100
```

> **Gotcha:** `RAND()` returns the **same** value for every row in one query. For a different random value per row use `ABS(CHECKSUM(NEWID())) % 100`, but remember random data changes on every run, which makes tests flaky.

For large data sets, load CSV files with `BULK INSERT` (the path is on the **server**) or the `bcp` tool, usually into a staging table first:

```sql
CREATE TABLE #CustomerImport (Name NVARCHAR(100), Email NVARCHAR(256));

BULK INSERT #CustomerImport
FROM '/var/opt/mssql/data/customers.csv'
WITH (FORMAT = 'CSV', FIRSTROW = 2);          -- skip the header row

INSERT INTO shop.Customers (Name, Email)
SELECT Name, Email FROM #CustomerImport;
```

> **Warning:** Never seed real customer data copied from production into development. It's personal data. Generate fake data instead (see [Privacy & Data Protection](/notes/security/privacy-and-data-protection)).

## Teardown scripts

### Guarding against the wrong database

Every teardown script should check where it's running before it destroys anything:

```sql
:on error exit

IF DB_NAME() NOT LIKE N'%Dev' AND DB_NAME() NOT LIKE N'%Test'
BEGIN
    DECLARE @Message NVARCHAR(200) = CONCAT(N'Refusing to tear down database ', DB_NAME());
    THROW 50000, @Message, 1;
END;
GO
```

> **Gotcha:** `THROW` stops only the current **batch**. Without `:on error exit` (or `sqlcmd -b`), the batches after the next `GO` still run, and the guard protects nothing.

### Reset the data, keep the schema

```sql
-- db/teardown/reset-data.sql   (after the guard above)
DELETE FROM shop.OrderLines;      -- children first, then parents
DELETE FROM shop.Orders;
DELETE FROM shop.Customers;
DELETE FROM shop.Products;

DBCC CHECKIDENT (N'shop.Orders', RESEED, 0);       -- next OrderId will be 1
DBCC CHECKIDENT (N'shop.Customers', RESEED, 0);
DBCC CHECKIDENT (N'shop.Products', RESEED, 0);
```

- `TRUNCATE TABLE` would be faster, but SQL Server refuses to truncate a table that **any foreign key references**, even when the other table is empty. `DELETE` in child-to-parent order works.
- `DBCC CHECKIDENT … RESEED, 0` resets the identity so re-seeded rows get the same IDs as last time.
- Reference data (`Categories`) is left alone. Add it if you want a completely empty database.

> **Gotcha:** On a table that has **never had rows**, `RESEED, 0` makes the first new ID **0**, not 1. Reseed only tables that have held data, or reseed brand-new tables to 1.

### Drop everything

```sql
-- db/teardown/drop-all.sql   (after the guard above)
DROP VIEW IF EXISTS shop.OrderSummary;
DROP TABLE IF EXISTS shop.OrderLines, shop.Orders, shop.Customers, shop.Products, shop.Categories;
DROP SCHEMA IF EXISTS shop;
```

- List tables **children first**: a table can't be dropped while a foreign key still points at it.
- SQL Server has no `DROP SCHEMA … CASCADE`. The schema must be empty, so drop its views, procedures and functions too.
- `DROP … IF EXISTS` needs SQL Server 2016 or later.

### Drop the whole database

```sql
-- db/teardown/drop-database.sql
:on error exit
USE master;
GO

IF DB_ID(N'ShopDev') IS NOT NULL
BEGIN
    ALTER DATABASE ShopDev SET SINGLE_USER WITH ROLLBACK IMMEDIATE;   -- disconnect everyone
    DROP DATABASE ShopDev;
END;

IF EXISTS (SELECT 1 FROM sys.server_principals WHERE name = N'shop_app')
    DROP LOGIN shop_app;
GO
```

You can't drop a database while anyone (including SSMS) is connected to it, hence `SINGLE_USER WITH ROLLBACK IMMEDIATE`.

## Running the scripts

```bash
# One file; -b exits with an error code on failure; -C trusts the local dev certificate
sqlcmd -S localhost -U sa -P "$SA_PASSWORD" -C -b -i db/init/00-create-database.sql
sqlcmd -S localhost -U sa -P "$SA_PASSWORD" -C -b -d ShopDev -i db/init/01-create-schema.sql
```

A `run-all.sql` can include the other files with `:r`, so SSMS (in SQLCMD Mode) or one `sqlcmd` call runs them all:

```sql
-- db/run-all.sql
:on error exit
:r db/init/01-create-schema.sql
:r db/init/02-seed-reference.sql
:r db/init/03-seed-sample.sql
```

A reset script ties it all together:

```bash
#!/usr/bin/env bash
# db/reset.sh: rebuild the local database from scratch
set -euo pipefail
DB="${1:-ShopDev}"
run() { sqlcmd -S localhost -U sa -P "$SA_PASSWORD" -C -b -d "$DB" -i "$1"; }

run db/teardown/drop-all.sql
for file in db/init/0[1-9]*.sql; do
  echo "Running $file"
  run "$file"
done
```

On Windows, PowerShell's `Invoke-Sqlcmd` (from the `SqlServer` module) runs the same files.

### With Docker

The SQL Server image has no "run these scripts on first start" folder, so start the container, wait until it accepts connections, then run your scripts:

```bash
docker run --name shop-sql -e ACCEPT_EULA=Y -e MSSQL_SA_PASSWORD="$SA_PASSWORD" \
  -p 1433:1433 -d mcr.microsoft.com/mssql/server:2022-latest

until sqlcmd -S localhost -U sa -P "$SA_PASSWORD" -C -Q "SELECT 1" > /dev/null 2>&1; do sleep 2; done
sqlcmd -S localhost -U sa -P "$SA_PASSWORD" -C -b -i db/init/00-create-database.sql
./db/reset.sh
```

To start again from nothing, remove the container: `docker rm -f shop-sql`.

### In automated tests

| Approach | How | Trade-off |
|---|---|---|
| Rebuild per test run | Run teardown + create + seed before the suite | Simple; slower for big schemas |
| Transaction per test | Begin before each test, roll back after | Very fast; can't test code that commits itself |
| Reset per test | Run `reset-data.sql` + seed, or the **Respawn** library in .NET | Reliable; a bit slower |
| Database snapshot | After seeding, `CREATE DATABASE … AS SNAPSHOT OF ShopTest`; reset with `RESTORE DATABASE ShopTest FROM DATABASE_SNAPSHOT = …` | Very fast rollback to the seeded state |
| Testcontainers | Start a throwaway SQL Server container from the test code | Real database, fully isolated |

See [Integration & End-to-End Tests](/notes/testing/integration-and-end-to-end-tests) and [Testing](/notes/dotnet-api/testing) in the .NET notes.

## Scripts vs migrations

| | Create/seed/teardown scripts | Migrations | SSDT / DACPAC |
|---|---|---|---|
| Purpose | Build a database from nothing | Change an existing database step by step | Describe the wanted schema; a tool works out the changes |
| Keeps existing data | No | Yes | Yes |
| Used for | Local development, tests, demos | Every environment | Every environment |
| Tools | sqlcmd, SSMS, shell scripts | EF Core migrations, DbUp, Flyway | `.sqlproj`, SqlPackage |

Many projects use both: migrations or SSDT define the schema, and seed scripts add development data on top. EF Core can also seed data with `HasData` or `UseSeeding` (see [Database with EF Core](/notes/dotnet-api/database-with-ef-core)).

## Quick recap

- Create, seed and teardown scripts in source control; number them to set the order.
- Idempotent: `IF DB_ID/OBJECT_ID/SCHEMA_ID … IS NULL`, `sys.indexes` checks, `CREATE OR ALTER`, `MERGE`, `WHERE NOT EXISTS`.
- Create in dependency order inside a transaction with `XACT_ABORT ON`; drop in reverse.
- Seed reference data by natural key; `IDENTITY_INSERT` for fixed IDs; `GENERATE_SERIES` and formulas for sample data.
- `TRUNCATE` is blocked by foreign keys: reset with `DELETE` + `DBCC CHECKIDENT`.
- `:on error exit` / `sqlcmd -b` so errors (and guards) really stop the script; `:r` to include files.
