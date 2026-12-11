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

Settings come from `appsettings.json`, `appsettings.{Environment}.json`, User Secrets, **environment variables** and the command line, and **later sources override earlier ones**. Bind sections to classes with the **options pattern**:

```csharp
builder.Services.Configure<EmailOptions>(builder.Configuration.GetSection("Email"));

public class Mailer(IOptions<EmailOptions> options) { /* options.Value.From */ }
```

`ASPNETCORE_ENVIRONMENT` (`Development`, `Staging` or `Production`, the default) decides which settings file is loaded; check it with `app.Environment.IsDevelopment()`. More in [Configuration & Environment Variables](/notes/dotnet/configuration-and-environment-variables).

> **Warning:** Never commit secrets. Use **User Secrets** in development and environment variables or a vault (e.g. Azure Key Vault) in production.

## Logging

```csharp
public class OrderService(ILogger<OrderService> logger)
{
    public void Place(int id) => logger.LogInformation("Placing order {OrderId}", id);
}
```

Use **message templates** (`{OrderId}`) rather than string interpolation so logs stay structured and searchable. More in [Logging](/notes/dotnet/logging).

## Quick recap

- `CreateBuilder` → register services → `Build` → middleware → map endpoints → `Run`.
- Minimal APIs, controller APIs and MVC apps share the same host, DI and pipeline.
- Options pattern for typed config; never commit secrets; structured logging.
