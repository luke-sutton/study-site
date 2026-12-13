# Configuration & Environment Variables

> **Remember:** ASP.NET Core reads settings from several **sources in layers**: `appsettings.json` → `appsettings.{Environment}.json` → User Secrets (Development only) → **environment variables** → command-line arguments. **Later sources win.** Bind a section to a class with the **options pattern**, validate it at start-up, inject `IOptions<T>` into controllers, and keep secrets out of source control.

## Why configuration matters

The same code runs on your laptop, on a test server and in production. What changes is the **configuration**: the database connection string, the email server, API keys, log levels, the shop's name. Keeping these outside the code means you build **once** and deploy the same build everywhere, changing only the settings.

## Where settings come from

`WebApplication.CreateBuilder(args)` sets up these sources for you, in this order:

| Order | Source | Typical use |
|---|---|---|
| 1 | `appsettings.json` | Shared defaults, committed to Git |
| 2 | `appsettings.{Environment}.json` | Overrides for `Development`, `Staging`, `Production` |
| 3 | **User Secrets** (only when the environment is `Development`) | Your local secrets, stored outside the project folder |
| 4 | **Environment variables** | Per-server values and secrets in production, Docker, CI |
| 5 | Command-line arguments | One-off overrides: `dotnet run --Shop:PageSize=5` |

Every source adds **keys**. If two sources set the same key, the **later** one wins, so an environment variable always beats `appsettings.json`.

> **Note:** Keys are **case-insensitive**, and `:` separates levels. The JSON `{ "Shop": { "Name": "…" } }` becomes the key `Shop:Name`.

## Reading values

```json
// appsettings.json
{
  "ConnectionStrings": { "Default": "Data Source=shop.db" },
  "Shop": { "Name": "Pen Shop", "SupportEmail": "help@example.com", "PageSize": 20 },
  "Features": { "NewCheckout": true }
}
```

```csharp
var config = builder.Configuration;

string? name = config["Shop:Name"];                         // "Pen Shop"
int pageSize = config.GetValue<int>("Shop:PageSize");       // 20 (converted from text)
int max = config.GetValue("Shop:MaxPageSize", 100);         // 100: the default, as the key is missing
bool newCheckout = config.GetValue<bool>("Features:NewCheckout");   // true
string? db = config.GetConnectionString("Default");         // shortcut for ConnectionStrings:Default
```

A missing key gives `null` (or the default you pass), not an error. Reading single keys like this is fine in `Program.cs`. Everywhere else, use the **options pattern**.

## The options pattern

Bind a section to a class, validate it, then inject it where it's needed.

```csharp
public class ShopOptions
{
    public const string Section = "Shop";

    [Required]
    public string Name { get; set; } = "";

    [EmailAddress]
    public string SupportEmail { get; set; } = "";

    [Range(1, 100)]
    public int PageSize { get; set; } = 20;
}
```

```csharp
// Program.cs
builder.Services.AddOptions<ShopOptions>()
    .Bind(builder.Configuration.GetSection(ShopOptions.Section))
    .ValidateDataAnnotations()      // check [Required], [Range]…
    .ValidateOnStart();             // fail at start-up, not on the first request that needs it
```

In a controller:

```csharp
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

In a view, such as the layout's footer:

```cshtml
@using Microsoft.Extensions.Options
@inject IOptions<ShopOptions> ShopSettings

<footer>&copy; @ShopSettings.Value.Name</footer>
```

Binding only sets properties that have a value in configuration; the others keep the defaults written in the class (`PageSize = 20` above). `ValidateOnStart()` turns a typo in a section name into a clear error **as the app starts**, instead of a strange bug later.

### Which interface?

| Interface | Lifetime | Sees changes to `appsettings.json` while running? | Use when |
|---|---|---|---|
| `IOptions<T>` | Singleton | No, read once | Most settings |
| `IOptionsSnapshot<T>` | Scoped (per request) | Yes, at the start of each request | Settings you edit without restarting; can't be injected into singletons |
| `IOptionsMonitor<T>` | Singleton | Yes, plus an `OnChange` callback | Singletons and background services that must react to changes |

## Environment variables

An environment variable is a named value that the **operating system** gives a program when it starts (see [Environment Variables & PATH](/notes/command-line/environment-variables-and-path)). ASP.NET Core turns each one into a configuration key.

Because `:` isn't allowed in variable names on every platform, use a **double underscore** `__` instead:

| Configuration key | Environment variable |
|---|---|
| `Shop:Name` | `Shop__Name` |
| `ConnectionStrings:Default` | `ConnectionStrings__Default` |
| `Logging:LogLevel:Default` | `Logging__LogLevel__Default` |

```bash
# macOS / Linux, for one run
Shop__PageSize=50 dotnet run

# Windows PowerShell
$env:Shop__PageSize = "50"; dotnet run
```

On real servers you set them on the host: under `environment:` in `docker-compose.yml`, or in **Settings → Environment variables** in Azure App Service.

> **Gotcha:** A single underscore (`Shop_Name`) is just a different key that nothing reads. And a running app reads environment variables **once, at start-up**: restart it after changing one.

### `launchSettings.json` (local only)

`Properties/launchSettings.json` sets the local URLs and environment variables when you run from your IDE or with `dotnet run`. It's for **your machine only** and isn't used when the app is published.

```json
{
  "profiles": {
    "https": {
      "commandName": "Project",
      "launchBrowser": true,
      "applicationUrl": "https://localhost:7131;http://localhost:5050",
      "environmentVariables": { "ASPNETCORE_ENVIRONMENT": "Development" }
    }
  }
}
```

## Environments

The environment name comes from the `ASPNETCORE_ENVIRONMENT` variable. If it isn't set, the app assumes **`Production`**, the safe default. The name decides:

- which `appsettings.{Environment}.json` is loaded,
- whether User Secrets are read (Development only),
- what your `Program.cs` does with `app.Environment`:

```csharp
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");   // friendly page; the developer page is Development-only
    app.UseHsts();
}
```

In views, the `<environment>` tag helper does the same job: `<environment include="Development">…</environment>`.

> **Tip:** Avoid scattering `if (IsProduction())` through your code. Put the differences in each environment's **configuration** instead.

## Secrets

A **secret** is any value that gives access to something: passwords, connection strings with passwords, API keys, the SMTP password.

- **Never** put secrets in `appsettings.json` or any other file in Git. Once committed, they're in the history for ever (see [Git](/notes/git)).
- In development, use **User Secrets**. They're stored in your user profile, outside the project (the `--auth Individual` template sets this up for you):

```bash
dotnet user-secrets init
dotnet user-secrets set "Smtp:Password" "local-dev-password"
dotnet user-secrets list
```

- In production, use **environment variables** set by the host, or a **vault** such as Azure Key Vault, read at start-up:

```csharp
builder.Configuration.AddAzureKeyVault(
    new Uri("https://my-shop-vault.vault.azure.net/"),
    new DefaultAzureCredential());   // the app's managed identity: no password needed
```

> **Warning:** Don't log your whole configuration or show it on a debug page. It's an easy way to leak a connection string. See [Secrets & Configuration](/notes/security/secrets-and-configuration).

## Common mistakes

| Mistake | What happens | Fix |
|---|---|---|
| Single underscore: `Shop_Name` | The variable is ignored | Use **two**: `Shop__Name` |
| Typo in a section name | Options silently keep their defaults | `ValidateOnStart()` with `[Required]` |
| Secret in `appsettings.Production.json` | It's in Git for ever | Environment variable or vault, then **change** the leaked secret |
| No `ASPNETCORE_ENVIRONMENT` on a staging server | It runs as `Production` and loads production settings | Set it on every non-production host |
| Expecting a changed environment variable to apply | Nothing changes | Restart the app |

## Quick recap

- Sources are layered: `appsettings.json` → environment file → User Secrets → environment variables → command line; **later wins**.
- `config["Shop:Name"]`, `GetValue<T>`, `GetConnectionString`; a missing key is `null` or your default.
- Options pattern: `AddOptions<T>().Bind(...).ValidateDataAnnotations().ValidateOnStart()`, then inject `IOptions<T>` (or `@inject` in a view).
- Environment variables use `__` for nesting: `ConnectionStrings__Default`.
- `ASPNETCORE_ENVIRONMENT` picks the environment; the default is `Production`.
- Secrets: User Secrets locally, environment variables or a vault in production, never in Git.
