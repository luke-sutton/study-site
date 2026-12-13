# Configuration & Environment Variables

> **Remember:** ASP.NET Core reads settings from several **sources in layers**: `appsettings.json` → `appsettings.{Environment}.json` → User Secrets (development only) → **environment variables** → command-line arguments. **Later sources win.** Bind sections to classes with the **options pattern**, validate them at start-up, and keep secrets out of source control.

## Why configuration matters

The same code runs on your laptop, in a test environment and in production. What changes is the **configuration**: the database connection string, API keys, URLs of other services, log levels, feature switches. Keeping these outside the code means you build **once** and deploy the same build everywhere, changing only the settings.

## Where settings come from

`WebApplication.CreateBuilder(args)` sets up these sources for you, in this order:

| Order | Source | Typical use |
|---|---|---|
| 1 | `appsettings.json` | Shared defaults, committed to Git |
| 2 | `appsettings.{Environment}.json` | Overrides for `Development`, `Staging`, `Production` |
| 3 | **User Secrets** (only when the environment is `Development`) | Your local secrets, stored outside the project folder |
| 4 | **Environment variables** | Per-server values and secrets in production, Docker, CI |
| 5 | Command-line arguments | One-off overrides: `dotnet run --Email:RetryCount=5` |

Every source adds **keys**. If two sources set the same key, the **later** one wins. So an environment variable always beats `appsettings.json`.

> **Note:** Keys are **case-insensitive**, and `:` separates levels. The JSON `{ "Email": { "From": "…" } }` becomes the key `Email:From`.

## Reading values

```json
// appsettings.json
{
  "ConnectionStrings": { "Default": "Server=localhost;Database=Shop;Trusted_Connection=True" },
  "Email": { "From": "noreply@example.com", "RetryCount": 3 },
  "Features": { "NewCheckout": false }
}
```

```csharp
var config = builder.Configuration;

string? from = config["Email:From"];                            // "noreply@example.com"
int retries = config.GetValue<int>("Email:RetryCount");          // 3 (converted from text)
bool newCheckout = config.GetValue("Features:NewCheckout", false); // default if missing
string? db = config.GetConnectionString("Default");               // shortcut for ConnectionStrings:Default
```

Reading single keys like this is fine in `Program.cs`. Inside your services, prefer the **options pattern** below so you get types, defaults and validation.

## Environment variables

An environment variable is a named value that the **operating system** gives to a program when it starts (see [Environment Variables & PATH](/notes/command-line/environment-variables-and-path)). ASP.NET Core turns each one into a configuration key.

Because `:` isn't allowed in variable names on every platform, use a **double underscore** `__` instead:

| Configuration key | Environment variable |
|---|---|
| `Email:From` | `Email__From` |
| `ConnectionStrings:Default` | `ConnectionStrings__Default` |
| `Logging:LogLevel:Default` | `Logging__LogLevel__Default` |
| `AllowedOrigins:0` (first array item) | `AllowedOrigins__0` |

Setting one for a single run:

```bash
# macOS / Linux
Email__From="orders@example.com" dotnet run

# Windows PowerShell
$env:Email__From = "orders@example.com"; dotnet run
```

In real deployments you set them on the host instead: in `docker-compose.yml` under `environment:`, in a Kubernetes manifest, or under **Settings → Environment variables** in Azure App Service. (App Service also lets you add connection strings separately; they arrive as `ConnectionStrings:Name` too.)

> **Gotcha:** A running app reads environment variables **once, at start-up**. After changing one, restart the app.

### Your own prefix

If the server has lots of unrelated variables, you can read only the ones with your prefix. The prefix is removed from the key:

```csharp
builder.Configuration.AddEnvironmentVariables(prefix: "SHOP_");
// SHOP_Email__From  →  Email:From
```

### launchSettings.json (local only)

`Properties/launchSettings.json` sets environment variables when you run from your IDE or with `dotnet run`. It's for **local development only**: it's not used when the app is published.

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

## Environments

The environment name comes from `ASPNETCORE_ENVIRONMENT` (or `DOTNET_ENVIRONMENT` for non-web apps). If it isn't set, the app assumes **`Production`**, which is the safe default.

```csharp
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();                 // only expose API docs locally
}

if (app.Environment.IsEnvironment("Staging")) { /* … */ }
```

The environment also decides which `appsettings.{Environment}.json` file is loaded, so `appsettings.Development.json` can turn on detailed logging just for your machine.

> **Tip:** Avoid lots of `if (IsProduction())` checks in your code. Put the differences in **configuration** instead, and let each environment's settings decide.

## The options pattern

Bind a section of configuration to a class, then inject it where it's needed.

```csharp
public class EmailOptions
{
    public const string Section = "Email";

    [Required, EmailAddress]
    public string From { get; set; } = "";

    [Range(0, 10)]
    public int RetryCount { get; set; } = 3;
}
```

```csharp
builder.Services.AddOptions<EmailOptions>()
    .Bind(builder.Configuration.GetSection(EmailOptions.Section))
    .ValidateDataAnnotations()      // check the [Required], [Range]… attributes
    .ValidateOnStart();             // fail at start-up, not on the first email

public class Mailer(IOptions<EmailOptions> options)
{
    private readonly EmailOptions _email = options.Value;

    public string Sender => _email.From;
}
```

Endpoints ask for options the same way as any other service:

```csharp
app.MapGet("/support", (IOptions<EmailOptions> options) => new { contact = options.Value.From });
```

`ValidateOnStart()` is worth adding to every options class: a missing setting stops the app **straight away** with a clear message, instead of failing an hour later when someone first places an order:

```text
OptionsValidationException: DataAnnotation validation failed for 'EmailOptions' members:
'From' with the error: 'The From field is required.'.
```

Binding only sets properties that have a value in configuration. Anything missing keeps the default from the class (`RetryCount = 3` above), which is a handy way to give settings sensible defaults.

### Which interface?

| Interface | Lifetime | Sees changes to `appsettings.json` while running? | Use when |
|---|---|---|---|
| `IOptions<T>` | Singleton | No, read once | Most settings |
| `IOptionsSnapshot<T>` | Scoped (per request) | Yes, at the start of each request | Settings you edit without restarting; can't be injected into singletons |
| `IOptionsMonitor<T>` | Singleton | Yes, plus an `OnChange` callback | Singletons and background services that must react to changes |

## Secrets

A **secret** is any value that gives access to something: passwords, connection strings with passwords, API keys, signing keys.

- **Never** put secrets in `appsettings.json` or any file in Git. Once committed, they're in the history for ever (see [Git](/notes/git)).
- In development, use **User Secrets**. They're stored in your user profile, outside the project:

```bash
dotnet user-secrets init
dotnet user-secrets set "Payments:ApiKey" "sk_test_123"
dotnet user-secrets list
```

- In production, use **environment variables** set by the host, or a **vault** such as Azure Key Vault or AWS Secrets Manager, which the app reads at start-up:

```csharp
builder.Configuration.AddAzureKeyVault(
    new Uri("https://my-shop-vault.vault.azure.net/"),
    new DefaultAzureCredential());   // uses the app's managed identity: no password needed
```

> **Warning:** Don't log your whole configuration or return it from a debug endpoint. It's easy to leak a connection string that way. See [Security](/notes/security/secrets-and-configuration).

## Common mistakes

| Mistake | What happens | Fix |
|---|---|---|
| Single underscore: `Email_From` | The variable is ignored | Use **two**: `Email__From` |
| Typo in a section name | Options silently keep their defaults | `ValidateOnStart()` with `[Required]` |
| Secret in `appsettings.Production.json` | It's in Git for ever | Environment variable or vault, then **rotate** the leaked secret |
| Forgetting `ASPNETCORE_ENVIRONMENT` on the server | Runs as `Production` (good), but a staging server might load production settings | Set it explicitly on every non-production host |
| Expecting a changed environment variable to apply | Nothing changes | Restart the app |

## Quick recap

- Sources are layered: `appsettings.json` → environment file → User Secrets → environment variables → command line; **later wins**.
- Environment variables use `__` for nesting: `ConnectionStrings__Default`.
- `ASPNETCORE_ENVIRONMENT` picks the environment; the default is `Production`.
- Use the options pattern with `ValidateDataAnnotations()` and `ValidateOnStart()`.
- `IOptions` (read once), `IOptionsSnapshot` (per request), `IOptionsMonitor` (live, singleton-safe).
- Secrets go in User Secrets locally and environment variables or a vault in production, never in Git.
