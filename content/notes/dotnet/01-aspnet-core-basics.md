# ASP.NET Core Basics

> **Remember:** An ASP.NET Core app is a **console app** that builds a **host**, registers **services** (DI), configures a **middleware pipeline**, and then listens for HTTP requests.

## Program.cs anatomy

```csharp
var builder = WebApplication.CreateBuilder(args);

// 1. Register services (dependency injection container)
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddOpenApi();
builder.Services.AddDbContext<AppDbContext>(o =>
    o.UseSqlServer(builder.Configuration.GetConnectionString("Default")));
builder.Services.AddScoped<IOrderService, OrderService>();

var app = builder.Build();

// 2. Configure the middleware pipeline (ORDER MATTERS)
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}
app.UseHttpsRedirection();
app.UseAuthentication();
app.UseAuthorization();

// 3. Map endpoints
app.MapControllers();
app.MapGet("/health", () => Results.Ok("Healthy"));

app.Run();
```

## Key pieces

| Piece | Job |
|---|---|
| **Kestrel** | The built-in cross-platform web server |
| **Host** | Manages app lifetime, config, logging, DI |
| **Services / DI container** | Creates and supplies objects your code needs |
| **Middleware** | Components that handle each request in order |
| **Endpoints** | The code that finally handles a matched route |
| **Configuration** | `appsettings.json`, env vars, secrets, command line |

## Three ways to build with ASP.NET Core

| Style | What you write | Best for | Notes page |
|---|---|---|---|
| **Minimal APIs** | Lambdas mapped to routes: `app.MapGet("/todos", ...)` | Small/medium JSON APIs, microservices | [Minimal APIs](/notes/dotnet/minimal-apis) |
| **Controller APIs** | `[ApiController]` classes inheriting `ControllerBase` | Large APIs, teams used to MVC conventions | [Controller APIs](/notes/dotnet/controller-apis) |
| **MVC apps** | Controllers inheriting `Controller` + Razor views returning HTML | Server-rendered websites and admin apps | [MVC Apps](/notes/dotnet/mvc-apps) |

All three share the same host, configuration, dependency injection and middleware pipeline — and can live in the **same app**.

## Configuration

```json
// appsettings.json
{
  "ConnectionStrings": { "Default": "Server=.;Database=Shop;Trusted_Connection=True" },
  "Email": { "From": "noreply@example.com", "RetryCount": 3 }
}
```

```csharp
// Options pattern — strongly typed config
public class EmailOptions { public string From { get; set; } = ""; public int RetryCount { get; set; } }

builder.Services.Configure<EmailOptions>(builder.Configuration.GetSection("Email"));

public class Mailer(IOptions<EmailOptions> options) { ... options.Value.From ... }
```

Configuration sources are layered — **later sources override earlier ones**: `appsettings.json` → `appsettings.{Environment}.json` → User Secrets (dev) → environment variables → command-line args.

> **Warning:** Never commit secrets. Use **User Secrets** in development and a vault (e.g. Azure Key Vault) or environment variables in production.

## Environments

`ASPNETCORE_ENVIRONMENT` = `Development`, `Staging` or `Production` (the default). Check with `app.Environment.IsDevelopment()`.

## Logging

```csharp
public class OrderService(ILogger<OrderService> logger)
{
    public void Place(int id) => logger.LogInformation("Placing order {OrderId}", id);
}
```

Use **message templates** (`{OrderId}`) rather than string interpolation so logs stay structured and searchable.

## Quick recap

- `CreateBuilder` → register services → `Build` → middleware → map endpoints → `Run`.
- Minimal APIs, controller APIs and MVC apps share the same host, DI and pipeline.
- Options pattern for typed config; never commit secrets; structured logging.
