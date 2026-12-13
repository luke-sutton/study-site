# Folder Structure

> **Remember:** The `webapi` template gives you one `Program.cs` and a few settings files. As the API grows, keep `Program.cs` short and group code by **feature**: each feature folder holds its **endpoints**, **DTOs** and **service**, with the **DbContext** and entities in `Data/`, shared plumbing (middleware, error handlers, email) in `Infrastructure/`, and tests in a separate `ShopApi.Tests` project. One public type per file, named after the class.

## Cheat sheet

| I want to add… | Put it in… | Explained in |
|---|---|---|
| A new endpoint for an existing feature | That feature's `…Endpoints.cs`, or its controller | [Endpoints & Routing](/notes/dotnet-api/endpoints-and-routing) |
| A whole new area of the API (e.g. reviews) | A new `Features/Reviews/` folder, plus one `app.MapReviewEndpoints()` line in `Program.cs` (controllers: a `ReviewsController` there, found automatically) | [Endpoints & Routing](/notes/dotnet-api/endpoints-and-routing#move-endpoints-into-their-own-file) |
| The shape of a request or response body | A DTO record in the feature's `…Dtos.cs` | [Input Validation](/notes/dotnet-api/input-validation) |
| Business rules ("orders over £200 get free delivery") | The feature's service class | [Services & Dependency Injection](/notes/dotnet-api/services-and-dependency-injection) |
| A new database table | An entity in `Data/Entities/`, a `DbSet` in `ShopDb`, then a migration | [Database with EF Core](/notes/dotnet-api/database-with-ef-core) |
| A setting (URL, limit, feature switch) | `appsettings.json` + an options class in the feature | [Configuration & Environments](/notes/dotnet-api/configuration-and-environments) |
| A secret (password, API key) | User Secrets locally; environment variables or a vault in production. **Never** a file in the project | [Configuration & Environments](/notes/dotnet-api/configuration-and-environments) |
| Something every request goes through | `Infrastructure/Middleware/` | [Middleware](/notes/dotnet-api/middleware) |
| Code that calls another API, sends email or stores files | `Infrastructure/`, behind an interface | [Background Jobs, Files & Email](/notes/dotnet-api/background-jobs-files-and-email), [Calling Other APIs](/notes/dotnet-api/calling-other-apis) |
| Work that runs in the background | A `BackgroundService` in the feature, or `Infrastructure/` if it's shared | [Background Jobs, Files & Email](/notes/dotnet-api/background-jobs-files-and-email) |
| Static files (rare for an API) | `wwwroot/` | |
| Tests | The `ShopApi.Tests` project, mirroring the app's folders | [Testing](/notes/dotnet-api/testing) |

## What the template creates

`dotnet new webapi -o ShopApi` (see [Getting Started](/notes/dotnet-api/getting-started)) creates the bare minimum:

```text
ShopApi/
  ShopApi.csproj                  project file: .NET version, NuGet packages
  Program.cs                      services, middleware and every endpoint
  appsettings.json                configuration shared by every environment
  appsettings.Development.json    overrides for your machine
  ShopApi.http                    example requests to send from the IDE
  Properties/launchSettings.json  local URLs and environment for `dotnet run`
```

With `--use-controllers` you also get a `Controllers/` folder. That's fine for a handful of endpoints. Past that, `Program.cs` becomes hundreds of lines, so move code into folders.

## A small app, grown up

Here is the same shop API with products and orders, a database, authentication and tests:

```text
Shop.slnx                         the solution: groups the two projects
ShopApi/
  ShopApi.csproj
  Program.cs                      short: register services, add middleware, call Map…Endpoints()
  appsettings.json
  appsettings.Development.json
  Properties/launchSettings.json
  Features/
    Products/
      ProductEndpoints.cs         MapProductEndpoints(): the routes under /products
      ProductDtos.cs              CreateProduct, ProductDto: what callers send and receive
      ProductService.cs           business rules for products
    Orders/
      OrderEndpoints.cs
      OrderDtos.cs
      OrderService.cs
      OrderOptions.cs             settings bound from the "Orders" config section
  Data/
    ShopDb.cs                     the EF Core DbContext
    Entities/
      Product.cs                  classes that map to tables
      Order.cs
    Migrations/                   created by `dotnet ef migrations add`; don't edit by hand (except to fix a rename)
  Infrastructure/
    Errors/NotFoundExceptionHandler.cs     turns exceptions into Problem Details
    Middleware/CorrelationIdMiddleware.cs  custom middleware
    Email/SmtpEmailSender.cs               talks to the outside world
ShopApi.Tests/
  ShopApi.Tests.csproj
  Features/
    Products/ProductEndpointsTests.cs      integration tests with WebApplicationFactory
    Orders/OrderServiceTests.cs            unit tests for the rules
```

A controller-based API is the same, except each feature has a controller (`Features/Products/ProductsController.cs`) instead of an endpoints file.

`Program.cs` then reads like a table of contents:

```csharp
using Microsoft.EntityFrameworkCore;
using ShopApi.Data;
using ShopApi.Features.Orders;
using ShopApi.Features.Products;
using ShopApi.Infrastructure.Errors;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<ShopDb>(o =>
    o.UseSqlServer(builder.Configuration.GetConnectionString("Shop")));
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<NotFoundExceptionHandler>();
builder.Services.AddProducts();       // each feature registers its own services
builder.Services.AddOrders(builder.Configuration);

var app = builder.Build();

app.UseExceptionHandler();
app.UseHttpsRedirection();

app.MapProductEndpoints();
app.MapOrderEndpoints();

app.Run();
```

Each feature has a small extension method for its registrations, next to its endpoints:

```csharp
namespace ShopApi.Features.Products;

public static class ProductServices
{
    public static IServiceCollection AddProducts(this IServiceCollection services) =>
        services.AddScoped<ProductService>();
}
```

## Feature folders or type folders?

There are two common ways to group files:

| | Type folders | Feature folders |
|---|---|---|
| Layout | `Controllers/`, `Services/`, `Models/`, `Dtos/` | `Features/Products/`, `Features/Orders/` |
| To change "products" you open | Four folders | One folder |
| Good for | Tiny APIs and tutorials | Anything that will grow |

**These notes recommend feature folders** (sometimes called "vertical slices") once there's more than a couple of resources: everything you need for one change sits together, and deleting a feature means deleting one folder. Shared, feature-neutral code (the `DbContext`, middleware, email) still lives in `Data/` and `Infrastructure/`.

> **Note:** Big systems sometimes split into several projects (`Shop.Api`, `Shop.Core`, `Shop.Infrastructure`), often called "clean architecture". It keeps business rules free of web and database code, but it adds ceremony. Start with one project and feature folders; split when the project is genuinely large.

## Naming conventions

| Thing | Convention | Example |
|---|---|---|
| Files | PascalCase, named after the main type inside, one public type per file | `ProductService.cs` |
| Namespaces | Match the folders, as a file-scoped namespace | `namespace ShopApi.Features.Products;` |
| Minimal API endpoints | `…Endpoints` class with a `Map…Endpoints()` extension method | `ProductEndpoints.MapProductEndpoints()` |
| Controllers | Plural resource + `Controller` | `ProductsController` |
| Services and interfaces | `…Service`; interfaces start with `I` | `OrderService`, `IEmailSender` |
| DTOs | Say what they're for | `CreateProduct`, `ProductDto`, `OrderSummary` |
| Options classes | `…Options` | `EmailOptions` |
| Middleware | `…Middleware` | `CorrelationIdMiddleware` |
| Tests | Class under test + `Tests` | `OrderServiceTests` |
| URLs | Lower-case plural nouns | `/products/42`, `/orders` |

## Quick recap

- The template is just `Program.cs`, settings files and `launchSettings.json`; that's fine for a few endpoints.
- As it grows: `Features/<Feature>/` for endpoints (or controllers), DTOs, services and options; `Data/` for the `DbContext`, entities and migrations; `Infrastructure/` for middleware, error handling and outside services.
- Keep `Program.cs` short: `builder.Services.AddProducts()` and `app.MapProductEndpoints()` per feature.
- Tests go in a separate `ShopApi.Tests` project that mirrors the app's folders.
- Feature folders beat type folders for a growing API; split into several projects only when it's large.
- One public type per file, named after it; namespaces match folders.
