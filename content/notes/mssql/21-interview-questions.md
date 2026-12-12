# Interview Questions

> **Remember:** SQL interviews mix **query writing** (joins, grouping, window functions) with **design** (keys, normalisation), **performance** (indexes, execution plans) and **transactions** (ACID, isolation, deadlocks).

## Basics

### What is the difference between a primary key and a foreign key?
A primary key uniquely identifies each row in its table (unique, not null, one per table). A foreign key is a column that must match a key in another table, which keeps relationships valid. → [Keys, Relationships & Normalisation](/notes/mssql/keys-relationships-normalisation)

### `VARCHAR` vs `NVARCHAR`?
`NVARCHAR` stores Unicode and works for every language; `VARCHAR` stores single-byte code-page text. Use `NVARCHAR` for text people type and write literals as `N'…'`. → [Tables & Data Types](/notes/mssql/tables-and-data-types)

### Why shouldn't you store money in `FLOAT`?
`FLOAT` is approximate, so decimals like 0.1 can't be stored exactly and totals drift. Use `DECIMAL(p, s)`.

### Why does `WHERE Phone = NULL` return nothing?
`NULL` means unknown, so any comparison with it is unknown, not true. Use `IS NULL` / `IS NOT NULL`. → [Selecting & Filtering Rows](/notes/mssql/selecting-and-filtering)

### `DELETE` vs `TRUNCATE` vs `DROP`?
`DELETE` removes chosen rows (logged per row, fires triggers); `TRUNCATE` removes all rows quickly and resets `IDENTITY`; `DROP` removes the table itself. → [Inserting, Updating & Deleting](/notes/mssql/inserting-updating-deleting)

### How do you get the ID of a row you just inserted?
`OUTPUT inserted.Id` in the `INSERT`, or `SCOPE_IDENTITY()` afterwards. Avoid `@@IDENTITY`, which can return an ID created by a trigger.

## Writing queries

### What is the logical order of a `SELECT`?
`FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → TOP/OFFSET`. That's why a `SELECT` alias can't be used in `WHERE`. → [Aggregates & Grouping](/notes/mssql/aggregates-and-grouping)

### `WHERE` vs `HAVING`?
`WHERE` filters **rows** before grouping; `HAVING` filters **groups** after aggregation.

### `COUNT(*)` vs `COUNT(column)`?
`COUNT(*)` counts rows; `COUNT(column)` counts non-`NULL` values in that column.

### Explain the join types.
INNER: matching rows only. LEFT: all left rows plus matches (`NULL`s otherwise). RIGHT: the reverse. FULL: everything from both. CROSS: every combination. → [Joins](/notes/mssql/joins)

### How do you find rows with no match (e.g. customers with no orders)?
`LEFT JOIN` and filter `WHERE o.OrderId IS NULL`, or `NOT EXISTS`. Avoid `NOT IN` with a subquery that might return `NULL`. → [Subqueries & Set Operators](/notes/mssql/subqueries-and-set-operators)

### `UNION` vs `UNION ALL`?
`UNION` removes duplicates (extra work); `UNION ALL` keeps them and is faster.

### What are window functions?
Functions like `ROW_NUMBER`, `RANK`, `SUM() OVER (…)` and `LAG` that calculate across related rows **without collapsing them**. Use them for rankings, running totals and "top N per group". → [CTEs & Window Functions](/notes/mssql/ctes-and-window-functions)

### `ROW_NUMBER` vs `RANK` vs `DENSE_RANK`?
For 10, 20, 20, 30: `ROW_NUMBER` gives 1, 2, 3, 4; `RANK` gives 1, 2, 2, 4; `DENSE_RANK` gives 1, 2, 2, 3.

### How do you return the top 3 products per category?
`ROW_NUMBER() OVER (PARTITION BY CategoryId ORDER BY Price DESC)` in a CTE, then `WHERE rn <= 3`.

### What is a CTE and when is a recursive one useful?
A named subquery (`WITH x AS (…)`) for one statement. Recursive CTEs walk hierarchies like org charts or category trees.

## Design

### Explain normalisation.
Organising data so each fact is stored once: 1NF (atomic values), 2NF (no partial dependency on a composite key), 3NF (no dependency between non-key columns). Denormalise only deliberately, for read performance.

### How do you model a many-to-many relationship?
A junction table holding two foreign keys, usually with a composite primary key on both.

### How do you make a create or seed script safe to run twice?
Check before creating (`IF OBJECT_ID(N'shop.Orders', N'U') IS NULL`, `CREATE OR ALTER` for views and procedures), and seed with `MERGE` or `WHERE NOT EXISTS` on a natural key. → [Create, Seed & Teardown Scripts](/notes/mssql/create-seed-and-teardown-scripts)

### Why can't you `TRUNCATE` a table to reset test data?
SQL Server won't truncate a table referenced by any foreign key. Use `DELETE` in child-to-parent order, then `DBCC CHECKIDENT (…, RESEED, 0)`.

## Performance

### Clustered vs nonclustered index?
A clustered index **is** the table, sorted by its key (one per table). Nonclustered indexes are separate structures pointing to the rows (many per table). → [Indexes](/notes/mssql/indexes)

### What is a covering index?
An index containing every column a query needs (using `INCLUDE`), which avoids key lookups.

### Why does column order matter in a composite index?
The index is sorted by the first column, then the next. An index on `(LastName, FirstName)` can seek on `LastName` but not on `FirstName` alone.

### What makes a query non-SARGable?
Wrapping an indexed column in a function or calculation (`YEAR(OrderDate) = 2024`), a leading wildcard (`LIKE '%x'`) or an implicit conversion, which prevents index seeks. → [Query Performance](/notes/mssql/query-performance)

### How do you tune a slow query?
Read the actual execution plan: look for scans on large tables, key lookups, bad row estimates and implicit conversions. Then fix indexes, make predicates SARGable and update statistics.

### What is parameter sniffing?
A cached plan is built for the first parameter values. With skewed data it can be bad for other values. Fixes: better indexes, `OPTION (RECOMPILE)`, `OPTIMIZE FOR`, Query Store plan forcing.

## Transactions

### What is ACID?
**Atomicity** (all or nothing), **Consistency** (constraints hold), **Isolation** (concurrent transactions don't interfere), **Durability** (committed data survives crashes). → [Transactions & Concurrency](/notes/mssql/transactions-and-concurrency)

### Explain isolation levels.
READ UNCOMMITTED allows dirty reads; READ COMMITTED (default) prevents them; REPEATABLE READ prevents non-repeatable reads; SERIALIZABLE prevents phantoms. SNAPSHOT/RCSI use row versions so readers don't block writers.

### Why is `NOLOCK` dangerous?
It reads uncommitted data and can return duplicated or missing rows. Fix blocking with indexes, short transactions or RCSI instead.

### What is a deadlock and how do you reduce them?
Two sessions each waiting for the other's lock; SQL Server kills one (error 1205). Access tables in a consistent order, keep transactions short, index well and retry the victim.

### Why use `SET XACT_ABORT ON`?
Without it, some errors fail only one statement and the transaction can commit partial work. With it, most runtime errors roll back the whole transaction.

## Programmability

### What is a view and why use one?
A saved `SELECT` queried like a table. It simplifies complex joins, hides columns or rows for security and gives a stable interface. It stores no data unless it's indexed. → [Views](/notes/mssql/views)

### What is an indexed view?
A view with `SCHEMABINDING` and a unique clustered index, so its results are stored and maintained automatically. Reads of expensive aggregates are fast, but writes get slower.

### Stored procedure vs function?
Procedures can modify data, use transactions and return multiple result sets, `OUTPUT` parameters and a return code. Functions return a value or table, can be used inside queries and can't modify data. → [Stored Procedures & Functions](/notes/mssql/stored-procedures-and-functions)

### Why use stored procedures?
Security (grant `EXECUTE` without table access), fewer round trips, plan reuse and one place for data rules. Downsides: logic split from the app, harder to test and version.

### How do triggers work in SQL Server?
They fire once per **statement** (not per row) and read the changed rows from `inserted` and `deleted`. Write them set-based and keep them few. → [Triggers](/notes/mssql/triggers)

### Temp table vs table variable?
Temp tables have statistics and any indexes, so they suit larger sets; table variables suit small sets and aren't undone by `ROLLBACK`. → [T-SQL Programming](/notes/mssql/t-sql-programming)

### How do you run dynamic SQL safely?
`sp_executesql` with parameters for values; whitelist identifiers and wrap them in `QUOTENAME`. Never concatenate user input.

### What is a temporal table?
A system-versioned table that keeps every past version of each row, queried with `FOR SYSTEM_TIME AS OF`. → [JSON, Temporal Tables & More](/notes/mssql/json-temporal-and-more)

### Login vs user?
A login authenticates to the server; a user maps that login into a database, where roles and grants apply. → [Security & Administration](/notes/mssql/security-and-administration)

### What are the recovery models?
Simple (no log backups, restore to last backup), Full (log backups, point-in-time restore) and Bulk-logged.

## Quick recap

- Basics: keys, types, `NULL`, `DELETE`/`TRUNCATE`/`DROP`, getting new IDs.
- Queries: logical order, `WHERE` vs `HAVING`, joins, anti-joins, window functions, top N per group.
- Design: normalisation and junction tables.
- Performance: clustered vs nonclustered, covering, SARGable, plans, parameter sniffing.
- Transactions: ACID, isolation, `NOLOCK`, deadlocks, `XACT_ABORT`.
- Programmability: views, procedures vs functions, triggers, dynamic SQL, temporal tables, security, backups.
