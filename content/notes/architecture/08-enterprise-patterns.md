# Enterprise Patterns

> **Remember:** Enterprise patterns come from building business applications: **Repository** hides data access, **Unit of Work** saves changes together, **Dependency Injection** supplies dependencies, **CQRS** separates reads from writes, **Specification** names business rules, and the **Result** pattern returns success or failure without exceptions.

These come from building business applications rather than the Gang of Four book. Examples are in C#, where you'll use them most.

## Repository

**Problem:** Data access code (SQL, EF Core queries) gets scattered through business logic and is hard to test.

```csharp
public record Customer(int Id, string Name, string Email);

public interface ICustomerRepository
{
    Task<Customer?> GetByIdAsync(int id);
    Task<IReadOnlyList<Customer>> SearchAsync(string name);
    Task AddAsync(Customer customer);
}

// An in-memory implementation — handy for tests; a real one would use EF Core or Dapper
public class InMemoryCustomerRepository : ICustomerRepository
{
    private readonly List<Customer> _items = [];
    public Task<Customer?> GetByIdAsync(int id) => Task.FromResult(_items.FirstOrDefault(c => c.Id == id));
    public Task<IReadOnlyList<Customer>> SearchAsync(string name) =>
        Task.FromResult<IReadOnlyList<Customer>>(_items.Where(c => c.Name.Contains(name)).ToList());
    public Task AddAsync(Customer customer) { _items.Add(customer); return Task.CompletedTask; }
}

// Usage — business code depends on the interface
ICustomerRepository repo = new InMemoryCustomerRepository();
await repo.AddAsync(new Customer(1, "Ann", "ann@example.com"));
var ann = await repo.GetByIdAsync(1);
```

> **Note:** EF Core's `DbSet<T>` already acts like a repository, and `DbContext` like a unit of work. Adding your own repository layer on top is a team choice — useful for hiding complex queries or switching data stores, but extra code otherwise.

## Unit of Work

**Problem:** Several changes must be **saved together** in one transaction — all succeed or none do.

```csharp
public interface IUnitOfWork
{
    ICustomerRepository Customers { get; }
    Task<int> SaveChangesAsync();          // commit everything at once
}

// With EF Core, DbContext already IS the unit of work:
// db.Orders.Add(order);
// db.Stock.Update(stock);
// await db.SaveChangesAsync();   ← one transaction for both changes
```

## Dependency Injection

**Problem:** Classes that create their own dependencies (`new SqlRepository()`) are tightly coupled and hard to test.

```csharp
public interface IClock { DateTime UtcNow { get; } }
public class SystemClock : IClock { public DateTime UtcNow => DateTime.UtcNow; }

public class GreetingService(IClock clock)          // the dependency is injected, not created
{
    public string Greet() => clock.UtcNow.Hour < 12 ? "Good morning" : "Good afternoon";
}

// Usage — in ASP.NET Core: builder.Services.AddSingleton<IClock, SystemClock>();
// In a test, pass a fake clock fixed at 9am to check "Good morning".
var service = new GreetingService(new SystemClock());
```

See [Dependency Injection & Middleware](/notes/dotnet-api/dependency-injection-and-middleware) in the .NET notes.

## CQRS (Command Query Responsibility Segregation)

**Problem:** One model trying to serve both **writes** (with validation and business rules) and **reads** (fast, shaped for screens) gets complicated.

```csharp
// Commands change state and return little or nothing
public record PlaceOrderCommand(int CustomerId, List<int> ProductIds);

// Queries return data and never change state
public record GetOrderSummaryQuery(int OrderId);
public record OrderSummaryDto(int OrderId, string CustomerName, decimal Total, string Status);

public class PlaceOrderHandler
{
    public Task<int> Handle(PlaceOrderCommand cmd)
    {
        // validate, apply business rules, save via the domain model / EF Core
        return Task.FromResult(42);
    }
}

public class GetOrderSummaryHandler
{
    public Task<OrderSummaryDto> Handle(GetOrderSummaryQuery q)
        // read side: often a fast query (Dapper, a view) shaped exactly for the screen
        => Task.FromResult(new OrderSummaryDto(q.OrderId, "Ann", 19.99m, "Paid"));
}

// Usage
var orderId = await new PlaceOrderHandler().Handle(new PlaceOrderCommand(7, [1, 2]));
var summary = await new GetOrderSummaryHandler().Handle(new GetOrderSummaryQuery(orderId));
```

Often combined with the Mediator pattern (MediatR) and vertical slices. Separate read/write **databases** are an optional, more advanced step.

## Specification

**Problem:** Business rules for **filtering** ("premium customer", "overdue invoice") get duplicated across queries.

```csharp
using System.Linq.Expressions;

public record Invoice(int Id, DateTime DueDate, bool IsPaid);

public abstract class Specification<T>
{
    public abstract Expression<Func<T, bool>> ToExpression();
    public bool IsSatisfiedBy(T item) => ToExpression().Compile()(item);
}

public class OverdueInvoiceSpec(DateTime today) : Specification<Invoice>
{
    public override Expression<Func<Invoice, bool>> ToExpression() => i => !i.IsPaid && i.DueDate < today;
}

// Usage — the same rule works in memory and (with EF Core) in SQL
var spec = new OverdueInvoiceSpec(DateTime.Today);
var invoices = new List<Invoice> { new(1, DateTime.Today.AddDays(-5), false), new(2, DateTime.Today, true) };
var overdue = invoices.AsQueryable().Where(spec.ToExpression()).ToList();   // db.Invoices.Where(...) with EF
```

## Result pattern

**Problem:** Using exceptions for **expected** failures (validation, "not found") makes control flow hard to follow.

```csharp
public record Result<T>(bool IsSuccess, T? Value, string? Error)
{
    public static Result<T> Ok(T value) => new(true, value, null);
    public static Result<T> Fail(string error) => new(false, default, error);
}

public static class Accounts
{
    public static Result<decimal> Withdraw(decimal balance, decimal amount) =>
        amount > balance
            ? Result<decimal>.Fail("Insufficient funds")
            : Result<decimal>.Ok(balance - amount);
}

// Usage — the caller must handle both outcomes
var result = Accounts.Withdraw(50m, 80m);
Console.WriteLine(result.IsSuccess ? $"New balance {result.Value}" : result.Error);
```

The TypeScript equivalent is a **discriminated union** — see [Error Handling](/notes/typescript/error-handling) in the TypeScript notes.

## Event Sourcing (briefly)

Instead of storing only the **current** state, store every **event** that happened (`OrderPlaced`, `ItemAdded`, `OrderShipped`) and rebuild the state by replaying them. You get a full audit history and can rebuild read models, but it adds a lot of complexity. Usually paired with CQRS.

## Quick recap

- Repository: data access behind an interface; EF Core's `DbSet` already is one.
- Unit of Work: save several changes in one transaction (`DbContext.SaveChangesAsync`).
- Dependency Injection: constructor parameters instead of `new`.
- CQRS: separate models for commands and queries.
- Specification and Result patterns make rules and outcomes explicit.
- Event Sourcing stores events instead of current state; powerful but complex.
