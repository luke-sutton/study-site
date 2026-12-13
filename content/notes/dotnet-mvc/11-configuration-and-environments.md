# Configuration & Environments

> **Remember:** Settings come from **layers**: `appsettings.json` → `appsettings.{Environment}.json` → User Secrets (Development only) → **environment variables** → command line; **later wins**. Environment variables use `__` for nesting (`ConnectionStrings__Shop`). `ASPNETCORE_ENVIRONMENT` picks the environment (default `Production`). Bind sections to classes with the **options pattern** and `ValidateOnStart()`, inject `IOptions<T>` into controllers (or `@inject` it in a view), and keep secrets out of Git.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Add a setting | `appsettings.json`: `"Shop": { "Name": "Pen Shop" }` |
| Override it on my machine | `appsettings.Development.json` |
| Read one value in `Program.cs` | `builder.Configuration["Shop:Name"]`, `GetValue<int>("Shop:PageSize")` |
| Read a connection string | `builder.Configuration.GetConnectionString("Default")` |
| Use settings in my code | An options class + `AddOptions<ShopOptions>().Bind(…).ValidateDataAnnotations().ValidateOnStart()` |
| …in a controller or service | The constructor: `IOptions<ShopOptions> options` |
| …in a view (the layout's footer) | `@inject IOptions<ShopOptions> ShopSettings` |
| Store a secret locally | `dotnet user-secrets set "Payments:ApiKey" "sk_test_123"` |
| Set a value on a server | Environment variable `Shop__Name` (double underscore) |
| Use a vault in production | `builder.Configuration.AddAzureKeyVault(…)` |
| Check the environment | `app.Environment.IsDevelopment()` |
| Run as another environment | `ASPNETCORE_ENVIRONMENT=Staging dotnet run` |
| Pick up `appsettings.json` edits without restarting | `IOptionsSnapshot<T>` (per request) or `IOptionsMonitor<T>` |

## Add a setting and read it

```json
// appsettings.json
{
  "ConnectionStrings": { "Default": "Data Source=shop.db" },
  "Shop": { "Name": "Pen Shop", "SupportEmail": "help@example.com", "PageSize": 20 },
  "Features": { "NewCheckout": true }
}
```

```csharp
// Program.cs
var config = builder.Configuration;

string? name = config["Shop:Name"];                         // "Pen Shop"
int pageSize = config.GetValue<int>("Shop:PageSize");       // 20 (converted from text)
int max = config.GetValue("Shop:MaxPageSize", 100);         // 100: the default, as the key is missing
bool newCheckout = config.GetValue<bool>("Features:NewCheckout");   // true
string? db = config.GetConnectionString("Default");         // shortcut for ConnectionStrings:Default
```

Keys are **case-insensitive**, and `:` separates levels: `{ "Shop": { "Name": "…" } }` is the key `Shop:Name`. A missing key gives `null` (or the default you pass), not an error. Reading single keys is fine in `Program.cs`; everywhere else, use the options pattern (next task).

## Use settings in your code (the options pattern)

Bind a section to a class, validate it when the app starts, and inject it:

```csharp
// Options/ShopOptions.cs
using System.ComponentModel.DataAnnotations;

public class ShopOptions
{
    public const string Section = "Shop";

    [Required]
    public string Name { get; set; } = "";

    [EmailAddress]
    public string SupportEmail { get; set; } = "";

    [Range(1, 100)]
    public int PageSize { get; set; } = 20;   // used when the setting is missing
}
```

```csharp
// Program.cs
builder.Services.AddOptions<ShopOptions>()
    .Bind(builder.Configuration.GetSection(ShopOptions.Section))
    .ValidateDataAnnotations()      // check [Required], [Range]…
    .ValidateOnStart();             // fail at start-up, not on the first request that needs it
```

In a **controller** (or any service), ask in the constructor:

```csharp
using Microsoft.Extensions.Options;

public class HomeController(IOptions<ShopOptions> options) : Controller
{
    public IActionResult Contact()
    {
        var shop = options.Value;
        return Content($"Email {shop.SupportEmail} for help with {shop.Name}.");
        // "Email help@example.com for help with Pen Shop."
    }
}
```

In a **view**, such as the layout's footer, use `@inject`:

```cshtml
@using Microsoft.Extensions.Options
@inject IOptions<ShopOptions> ShopSettings

<footer>&copy; @ShopSettings.Value.Name</footer>
```

With `ValidateOnStart()`, a missing setting stops the app **straight away** with a clear message, instead of failing later:

```text
OptionsValidationException: DataAnnotation validation failed for 'ShopOptions' members:
'Name' with the error: 'The Name field is required.'.
```

> **Gotcha:** A typo in the section name (`"Shpo"`) binds **nothing**, and the options silently keep their defaults. `[Required]` + `ValidateOnStart()` catches it.

## Keep secrets out of Git

A **secret** is any value that gives access to something: passwords, connection strings with passwords, API keys, signing keys. **Never** put one in `appsettings.json` or any file in Git: once committed, it's in the history for ever ([Git](/notes/git)).

In **development**, use **User Secrets**, stored in your user profile outside the project. They're loaded automatically when the environment is `Development`:

```bash
dotnet user-secrets init
dotnet user-secrets set "Payments:ApiKey" "sk_test_123"
dotnet user-secrets set "ConnectionStrings:Default" "Server=…;Password=…"
dotnet user-secrets list
```

In **production**, use environment variables set by the host, or a **vault** such as Azure Key Vault or AWS Secrets Manager:

```csharp
// dotnet add package Azure.Extensions.AspNetCore.Configuration.Secrets Azure.Identity
builder.Configuration.AddAzureKeyVault(
    new Uri("https://my-shop-vault.vault.azure.net/"),
    new DefaultAzureCredential());   // uses the app's managed identity: no password needed
```

> **Warning:** Don't log your whole configuration or return it from a debug endpoint: it's an easy way to leak a connection string. If a secret was ever committed, **rotate** it. See [Secrets & Configuration](/notes/security/secrets-and-configuration).

## Set a value with an environment variable

ASP.NET Core turns every environment variable into a configuration key, and they override the JSON files. Use a **double underscore** for `:`, because `:` isn't allowed in variable names everywhere:

| Configuration key | Environment variable |
|---|---|
| `Shop:Name` | `Shop__Name` |
| `ConnectionStrings:Default` | `ConnectionStrings__Default` |
| `Logging:LogLevel:Default` | `Logging__LogLevel__Default` |
| `AllowedOrigins:0` (first array item) | `AllowedOrigins__0` |

```bash
# macOS / Linux, one run
Shop__Name="Test Shop" dotnet run

# Windows PowerShell
$env:Shop__Name = "Test Shop"; dotnet run
```

In real deployments you set them on the host: `environment:` in `docker-compose.yml`, a Kubernetes manifest, or **Settings → Environment variables** in Azure App Service ([Environment Variables & PATH](/notes/command-line/environment-variables-and-path) explains them in general).

> **Gotcha:** A running app reads environment variables **once, at start-up**: restart after changing one. And `Shop_Name` with a **single** underscore is silently ignored.

To read only your own variables on a busy server, add a prefix; it's removed from the key:

```csharp
builder.Configuration.AddEnvironmentVariables(prefix: "SHOP_");   // SHOP_Shop__Name → Shop:Name
```

## Behave differently per environment

The environment name comes from **`ASPNETCORE_ENVIRONMENT`**. If it isn't set, the app assumes **`Production`**, the safe default:

```csharp
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");   // the friendly error page everywhere but your machine
    app.UseHsts();
}

if (app.Environment.IsEnvironment("Staging")) { /* … */ }
```

The environment also decides which `appsettings.{Environment}.json` is loaded, so `appsettings.Development.json` can turn on detailed logging just for your machine.

> **Tip:** Avoid lots of `if (IsProduction())` checks in your code. Put the differences in **configuration**, and let each environment's settings decide.

## Set local URLs and the environment for `dotnet run`

`Properties/launchSettings.json` sets the URLs and environment variables when you run from the IDE or with `dotnet run`. It's for **local development only**: it isn't used when the app is published.

```json
{
  "profiles": {
    "https": {
      "commandName": "Project",
      "applicationUrl": "https://localhost:7001;http://localhost:5001",
      "environmentVariables": { "ASPNETCORE_ENVIRONMENT": "Development" }
    }
  }
}
```

## Pick up changes without restarting

`IOptions<T>` reads the settings **once**. If you edit `appsettings.json` on a running server and want the new value, use one of the others:

| Interface | Lifetime | Sees changes while running? | Use when |
|---|---|---|---|
| `IOptions<T>` | Singleton | No, read once | Most settings |
| `IOptionsSnapshot<T>` | Scoped (per request) | Yes, at the start of each request | Settings you edit without restarting; can't go in singletons |
| `IOptionsMonitor<T>` | Singleton | Yes, plus an `OnChange` callback | Singletons and background services that must react |

They're injected the same way as `IOptions<T>`: the constructor in a controller, `@inject` in a view.

## How it works

### Why configuration?

The same code runs on your laptop, in a test environment and in production. What changes is the **configuration**: connection strings, the email server, API keys, log levels, the shop's name. Keeping them outside the code means you build **once** and deploy the same build everywhere.

### Where settings come from

`WebApplication.CreateBuilder(args)` sets up these sources, in this order:

| Order | Source | Typical use |
|---|---|---|
| 1 | `appsettings.json` | Shared defaults, committed to Git |
| 2 | `appsettings.{Environment}.json` | Overrides for `Development`, `Staging`, `Production` |
| 3 | **User Secrets** (only in `Development`) | Your local secrets, stored outside the project folder |
| 4 | **Environment variables** | Per-server values and secrets in production, Docker, CI |
| 5 | Command-line arguments | One-off overrides: `dotnet run --Shop:PageSize=5` |

Every source adds **keys**. If two set the same key, the **later** one wins, so an environment variable always beats `appsettings.json`. Binding only sets properties that have a value, so missing ones keep the class's defaults.

### Common mistakes

| Mistake | What happens | Fix |
|---|---|---|
| Single underscore: `Shop_Name` | The variable is ignored | Use **two**: `Shop__Name` |
| Typo in a section name | Options silently keep their defaults | `ValidateOnStart()` with `[Required]` |
| Secret in `appsettings.Production.json` | It's in Git for ever | Environment variable or vault, then **rotate** it |
| No `ASPNETCORE_ENVIRONMENT` on a staging server | It runs as `Production` | Set it on every non-production host |
| Expecting a changed environment variable to apply | Nothing changes | Restart the app |

## Quick recap

- Layers: `appsettings.json` → environment file → User Secrets → environment variables → command line; **later wins**.
- `builder.Configuration["A:B"]`, `GetValue<T>`, `GetConnectionString` in `Program.cs`.
- Options pattern: `AddOptions<T>().Bind(…).ValidateDataAnnotations().ValidateOnStart()`; inject `IOptions<T>` in a controller's constructor, or `@inject` it in a view.
- Environment variables use `__`; they're read at start-up.
- `ASPNETCORE_ENVIRONMENT` picks the environment (default `Production`); `launchSettings.json` is local only.
- Secrets: User Secrets locally, environment variables or a vault in production, never Git.
- `IOptions` (once), `IOptionsSnapshot` (per request), `IOptionsMonitor` (live, singleton-safe).
