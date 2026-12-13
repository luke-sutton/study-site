# Stored Procedures

> **Remember:** Call a SQL Server stored procedure with **EF Core** (`FromSql` / `SqlQuery<T>` for rows, `ExecuteSqlAsync` for none), **Dapper** (`QueryAsync<T>` / `ExecuteAsync` with `CommandType.StoredProcedure`) or plain **ADO.NET** (`SqlCommand`). **Always pass values as parameters**, map results to a DTO, and keep the calls in a repository class that endpoints and controllers use.

## Cheat sheet

| I want to… | EF Core | Dapper | ADO.NET |
|---|---|---|---|
| Rows into an entity | `db.Orders.FromSql($"EXEC dbo.Proc @Id = {id}")` | | |
| Rows into any class | `db.Database.SqlQuery<OrderSummary>($"EXEC …")` | `conn.QueryAsync<OrderSummary>("dbo.Proc", new { Id = id }, commandType: CommandType.StoredProcedure)` | `ExecuteReaderAsync()` + `reader.GetInt32(0)`… |
| No rows back | `db.Database.ExecuteSqlAsync($"EXEC …")` | `conn.ExecuteAsync(…)` | `ExecuteNonQueryAsync()` |
| One value | | `ExecuteScalarAsync<T>` | `ExecuteScalarAsync()` |
| An `OUTPUT` parameter | `SqlParameter { Direction = Output }` + `ExecuteSqlRawAsync` | `DynamicParameters` + `p.Get<int>("@NewId")` | `SqlParameter { Direction = Output }` |
| Pass `NULL` | `{(object?)value}` is fine | `null` is fine | `DBNull.Value` |
| Pass a list | | | A table-valued parameter (`SqlDbType.Structured`) |
| Use it from an endpoint | Register a repository; inject it (parameter or constructor) | Same | Same |

The examples use these procedures (see the SQL Server [Stored Procedures & Functions](/notes/mssql/stored-procedures-and-functions) page):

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

## Get rows from a procedure with EF Core

**`FromSql`** maps rows onto an entity type; **`SqlQuery<T>`** maps them onto any class:

```csharp
// Onto an entity (a DbSet)
var orders = await db.Orders
    .FromSql($"EXEC dbo.GetCustomerOrders @CustomerId = {customerId}, @From = {from}")
    .AsNoTracking()
    .ToListAsync();

// Onto any class (EF Core 8+)
public record OrderSummary(int OrderId, DateTime OrderDate, decimal Total);

var summaries = await db.Database
    .SqlQuery<OrderSummary>($"EXEC dbo.GetCustomerOrders @CustomerId = {customerId}")
    .ToListAsync();
```

The result columns must match the properties of the type.

> **Remember:** `FromSql` and `SqlQuery` turn each `{value}` in the **interpolated string** into a real SQL parameter, so they're safe from SQL injection. `FromSqlRaw` with string concatenation is **not**.

> **Gotcha:** You can't add `.Where()` after `FromSql("EXEC …")`: EF can't build SQL around an `EXEC`. Filter inside the procedure, or after `ToListAsync()`.

## Run a procedure that returns no rows

```csharp
int rowsAffected = await db.Database.ExecuteSqlAsync(
    $"EXEC dbo.ArchiveOldOrders @BeforeDate = {cutoff}");
```

## Read an output parameter with EF Core

```csharp
using System.Data;
using Microsoft.Data.SqlClient;

var newId = new SqlParameter("@NewOrderId", SqlDbType.Int) { Direction = ParameterDirection.Output };

await db.Database.ExecuteSqlRawAsync(
    "EXEC dbo.PlaceOrder @CustomerId, @Total, @NewOrderId OUTPUT",
    new SqlParameter("@CustomerId", customerId),
    new SqlParameter("@Total", total),
    newId);

int orderId = (int)newId.Value;
```

`ExecuteSqlRawAsync` is safe here because every value is a `SqlParameter`, not concatenated text.

## Call procedures with Dapper

**Dapper** is a lightweight "micro-ORM": you write the SQL (or name the procedure), and it maps results to objects. It's popular for procedure-heavy and read-heavy code:

```bash
dotnet add package Dapper
dotnet add package Microsoft.Data.SqlClient
```

```csharp
// Data/OrderRepository.cs
using System.Data;
using Dapper;
using Microsoft.Data.SqlClient;

public class OrderRepository(IConfiguration config)
{
    private SqlConnection Open() => new(config.GetConnectionString("Shop"));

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

## Use the repository from an endpoint

Register the repository, then inject it like any other service:

```csharp
// Program.cs
builder.Services.AddScoped<OrderRepository>();

public record PlaceOrderRequest(decimal Total);
```

**Minimal API:**

```csharp
app.MapGet("/customers/{customerId:int}/orders", async (int customerId, DateTime? from, OrderRepository orders) =>
    TypedResults.Ok(await orders.GetCustomerOrdersAsync(customerId, from)));

app.MapPost("/customers/{customerId:int}/orders", async (int customerId, PlaceOrderRequest request, OrderRepository orders) =>
{
    int orderId = await orders.PlaceOrderAsync(customerId, request.Total);
    return TypedResults.Created($"/orders/{orderId}", new { orderId });
});
```

**Controller:**

```csharp
[ApiController]
[Route("customers/{customerId:int}/orders")]
public class CustomerOrdersController(OrderRepository orders) : ControllerBase
{
    [HttpGet]
    public async Task<IEnumerable<OrderSummary>> List(int customerId, DateTime? from) =>
        await orders.GetCustomerOrdersAsync(customerId, from);

    [HttpPost]
    public async Task<IActionResult> Place(int customerId, PlaceOrderRequest request)
    {
        int orderId = await orders.PlaceOrderAsync(customerId, request.Total);
        return Created($"/orders/{orderId}", new { orderId });
    }
}
```

`GET /customers/7/orders?from=2026-01-01` returns the procedure's rows as JSON, with the `OrderSummary` record's camelCase names. Route values in the class's `[Route]` (`{customerId}`) bind to action parameters just like the action's own.

## Call a procedure with plain ADO.NET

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

- `ExecuteReaderAsync`: rows. `ExecuteNonQueryAsync`: no rows (returns rows affected). `ExecuteScalarAsync`: one value.
- Pass `DBNull.Value` (not `null`) for SQL `NULL`.

## Read a procedure's return value

A procedure's `RETURN` value (an integer status code) is read with a parameter whose direction is `ReturnValue`:

```csharp
var status = new SqlParameter { Direction = ParameterDirection.ReturnValue };
cmd.Parameters.Add(status);
await cmd.ExecuteNonQueryAsync();
int code = (int)status.Value;
```

## Pass a list to a procedure

A procedure that takes a user-defined **table type** receives a whole list in one **table-valued parameter**:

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

## Run several procedures in one transaction

```csharp
await using var tx = await db.Database.BeginTransactionAsync();
await db.Database.ExecuteSqlAsync($"EXEC dbo.ReserveStock @OrderId = {orderId}");
await db.Database.ExecuteSqlAsync($"EXEC dbo.ChargeCustomer @OrderId = {orderId}");
await tx.CommitAsync();       // disposing without committing rolls back
```

## How it works

### Why an API calls stored procedures

[EF Core](/notes/dotnet-api/database-with-ef-core) can write most SQL for you, so why call procedures at all? You'll meet them when:

- the database **already has** them (common in older company systems), and other apps use them too,
- a DBA owns the SQL and gives the API permission to `EXECUTE` procedures but not to read tables directly,
- a complex report or batch job is faster written and tuned in T-SQL.

The rules are the same whichever library you use: pass every value as a **parameter**, map the result to a **DTO**, and keep the call inside a repository or service so endpoints don't contain SQL.

### Which option?

| | EF Core | Dapper | ADO.NET |
|---|---|---|---|
| Effort | Lowest if you already use EF | Low | Most code |
| Mapping | Entities / `SqlQuery<T>` | Automatic to any class | Manual |
| Output params | `SqlParameter` + raw SQL | `DynamicParameters` | `SqlParameter` |
| Best for | Occasional procedure calls in an EF app | Procedure-heavy or performance-critical data access | Full control, unusual cases |

## Quick recap

- EF Core: `FromSql` / `SqlQuery<T>` for rows, `ExecuteSqlAsync` for commands; interpolated values become parameters; no `.Where()` after an `EXEC`.
- Dapper: `QueryAsync<T>` / `ExecuteAsync` with `commandType: CommandType.StoredProcedure`; `DynamicParameters` for outputs.
- ADO.NET: `SqlCommand` + `CommandType.StoredProcedure` + typed parameters; `DBNull.Value` for nulls.
- Output parameters: `ParameterDirection.Output`; return values: `ParameterDirection.ReturnValue`; lists: table-valued parameters.
- Keep calls in a registered repository; inject it as a parameter (Minimal API) or in the constructor (controller). Never concatenate user input into SQL.
