---
level: 2
time: 2–3 weekends
stack: .NET Minimal API, EF Core, SQL Server, xUnit, OpenAPI
summary: A REST API for tracking expenses with validation, filtering, paging, a database, OpenAPI docs and integration tests.
---
# Expense Tracker API

> **Remember:** A good API is **predictable**: resource-based URLs, correct status codes, validated input, consistent error responses, documentation, and tests that hit real endpoints.

## Overview

A back-end API for personal expenses: categories, expenses with amounts and dates, filtering and paging, and monthly totals. No UI yet — you'll test it with OpenAPI/Scalar and HTTP files (and can connect the Vue task manager style UI later).

**Endpoints**

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/expenses?from=&to=&categoryId=&page=&pageSize=` | List with filters and paging |
| GET | `/api/expenses/{id}` | One expense |
| POST | `/api/expenses` | Create (201 + Location) |
| PUT | `/api/expenses/{id}` | Update (204) |
| DELETE | `/api/expenses/{id}` | Delete (204) |
| GET | `/api/categories` | List categories |
| GET | `/api/reports/monthly?year=2025` | Totals per month and category |

## What you'll learn

- Minimal APIs, route groups and `TypedResults` — [Minimal APIs](/notes/dotnet/minimal-apis)
- EF Core, migrations and queries — [Entity Framework Core](/notes/dotnet/entity-framework-core)
- Validation and DTOs — [Forms & Validation](/notes/dotnet/forms-and-validation)
- REST design and paging — [APIs & Real-time](/notes/dotnet/apis-and-real-time)
- Integration tests — [Testing](/notes/dotnet/testing)
- SQL grouping — [Querying Basics](/notes/mssql/querying-basics)

## Core features

- [ ] CRUD for expenses; read-only categories (seeded)
- [ ] DTOs for input/output — never expose entities directly
- [ ] Validation (amount > 0, required description, valid category)
- [ ] Filtering by date range and category, with paging
- [ ] Monthly report endpoint using `GroupBy`
- [ ] ProblemDetails for errors
- [ ] OpenAPI document + Scalar/Swagger UI
- [ ] Integration tests with `WebApplicationFactory`

## Step-by-step plan

### Step 1 — Create the solution

```bash
dotnet new sln -n Expenses
dotnet new web -n Expenses.Api
dotnet new xunit -n Expenses.Tests
dotnet sln add Expenses.Api Expenses.Tests
dotnet add Expenses.Tests reference Expenses.Api
dotnet add Expenses.Api package Microsoft.EntityFrameworkCore.SqlServer
dotnet add Expenses.Api package Microsoft.EntityFrameworkCore.Design
```

Run SQL Server locally in Docker, or use SQLite to start.

### Step 2 — Entities and DbContext

```csharp
public class Category { public int Id { get; set; } public string Name { get; set; } = ""; }

public class Expense
{
    public int Id { get; set; }
    public string Description { get; set; } = "";
    public decimal Amount { get; set; }
    public DateOnly Date { get; set; }
    public int CategoryId { get; set; }
    public Category Category { get; set; } = null!;
}
```

Configure `HasPrecision(12, 2)` for `Amount`, seed categories with `HasData`, then `dotnet ef migrations add Initial` and `dotnet ef database update`.

### Step 3 — DTOs and endpoints

```csharp
public record ExpenseDto(int Id, string Description, decimal Amount, DateOnly Date, string Category);
public record CreateExpenseDto(string Description, decimal Amount, DateOnly Date, int CategoryId);
```

Put endpoints in `ExpenseEndpoints.MapExpenseEndpoints()` using `MapGroup("/api/expenses")` and `TypedResults`. Project queries straight into DTOs with `.Select(...)` and use `AsNoTracking()` for reads.

### Step 4 — Validation and errors

Validate DTOs (built-in validation in .NET 10, or FluentValidation + an endpoint filter). Return `TypedResults.ValidationProblem(...)` for 400s, `NotFound` for missing IDs, and add `AddProblemDetails()` + `UseExceptionHandler()` for unexpected errors.

### Step 5 — Filtering, paging and the report

Build the query step by step (`if (from is not null) query = query.Where(...)`), cap `pageSize`, return a `PagedResult<T>`. The report uses `GroupBy(e => new { e.Date.Year, e.Date.Month, e.Category.Name })` and `Sum`.

### Step 6 — Document and try it

`AddOpenApi()` + `MapOpenApi()` and a UI like Scalar. Keep an `Expenses.http` file with example requests.

### Step 7 — Integration tests

Use `WebApplicationFactory<Program>`; POST an expense and GET it back; check 400 for invalid input and 404 for missing IDs. Use Testcontainers for a real SQL Server once you're comfortable.

## Tips & gotchas

> **Tip:** Write the `.http` file of requests *before* implementing endpoints — it doubles as your API design.

> **Gotcha:** Without `AsNoTracking()` and DTO projections you'll load far more data than needed. Also watch for **N+1** queries when you include the category.

- Use `decimal` for money and `DateOnly` for dates without times.
- Keep secrets (connection strings) in User Secrets, not `appsettings.json`.

## Stretch goals

- Budgets per category with "over budget" warnings.
- CSV import (reuse your Python project's ideas in C#).
- JWT authentication so each user sees only their expenses.
- A GitHub Actions workflow that builds and runs the tests.

## Show it off

- Talking points: REST design and status codes, DTOs vs entities, validation strategy, paging, how you tested it.
