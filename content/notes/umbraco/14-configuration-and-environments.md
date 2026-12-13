# Configuration & Environments

> **Remember:** Umbraco is configured like any ASP.NET Core app: `appsettings.json` → `appsettings.{Environment}.json` → User Secrets (Development) → environment variables, with **later winning**. Umbraco's settings live under **`Umbraco:CMS`**, the database under **`ConnectionStrings:umbracoDbDSN`**. Typical per-environment differences: the connection string, `ModelsMode`, the runtime mode, the application URL and HTTPS. Secrets never go in Git.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Change an Umbraco setting | `appsettings.json` under `"Umbraco": { "CMS": { … } }` |
| Override it on my machine | `appsettings.Development.json` |
| Set the database | `ConnectionStrings:umbracoDbDSN` (+ `umbracoDbDSN_ProviderName`) |
| Keep a password out of Git | `dotnet user-secrets set "ConnectionStrings:umbracoDbDSN" "…"` |
| Set a value on a server | Environment variable with `__`: `Umbraco__CMS__Global__UseHttps=true` |
| Install without the wizard | `Umbraco:CMS:Unattended:InstallUnattended` + user details |
| Upgrade the database automatically | `Umbraco:CMS:Unattended:UpgradeUnattended: true` |
| Lock a live server down | `Umbraco:CMS:Runtime:Mode: Production` (+ Release build, `ModelsMode: Nothing`, application URL) |
| Get autocomplete for settings | Keep `"$schema": "appsettings-schema.json"` at the top of the file |
| Read my own settings in code | The options pattern, as in [.NET MVC](/notes/dotnet-mvc/configuration-and-environments) |

## Change an Umbraco setting

Umbraco reads everything under `Umbraco:CMS` in `appsettings.json`. The template adds a `$schema` line, so your editor autocompletes setting names and shows their descriptions:

```json
// appsettings.json
{
  "$schema": "appsettings-schema.json",
  "Umbraco": {
    "CMS": {
      "Global": { "UseHttps": true },
      "Content": {
        "AllowedUploadedFileExtensions": [ "jpg", "jpeg", "png", "webp", "pdf" ]
      },
      "ModelsBuilder": { "ModelsMode": "Nothing" }
    }
  }
}
```

Restart the site after changing `appsettings.json`: most Umbraco settings are read at start-up.

## Set the database connection

```json
// appsettings.Development.json
{
  "ConnectionStrings": {
    "umbracoDbDSN": "Data Source=|DataDirectory|/Umbraco.sqlite.db;Foreign Keys=True;Pooling=True",
    "umbracoDbDSN_ProviderName": "Microsoft.Data.Sqlite"
  }
}
```

- **SQLite** is great for development and small sites with one server; `|DataDirectory|` is `umbraco/Data/`.
- **SQL Server** (or Azure SQL) is the normal choice in production, with the provider name `Microsoft.Data.SqlClient`.

A real password belongs in User Secrets locally and the host's settings in production, never in a committed file:

```bash
dotnet user-secrets set "ConnectionStrings:umbracoDbDSN" "Server=…;Database=Shop;User Id=…;Password=…;TrustServerCertificate=True"
```

```bash
# On a server: double underscores for each level
ConnectionStrings__umbracoDbDSN="Server=…"
ConnectionStrings__umbracoDbDSN_ProviderName="Microsoft.Data.SqlClient"
```

## Set different values per environment

The environment name comes from `ASPNETCORE_ENVIRONMENT` (default `Production`), and picks `appsettings.{Environment}.json`. Typical differences:

| Setting | Development | Production |
|---|---|---|
| `ConnectionStrings:umbracoDbDSN` | SQLite or local SQL Server | Azure SQL / SQL Server (a **secret**, from the host's settings) |
| `Umbraco:CMS:ModelsBuilder:ModelsMode` | `SourceCodeAuto` | `Nothing` |
| `Umbraco:CMS:Runtime:Mode` | `BackofficeDevelopment` | `Production` |
| `Umbraco:CMS:WebRouting:UmbracoApplicationUrl` | not set | `https://www.example.com` |
| `Umbraco:CMS:Global:UseHttps` | `false` | `true` |
| `Umbraco:CMS:Hosting:Debug` | `true` | `false` |

## Install and upgrade without clicking through screens

For a new environment or an automated deployment, let Umbraco install and upgrade itself:

```json
{
  "Umbraco": {
    "CMS": {
      "Unattended": {
        "InstallUnattended": true,
        "UnattendedUserName": "Admin",
        "UnattendedUserEmail": "admin@example.com",
        "UnattendedUserPassword": "",          // set it as a secret, not here
        "UpgradeUnattended": true
      }
    }
  }
}
```

`InstallUnattended` creates the database and first user on first run; `UpgradeUnattended` runs Umbraco's own database migrations when a new version starts, without anyone confirming in the browser. Take a **backup before every upgrade**.

## Lock a live server down

**Production runtime mode** stops anything changing on the live server except through a deployment:

```json
// appsettings.Production.json
{
  "Umbraco": {
    "CMS": {
      "Runtime": { "Mode": "Production" },
      "ModelsBuilder": { "ModelsMode": "Nothing" },
      "WebRouting": { "UmbracoApplicationUrl": "https://www.example.com" }
    }
  }
}
```

Umbraco then refuses to start unless the app was built in **Release**, `UmbracoApplicationUrl` is set and `ModelsMode` is `Nothing`. Templates can't be edited in the backoffice, which is what you want: code and templates arrive only from Git.

## How it works

### The runtime modes

| Mode | For | Allows |
|---|---|---|
| `BackofficeDevelopment` (default) | Your machine | Editing templates and models from the backoffice; InMemoryAuto models |
| `Development` | Your machine, code-first | Changes from your IDE; no runtime-compiled models |
| `Production` | Live servers | Nothing changes except through a deployment |

### Settings layers

Umbraco uses the normal ASP.NET Core sources, so everything on [Configuration & Environments in .NET MVC](/notes/dotnet-mvc/configuration-and-environments) applies: later sources win, environment variables use `__`, User Secrets only load in Development, and the options pattern reads your own sections.

## Quick recap

- Umbraco settings live under `Umbraco:CMS`; the database under `ConnectionStrings:umbracoDbDSN`; the `$schema` line gives autocomplete.
- Layering: `appsettings.json` → environment file → User Secrets → environment variables (`__`); secrets never in Git.
- Per environment: SQLite vs SQL Server, `ModelsMode`, runtime mode, `UmbracoApplicationUrl`, `UseHttps`, `Hosting:Debug`.
- `InstallUnattended` and `UpgradeUnattended` for automated installs and upgrades (back up first).
- Production runtime mode needs a Release build, `ModelsMode: Nothing` and the application URL.
