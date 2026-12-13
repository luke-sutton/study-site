# Calling Stored Procedures

> **Remember:** Many existing databases keep their logic in **stored procedures**. Call them with **EF Core** (`SqlQuery<T>`/`FromSql` for procedures that return rows, `ExecuteSql` for ones that don't), **Dapper** (you write the call, it maps the rows), or plain **ADO.NET** (`SqlCommand`). **Always pass values as parameters**, never by building the SQL string from user input, then hand the results to a view like any other data.

## When you'll meet them

MVC apps are often built on top of a database that already exists: a reporting database, an older system, a DBA team that exposes data only through procedures. The examples use these SQL Server procedures (see the MS SQL Server [Stored Procedures & Functions](/notes/mssql/stored-procedures-and-functions) page):

```sql
CREATE OR ALTER PROCEDURE dbo.GetCustomerOrders
    @CustomerId INT,
    @From DATE = NULL
AS
BEGIN
    SET NOCOUNT ON;
    SELECT OrderId, OrderDate, Total
    FROM dbo.Orders
    WHERE CustomerId = @CustomerId AND (@From IS NULL OR OrderDate >= @From);
END;

CREATE OR ALTER PROCEDURE dbo.PlaceOrder
    @CustomerId INT,
    @Total DECIMAL(10, 2),
    @NewOrderId INT OUTPUT
AS
BEGIN
    SET NOCOUNT ON;
    INSERT INTO dbo.Orders (CustomerId, Total) VALUES (@CustomerId, @Total);
    SET @NewOrderId = SCOPE_IDENTITY();
END;
```

## Option 1: EF Core

If the app already uses [Entity Framework Core](/notes/dotnet-mvc/entity-framework-core), call procedures through its `DbContext`.

### A procedure that returns rows

```csharp
public record OrderSummary(int OrderId, DateTime OrderDate, decimal Total);

public class OrderReportService(AppDbContext db)
{
    // Map rows onto any class (EF Core 8+): the columns must match the properties
    public Task<List<OrderSummary>> GetCustomerOrdersAsync(int customerId, DateTime? from) =>
        db.Database
            .SqlQuery<OrderSummary>($"EXEC dbo.GetCustomerOrders @CustomerId = {customerId}, @From = {from}")
            .ToListAsync();

    // Or onto an entity type, through its DbSet
    public Task<List<Product>> GetBestSellersAsync(int top) =>
        db.Products
            .FromSql($"EXEC dbo.GetBestSellers @Top = {top}")
            .AsNoTracking()
            .ToListAsync();
}
```

> **Remember:** `SqlQuery` and `FromSql` turn each `{value}` in the **interpolated string** into a real SQL parameter, so they're safe from SQL injection. `FromSqlRaw` with a string you've concatenated yourself is **not**.

> **Gotcha:** You can't add LINQ operators such as `.Where()` after `FromSql("EXEC …")`: EF Core can't wrap SQL around an `EXEC`. Filter inside the procedure (with a parameter), or after `ToListAsync()`.

### A procedure that doesn't return rows

```csharp
int rowsAffected = await db.Database.ExecuteSqlAsync(
    $"EXEC dbo.ArchiveOldOrders @BeforeDate = {cutoff}");
```

### Output parameters

```csharp
var newId = new SqlParameter("@NewOrderId", SqlDbType.Int) { Direction = ParameterDirection.Output };

await db.Database.ExecuteSqlRawAsync(
    "EXEC dbo.PlaceOrder @CustomerId, @Total, @NewOrderId OUTPUT",
    new SqlParameter("@CustomerId", customerId),
    new SqlParameter("@Total", total),
    newId);

int orderId = (int)newId.Value;
```

`ExecuteSqlRaw` is safe here because every value is passed as a `SqlParameter`, never glued into the string.

## Option 2: Dapper

**Dapper** is a small, fast "micro-ORM": you write the SQL (or name the procedure) and it maps the rows onto your classes. It's popular for procedure-heavy and read-heavy code.

```bash
dotnet add package Dapper
dotnet add package Microsoft.Data.SqlClient
```

```csharp
using Dapper;
using Microsoft.Data.SqlClient;

public class OrderRepository(IConfiguration config)
{
    private SqlConnection Open() => new(config.GetConnectionString("Orders"));

    public async Task<IEnumerable<OrderSummary>> GetCustomerOrdersAsync(int customerId, DateTime? from)
    {
        using var conn = Open();
        return await conn.QueryAsync<OrderSummary>(
            "dbo.GetCustomerOrders",
            new { CustomerId = customerId, From = from },       // anonymous object → parameters
            commandType: CommandType.StoredProcedure);
    }

    public async Task<int> PlaceOrderAsync(int customerId, decimal total)
    {
        using var conn = Open();
        var p = new DynamicParameters();
        p.Add("@CustomerId", customerId);
        p.Add("@Total", total);
        p.Add("@NewOrderId", dbType: DbType.Int32, direction: ParameterDirection.Output);

        await conn.ExecuteAsync("dbo.PlaceOrder", p, commandType: CommandType.StoredProcedure);
        return p.Get<int>("@NewOrderId");
    }
}
```

| Dapper method | Use for |
|---|---|
| `QueryAsync<T>` | Many rows |
| `QuerySingleOrDefaultAsync<T>` | Zero or one row |
| `ExecuteAsync` | No rows returned (returns rows affected) |
| `ExecuteScalarAsync<T>` | A single value |
| `QueryMultipleAsync` | Several result sets from one procedure |

Register the repository like any other service: `builder.Services.AddScoped<OrderRepository>();`.

## Option 3: ADO.NET (`SqlCommand`)

The low-level API that EF Core and Dapper are built on. More code, full control:

```csharp
await using var conn = new SqlConnection(connectionString);
await conn.OpenAsync();

await using var cmd = new SqlCommand("dbo.GetCustomerOrders", conn)
{
    CommandType = CommandType.StoredProcedure
};
cmd.Parameters.Add("@CustomerId", SqlDbType.Int).Value = customerId;
cmd.Parameters.Add("@From", SqlDbType.Date).Value = (object?)from ?? DBNull.Value;   // null → DBNull

var results = new List<OrderSummary>();
await using var reader = await cmd.ExecuteReaderAsync();
while (await reader.ReadAsync())
{
    results.Add(new OrderSummary(
        reader.GetInt32(0),
        reader.GetDateTime(1),
        reader.GetDecimal(2)));
}
```

- `ExecuteReaderAsync`: rows. `ExecuteNonQueryAsync`: no rows (returns rows affected). `ExecuteScalarAsync`: one value.
- Pass `DBNull.Value`, not `null`, for SQL `NULL`.

## Showing the results on a page

Whichever option you use, the controller just calls the service and passes the rows to a view:

```csharp
public class ReportsController(OrderReportService reports) : Controller
{
    // GET /Reports/CustomerOrders/7?from=2026-01-01
    public async Task<IActionResult> CustomerOrders(int id, DateTime? from)
    {
        var orders = await reports.GetCustomerOrdersAsync(id, from);
        return View(orders);
    }
}
```

```cshtml
@model List<OrderSummary>

<table>
    <thead><tr><th>Order</th><th>Date</th><th>Total</th></tr></thead>
    <tbody>
        @foreach (var o in Model)
        {
            <tr><td>@o.OrderId</td><td>@o.OrderDate.ToString("d MMM yyyy")</td><td>@o.Total.ToString("C")</td></tr>
        }
    </tbody>
</table>
```

## Return values and table-valued parameters

A procedure's `RETURN` value (an integer status code) is read with a parameter whose direction is `ReturnValue`:

```csharp
var status = new SqlParameter { Direction = ParameterDirection.ReturnValue };
cmd.Parameters.Add(status);
await cmd.ExecuteNonQueryAsync();
int code = (int)status.Value;
```

To pass a whole list (for example, the products ticked on a form) to a procedure that takes a user-defined table type:

```csharp
var table = new DataTable();
table.Columns.Add("ProductId", typeof(int));
foreach (var id in productIds) table.Rows.Add(id);

cmd.Parameters.Add(new SqlParameter("@ProductIds", SqlDbType.Structured)
{
    TypeName = "dbo.IntList",
    Value = table
});
```

## Several calls in one transaction

```csharp
await using var tx = await db.Database.BeginTransactionAsync();
await db.Database.ExecuteSqlAsync($"EXEC dbo.ReserveStock @OrderId = {orderId}");
await db.Database.ExecuteSqlAsync($"EXEC dbo.ChargeCustomer @OrderId = {orderId}");
await tx.CommitAsync();       // disposing without committing rolls back
```

## Which option?

| | EF Core | Dapper | ADO.NET |
|---|---|---|---|
| Effort | Lowest if you already use EF Core | Low | Most code |
| Mapping | `SqlQuery<T>` / entities | Automatic, to any class | By hand |
| Output parameters | `SqlParameter` + raw SQL | `DynamicParameters` | `SqlParameter` |
| Best for | The odd procedure in an EF Core app | Procedure-heavy or performance-critical code | Full control, unusual cases |

## Quick recap

- EF Core: `SqlQuery<T>`/`FromSql` for rows, `ExecuteSql` for commands; interpolated values become parameters; no `.Where()` after `EXEC`.
- Dapper: `QueryAsync<T>`/`ExecuteAsync` with `commandType: CommandType.StoredProcedure`; `DynamicParameters` for output values.
- ADO.NET: `SqlCommand` + `CommandType.StoredProcedure` + typed parameters; `DBNull.Value` for nulls.
- Put the calls in a service; the controller passes the results to a view.
- Never concatenate user input into SQL.
