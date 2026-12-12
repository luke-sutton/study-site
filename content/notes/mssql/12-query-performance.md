# Query Performance

> **Remember:** To fix a slow query, **read its actual execution plan**. Look for scans on big tables, key lookups, and estimated rows far from actual rows. Then make predicates **SARGable**, add the right index, and keep statistics fresh.

## How a query runs

1. **Parse** the T-SQL.
2. **Optimise**: the optimiser uses statistics to estimate row counts and picks the cheapest plan it finds.
3. **Cache** the plan so later runs reuse it.
4. **Execute** the plan.

## Reading execution plans

In SSMS, turn on **Include Actual Execution Plan** (Ctrl+M) and run the query. Read the plan **right to left**: data flows from the operators on the right into the `SELECT` on the left.

| Operator | Meaning |
|---|---|
| **Index Seek** | Jumps to matching rows (good) |
| **Index Scan / Table Scan / Clustered Index Scan** | Reads everything (bad on big tables, fine on tiny ones) |
| **Key Lookup** | Fetches extra columns from the clustered index for each row; often fixable with `INCLUDE` |
| **Nested Loops** | For each outer row, look up inner rows (good for small inputs) |
| **Hash Match** | Builds a hash table (big unsorted joins or aggregates) |
| **Merge Join** | Both inputs sorted on the join key |
| **Sort** | Expensive on large inputs; an index in the right order avoids it |

Warning signs:

- **Estimated vs actual rows** far apart (stale statistics, parameter sniffing, functions on columns).
- Yellow warning triangles: implicit conversions, spills to tempdb, missing index hints.
- Fat arrows: lots of rows flowing between operators.

```sql
SET STATISTICS IO, TIME ON;    -- shows logical reads and CPU time in the Messages tab
```

**Logical reads** (pages read from memory) is the best number for comparing two versions of a query.

## SARGable predicates

A predicate is **SARGable** (Search ARGument-able) if SQL Server can use an index **seek** for it. Wrapping the column in a function or calculation prevents that:

```sql
-- ❌ Not SARGable: the column is inside a function or calculation
WHERE YEAR(OrderDate) = 2024
WHERE LEFT(Name, 3) = 'Pro'
WHERE Price * 1.2 > 100
WHERE ISNULL(Status, '') = 'Open'

-- ✅ SARGable: the bare column on one side
WHERE OrderDate >= '2024-01-01' AND OrderDate < '2025-01-01'
WHERE Name LIKE 'Pro%'          -- a leading wildcard '%Pro' is NOT sargable
WHERE Price > 100 / 1.2
WHERE Status = 'Open'
```

### Implicit conversions

Comparing a `VARCHAR` column with an `NVARCHAR` value (`N'abc'`, or a .NET `string` parameter) converts the **column**, which can turn a seek into a scan. Match parameter types to column types.

## Statistics

Statistics are histograms of the values in a column or index. The optimiser uses them to estimate how many rows each step returns. That decides seek vs scan and the join type.

- Auto-created and auto-updated by default.
- After big data loads, run `UPDATE STATISTICS dbo.Orders;` yourself.
- Bad estimates → bad plans.

## Parameter sniffing

A cached plan is built for the **first** parameter values used. If data is skewed (one customer with 5 orders, another with 5 million), a plan that suits one can be terrible for the other.

Fixes, from lightest to heaviest:

- Better indexes, so the plan choice matters less.
- `OPTION (RECOMPILE)` on the problem statement: a fresh plan each time, at the cost of extra CPU.
- `OPTION (OPTIMIZE FOR (@CustomerId UNKNOWN))` or for a typical value.
- **Query Store** plan forcing.

## Query Store

Query Store (on by default in SQL Server 2022 and Azure SQL) records queries, their plans and runtime stats over time. Use it to:

- Find the most expensive queries.
- Spot **plan regressions** (a query got slower after its plan changed).
- **Force** a known good plan.

## Common anti-patterns

| Anti-pattern | Better |
|---|---|
| `SELECT *` | Only the columns you need |
| Row-by-row loops and cursors | One set-based `UPDATE`/`INSERT … SELECT` |
| N+1 queries from the app | One query with a join, or a batched `IN` |
| Functions on indexed columns | Rewrite the predicate (SARGable) |
| Scalar user-defined functions per row | Inline the logic or use an inline table-valued function |
| `WITH (NOLOCK)` everywhere | Fix blocking properly (indexes, short transactions, RCSI) |
| `OR` across different columns | `UNION ALL` of two seeks, or suitable indexes |

## Performance checklist

1. Measure: actual plan + `SET STATISTICS IO, TIME ON`.
2. Find the expensive operator (scan, key lookup, sort, spill).
3. Make predicates SARGable and types matching.
4. Add or adjust indexes (composite order, `INCLUDE`, filtered).
5. Check statistics and parameter sniffing.
6. Re-measure and compare logical reads.

## Quick recap

- Read actual plans right to left; compare estimated and actual rows.
- Seeks good, big scans and key lookups suspicious; `STATISTICS IO` for logical reads.
- SARGable = bare column compared with a value; avoid functions and type mismatches.
- Statistics drive estimates; parameter sniffing makes one plan fit badly.
- Query Store finds regressions and can force plans.
