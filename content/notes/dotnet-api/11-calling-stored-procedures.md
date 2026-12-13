# Calling Stored Procedures

> **Remember:** From .NET you can call a SQL Server stored procedure with **EF Core** (`FromSql` for procedures that return rows, `ExecuteSql` for ones that don't), **Dapper** (simple and fast), or plain **ADO.NET** (`SqlCommand`). **Always pass values as parameters** — never build the SQL string from user input.

The examples use these procedures (see the MS SQL Server [Stored Procedures & Functions](/notes/mssql/stored-procedures-and-functions) page):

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

## Why an API calls stored procedures

[Entity Framework Core](/notes/dotnet-api/entity-framework-core) can write most SQL for you, so why call procedures at all? You'll meet them when:

- the database **already has** them (common in older company systems), and other apps use them too,
- a DBA owns the SQL and gives the API permission to `EXECUTE` procedures but not to read tables directly,
- a complex report or batch job is faster written and tuned in T-SQL.

The rules are the same whichever library you use: pass every value as a **parameter**, map the result to a **DTO**, and keep the call inside a repository or service so endpoints don't contain SQL.

## Option 1: EF Core

### A procedure that returns rows → `FromSql` / `SqlQuery`

```csharp
// Map results onto an entity type (DbSet)
var orders = await db.Orders
    .FromSql($"EXEC dbo.GetCustomerOrders @CustomerId = {customerId}, @From = {from}")
    .AsNoTracking()
    .ToListAsync();

// Map results onto any class that isn't an entity (EF Core 8+)
public record OrderSummary(int OrderId, DateTime OrderDate, decimal Total);

var summaries = await db.Database
    .SqlQuery<OrderSummary>($"EXEC dbo.GetCustomerOrders @CustomerId = {customerId}")
    .ToListAsync();
```

> **Remember:** `FromSql` and `SqlQuery` turn each `{value}` in the **interpolated string** into a real SQL parameter — they're safe from SQL injection. `FromSqlRaw` with string concatenation is **not**.

> **Gotcha:** You can't add LINQ operators like `.Where()` after `FromSql("EXEC ...")` — EF can't compose SQL around an `EXEC`. Filter inside the procedure or after `ToListAsync()`.

The result columns must match the properties of the type you map to.

### A procedure that doesn't return rows → `ExecuteSql`

```csharp
int rowsAffected = await db.Database.ExecuteSqlAsync(
    $"EXEC dbo.ArchiveOldOrders @BeforeDate = {cutoff}");
```

### Output parameters with EF Core

```csharp
var newId = new SqlParameter("@NewOrderId", SqlDbType.Int) { Direction = ParameterDirection.Output };

await db.Database.ExecuteSqlRawAsync(
    "EXEC dbo.PlaceOrder @CustomerId, @Total, @NewOrderId OUTPUT",
    new SqlParameter("@CustomerId", customerId),
    new SqlParameter("@Total", total),
    newId);

int orderId = (int)newId.Value;
```

`ExecuteSqlRaw` is safe here because every value is passed as a `SqlParameter`, not concatenated.

## Option 2: Dapper

**Dapper** is a lightweight "micro-ORM": you write the SQL, it maps results to objects. Very popular for stored procedures and read-heavy queries.

```bash
dotnet add package Dapper
dotnet add package Microsoft.Data.SqlClient
```

```csharp
using Dapper;
using Microsoft.Data.SqlClient;

public class OrderRepository(IConfiguration config)
{
    private SqlConnection Open() => new(config.GetConnectionString("Default"));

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

### Using it from an endpoint

Register the repository and call it like any other service:

```csharp
builder.Services.AddScoped<OrderRepository>();

app.MapGet("/customers/{customerId:int}/orders", async (int customerId, DateTime? from, OrderRepository orders) =>
    TypedResults.Ok(await orders.GetCustomerOrdersAsync(customerId, from)));

app.MapPost("/customers/{customerId:int}/orders", async (int customerId, PlaceOrderRequest request, OrderRepository orders) =>
{
    int orderId = await orders.PlaceOrderAsync(customerId, request.Total);
    return TypedResults.Created($"/orders/{orderId}", new { orderId });
});

public record PlaceOrderRequest(decimal Total);
```

`GET /customers/7/orders?from=2026-01-01` returns the procedure's rows as JSON, using the `OrderSummary` record's camelCase names.

## Option 3: ADO.NET (SqlCommand)

The low-level API that EF Core and Dapper are built on:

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

- `ExecuteReaderAsync` — rows. `ExecuteNonQueryAsync` — no rows (returns rows affected). `ExecuteScalarAsync` — one value.
- Pass `DBNull.Value` (not `null`) for SQL NULL.

## Return values

A procedure's `RETURN` value (an integer status code) is read with a parameter whose direction is `ReturnValue`:

```csharp
var status = new SqlParameter { Direction = ParameterDirection.ReturnValue };
cmd.Parameters.Add(status);
await cmd.ExecuteNonQueryAsync();
int code = (int)status.Value;
```

## Table-valued parameters

Pass a whole list to a procedure that takes a user-defined table type:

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

## Transactions across several calls

```csharp
await using var tx = await db.Database.BeginTransactionAsync();
await db.Database.ExecuteSqlAsync($"EXEC dbo.ReserveStock @OrderId = {orderId}");
await db.Database.ExecuteSqlAsync($"EXEC dbo.ChargeCustomer @OrderId = {orderId}");
await tx.CommitAsync();       // disposing without committing rolls back
```

## Which option?

| | EF Core | Dapper | ADO.NET |
|---|---|---|---|
| Effort | Lowest if you already use EF | Low | Most code |
| Mapping | Entities / `SqlQuery<T>` | Automatic to any class | Manual |
| Output params | `SqlParameter` + raw SQL | `DynamicParameters` | `SqlParameter` |
| Best for | Occasional procedure calls in an EF app | Procedure-heavy or performance-critical data access | Full control, unusual cases |

## Quick recap

- EF Core: `FromSql` / `SqlQuery<T>` for rows, `ExecuteSql` for commands — interpolated values become parameters.
- Dapper: `QueryAsync<T>` / `ExecuteAsync` with `commandType: CommandType.StoredProcedure`.
- ADO.NET: `SqlCommand` + `CommandType.StoredProcedure` + typed parameters; `DBNull.Value` for nulls.
- Output parameters: `ParameterDirection.Output`; never concatenate user input into SQL.
