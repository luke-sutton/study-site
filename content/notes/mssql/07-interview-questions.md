# Interview Questions

> **Remember:** SQL interviews mix **query writing** (joins, grouping, window functions) with **performance** (indexes, execution plans) and **transactions** (ACID, isolation, deadlocks).

### What is the logical order of a SELECT?
`FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → TOP/OFFSET`. That's why a SELECT alias can't be used in WHERE. → [Querying Basics](/notes/mssql/querying-basics)

### `WHERE` vs `HAVING`?
`WHERE` filters **rows** before grouping; `HAVING` filters **groups** after aggregation.

### Explain the join types.
INNER: matching rows only. LEFT: all left rows plus matches (NULLs otherwise). RIGHT: the reverse. FULL: everything from both. CROSS: every combination. → [Joins, Subqueries & CTEs](/notes/mssql/joins-subqueries-ctes)

### How do you find rows with no match (e.g. customers with no orders)?
`LEFT JOIN` and filter `WHERE o.OrderId IS NULL`, or `NOT EXISTS`. Avoid `NOT IN` with a subquery that might return NULL.

### `UNION` vs `UNION ALL`?
`UNION` removes duplicates (extra work); `UNION ALL` keeps them and is faster.

### `DELETE` vs `TRUNCATE` vs `DROP`?
`DELETE` removes chosen rows (logged, fires triggers); `TRUNCATE` removes all rows quickly and resets IDENTITY; `DROP` removes the table entirely.

### What are window functions?
Functions like `ROW_NUMBER`, `RANK`, `SUM() OVER (...)` and `LAG` that calculate across related rows **without collapsing them**. Use them for rankings, running totals and "top N per group".

### Clustered vs nonclustered index?
A clustered index **is** the table, sorted by its key (one per table). Nonclustered indexes are separate structures pointing to the rows (many per table). → [Design, Indexes & Performance](/notes/mssql/design-indexes-performance)

### What is a covering index?
An index containing every column a query needs (using `INCLUDE`), avoiding key lookups.

### What makes a query non-SARGable?
Wrapping an indexed column in a function or calculation (`YEAR(OrderDate) = 2024`) or using a leading wildcard (`LIKE '%x'`), which prevents index seeks.

### Explain normalisation.
Organising data to reduce duplication: 1NF (atomic values), 2NF (no partial dependency on a composite key), 3NF (no dependency between non-key columns).

### What is ACID?
**Atomicity** (all or nothing), **Consistency** (constraints hold), **Isolation** (concurrent transactions don't interfere), **Durability** (committed data survives crashes). → [Functions, Transactions & Concurrency](/notes/mssql/functions-transactions-and-concurrency)

### Explain isolation levels.
READ UNCOMMITTED allows dirty reads; READ COMMITTED (default) prevents them; REPEATABLE READ prevents non-repeatable reads; SERIALIZABLE prevents phantoms. SNAPSHOT/RCSI use row versions so readers don't block writers.

### What is a deadlock and how do you reduce them?
Two sessions each waiting for the other's lock; SQL Server kills one. Access tables in a consistent order, keep transactions short, index well, and retry the victim.

### Stored procedure vs function?
Procedures can modify data and return multiple result sets; functions return a value or table, can be used in SELECT, and can't modify data.

### How do you tune a slow query?
Read the actual execution plan: look for scans on large tables, key lookups, bad row estimates and implicit conversions; then fix indexes, make predicates SARGable, and update statistics.

### What are the ways a stored procedure can return data?
Result sets (any `SELECT`), `OUTPUT` parameters for scalar values like a new ID, and a `RETURN` integer for status. The caller must mark output parameters with `OUTPUT` too. → [Stored Procedures](/notes/mssql/stored-procedures)

### Why use stored procedures?
Security (grant `EXECUTE` without table access), fewer round trips, plan reuse, and one place for data rules. Downsides: logic split from the app and harder to test and version.

### How do you handle errors in a stored procedure?
`SET XACT_ABORT ON`, wrap the work in `BEGIN TRY … BEGIN TRANSACTION … COMMIT`, and in `BEGIN CATCH` roll back if `@@TRANCOUNT > 0` and `THROW;` to re-raise.

### What is a view and why use one?
A saved `SELECT` queried like a table. It simplifies complex joins, hides columns or rows for security, and gives a stable interface. It stores no data unless it's indexed. → [Views](/notes/mssql/views)

### What is an indexed view?
A view with `SCHEMABINDING` and a unique clustered index, so its results are stored and maintained automatically — fast reads of expensive aggregates at the cost of slower writes.

### View vs stored procedure vs function?
Views have no parameters but can be joined; inline table-valued functions are "views with parameters"; procedures can modify data and use transactions but can't be used in a `FROM` clause.

## Quick recap

- Logical order; WHERE vs HAVING; joins; anti-joins; window functions.
- Clustered vs nonclustered; covering indexes; SARGability.
- Normalisation; ACID; isolation levels; deadlocks; query tuning.
- Procedures: result sets, OUTPUT, RETURN; TRY…CATCH + XACT_ABORT. Views: simplify and secure; indexed views store results.
