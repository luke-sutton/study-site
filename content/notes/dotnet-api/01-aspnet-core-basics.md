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

## Two styles of API

### Controllers

```csharp
[ApiController]
[Route("api/[controller]")]          // → /api/products
public class ProductsController(IProductService service) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<IEnumerable<ProductDto>>> GetAll()
        => Ok(await service.GetAllAsync());

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProductDto>> Get(int id)
    {
        var product = await service.GetAsync(id);
        return product is null ? NotFound() : Ok(product);
    }

    [HttpPost]
    public async Task<ActionResult<ProductDto>> Create(CreateProductDto dto)
    {
        var created = await service.CreateAsync(dto);
        return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
    }
}
```

`[ApiController]` gives you: automatic **400** responses for invalid models, binding inference (`[FromBody]` for complex types), and problem-details error responses.

### Minimal APIs

```csharp
var products = app.MapGroup("/api/products");

products.MapGet("/", async (IProductService s) => Results.Ok(await s.GetAllAsync()));
products.MapGet("/{id:int}", async (int id, IProductService s) =>
    await s.GetAsync(id) is { } p ? Results.Ok(p) : Results.NotFound());
products.MapPost("/", async (CreateProductDto dto, IProductService s) =>
{
    var created = await s.CreateAsync(dto);
    return Results.Created($"/api/products/{created.Id}", created);
});
```

| | Controllers | Minimal APIs |
|---|---|---|
| Boilerplate | More | Less |
| Organisation | Classes + attributes | Lambdas / route groups |
| Filters, model validation | Built in | Endpoint filters; validation added in .NET 10 |
| Good for | Large APIs, teams used to MVC | Small services, microservices, speed |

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
- Controllers (`[ApiController]`, `ControllerBase`) or Minimal APIs (`MapGet`, `MapGroup`).
- Options pattern for typed config; never commit secrets.
