# Indexes

> **Remember:** An index is a sorted copy of some columns that lets SQL Server **seek** straight to rows instead of **scanning** the whole table. A **clustered index** *is* the table, sorted by its key (one per table). A **nonclustered index** is a separate structure pointing back to the rows (many per table).

## Why indexes matter

Without an index, `WHERE Email = 'ann@example.com'` has to read every row (a **scan**). With an index on `Email`, SQL Server walks a **B-tree** (a balanced tree of sorted pages) and finds the row in a few page reads (a **seek**), like using a book's index instead of reading every page.

The trade-off: every `INSERT`, `UPDATE` and `DELETE` must also update each index, and indexes use disk and memory.

## Clustered vs nonclustered

| | Clustered | Nonclustered |
|---|---|---|
| Per table | **One** | Many (up to 999) |
| Stores | The actual rows, in key order | Key columns + a pointer to the row |
| Created by default | `PRIMARY KEY` | `UNIQUE` constraints |
| Pointer back to the row | — | The clustered key (or a row ID for a heap) |

A table without a clustered index is a **heap**.

> **Tip:** A good clustered key is **narrow, unique, static and ever-increasing**, such as an `INT IDENTITY`. Random GUIDs (`NEWID()`) cause page splits and fragmentation. Use `NEWSEQUENTIALID()` or a `BIGINT` if you can.

## Creating indexes with `CREATE INDEX`

```sql
CREATE NONCLUSTERED INDEX IX_Orders_CustomerId
    ON dbo.Orders (CustomerId);

CREATE INDEX IX_Orders_Customer_Date
    ON dbo.Orders (CustomerId, OrderDate DESC)     -- composite
    INCLUDE (Total);                               -- covering column

CREATE UNIQUE INDEX UX_Users_Email ON dbo.Users (Email);

CREATE INDEX IX_Orders_Open
    ON dbo.Orders (CreatedAt)
    WHERE Status = 'Open';                         -- filtered index

DROP INDEX IX_Orders_Open ON dbo.Orders;
```

## Composite indexes and column order

An index on `(LastName, FirstName)` is sorted by `LastName` first, like a phone book.

| Query | Can seek? |
|---|---|
| `WHERE LastName = 'Smith'` | ✅ |
| `WHERE LastName = 'Smith' AND FirstName = 'Ann'` | ✅ |
| `WHERE FirstName = 'Ann'` | ❌ Not the leading column, so a scan |

This is the **leftmost prefix rule**. Put equality columns first, then range or sort columns.

## Covering indexes and key lookups

If a nonclustered index has every column the query needs, SQL Server answers from the index alone. That's a **covering index**. Otherwise it does a **key lookup** back to the clustered index for every matching row, which gets expensive for many rows.

```sql
-- Query: SELECT OrderDate, Total FROM dbo.Orders WHERE CustomerId = 7
CREATE INDEX IX_Orders_CustomerId ON dbo.Orders (CustomerId) INCLUDE (OrderDate, Total);
```

`INCLUDE` columns are stored in the index's leaf pages but aren't part of the sort key. That keeps the key small.

### When the optimiser scans anyway

An index seek plus a key lookup per row is only cheap when **few rows match**. Each lookup is a separate trip into the clustered index, so if a filter matches most of the table, thousands of lookups cost more than reading the whole table once. The optimiser uses **statistics** (see [Query Performance](/notes/mssql/query-performance#statistics)) to estimate how many rows match and picks the cheaper plan.

```sql
-- IX_Orders_Status exists, but 90,000 of the 100,000 orders are 'Paid':
SELECT OrderId, CustomerId, Total FROM dbo.Orders WHERE Status = 'Paid';
-- The plan scans the clustered index: one pass beats 90,000 key lookups.
-- For WHERE Status = 'Refunded' (rare), it seeks the index and looks up each row.
```

> **Note:** A scan in the plan isn't always a problem. It's the right choice when the filter isn't selective. A covering index (no lookups needed) can still make a seek worth it.

## Filtered indexes

An index with a `WHERE` covers only some rows. It's smaller and faster for queries that use the same filter, for example open orders or rows `WHERE DeletedAt IS NULL`.

## Columnstore indexes

A **columnstore** index stores data by **column**, compressed. It's ideal for analytics that scan millions of rows and aggregate a few columns, and poor for single-row lookups.

```sql
CREATE NONCLUSTERED COLUMNSTORE INDEX NCCI_Sales ON dbo.Sales (ProductId, SaleDate, Amount);
```

## When to add an index

Good candidates:

- Columns in `WHERE`, `JOIN … ON` and `ORDER BY` of frequent queries.
- **Foreign key** columns (not indexed automatically).
- Columns that must be unique (use a unique index or constraint).

Be careful with:

- Low-selectivity columns on their own (`IsActive` with two values). A filtered or composite index usually works better.
- Write-heavy tables with many indexes.
- Duplicate or overlapping indexes: `(A)` is redundant if `(A, B)` exists.

## Maintenance

- **Fragmentation**: pages out of order after many inserts/updates. `ALTER INDEX … REORGANIZE` (light) or `REBUILD` (full).
- **Statistics** describe the data distribution and drive the optimiser's estimates; they're updated automatically, or with `UPDATE STATISTICS`.
- Find unused indexes with `sys.dm_db_index_usage_stats` and missing ones with the missing-index DMVs. Treat those suggestions as hints, not orders.

## Quick recap

- Seek = jump to rows via the B-tree; scan = read everything.
- One clustered index (the table itself); many nonclustered indexes pointing to it.
- Composite index column order matters (leftmost prefix).
- `INCLUDE` makes covering indexes and avoids key lookups; `WHERE` makes filtered indexes.
- If most rows match a filter, a scan beats an index seek plus thousands of key lookups.
- Indexes speed reads but slow writes; index foreign keys; columnstore for analytics.
