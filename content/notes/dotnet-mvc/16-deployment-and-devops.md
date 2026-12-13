# Deployment & DevOps

> **Remember:** Build once with `dotnet publish -c Release`, package it (often as a **Docker** image), and let **CI/CD** (e.g. GitHub Actions) build, test and deploy every change. Keep configuration and secrets **outside** the code, run database **migrations** as a deliberate step, and **persist the Data Protection keys** so sign-in cookies and form tokens survive restarts and work on every server. Watch the live site with **health checks, logs, metrics and traces**.

## Publishing

```bash
dotnet publish -c Release -o ./publish        # compiled app + Views + wwwroot, ready to copy to a server
dotnet ./publish/Shop.dll                     # run it (needs the ASP.NET Core runtime installed)
```

The output contains your compiled code (Razor views are compiled into `Shop.dll` too), the `wwwroot` files (compressed, with fingerprinted names for `MapStaticAssets`), `appsettings*.json`, and the libraries you use. On the server:

- set `ASPNETCORE_ENVIRONMENT` (it defaults to `Production`, which is what you want there),
- provide connection strings and secrets as environment variables or from a vault (see [Configuration & Environment Variables](/notes/dotnet-mvc/configuration-and-environment-variables)).

## Docker

```dockerfile
# Dockerfile: multi-stage build
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY Shop.csproj .
RUN dotnet restore
COPY . .
RUN dotnet publish -c Release -o /app

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app .
EXPOSE 8080
ENTRYPOINT ["dotnet", "Shop.dll"]
```

```bash
docker build -t shop .
docker run -p 8080:8080 -e ConnectionStrings__Default="…" shop
```

- The large **SDK** image builds; the much smaller **aspnet** runtime image runs. Copying the `.csproj` and restoring first lets Docker cache the packages between builds.
- Containers listen on port **8080** by default (since .NET 8).
- `__` in an environment variable name means `:` in configuration (`ConnectionStrings:Default`).
- .NET can also build an image without a Dockerfile: `dotnet publish /t:PublishContainer`.

### docker-compose for local development

```yaml
services:
  web:
    build: .
    ports: ["8080:8080"]
    environment:
      ASPNETCORE_ENVIRONMENT: Development
      ConnectionStrings__Default: "Server=db;Database=Shop;User Id=sa;Password=Your_password123;TrustServerCertificate=True"
    depends_on: [db]
  db:
    image: mcr.microsoft.com/mssql/server:2022-latest
    environment:
      ACCEPT_EULA: "Y"
      MSSQL_SA_PASSWORD: "Your_password123"
```

## Data Protection keys: don't skip this

ASP.NET Core encrypts the **sign-in cookie**, **anti-forgery tokens** and **TempData cookie** with **Data Protection keys**. By default the keys are created on first run and kept in the user profile or, in a container, inside the container. That causes two classic production bugs:

| Situation | Symptom |
|---|---|
| A container is replaced (every deployment) and its keys go with it | Everyone is **signed out**; forms opened before the deployment fail with **400** |
| Two or more instances behind a load balancer, each with its own keys | Users are randomly signed out; forms fail when the POST reaches a different server than the GET |

Store the keys somewhere **shared and durable**, and give the app a fixed name:

```csharp
builder.Services.AddDataProtection()
    .SetApplicationName("Shop")
    .PersistKeysToFileSystem(new DirectoryInfo("/keys"));   // a mounted volume shared by every instance
```

Other stores are available as packages: Azure Blob Storage (protected by Key Vault), Redis, or an EF Core table. Azure App Service handles this for you when the app runs there directly.

## Behind a reverse proxy

In production, a load balancer or reverse proxy (Nginx, Azure Front Door, a Kubernetes ingress) often handles HTTPS and forwards plain HTTP to the app. Without help, the app thinks every request is `http://` and builds wrong redirect URLs and cookie settings. Forwarded headers fix that:

```csharp
app.UseForwardedHeaders(new ForwardedHeadersOptions
{
    ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto
});
```

Call it early in the pipeline, before anything that reads the scheme or the client's IP address.

## CI/CD with GitHub Actions

```yaml
# .github/workflows/ci.yml
name: CI
on:
  push: { branches: [main] }
  pull_request:

jobs:
  build-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-dotnet@v4
        with: { dotnet-version: '10.0.x' }
      - run: dotnet restore
      - run: dotnet build --no-restore -c Release
      - run: dotnet test --no-build -c Release
      - run: dotnet publish Shop -c Release -o publish
      - uses: actions/upload-artifact@v4
        with: { name: site, path: publish }

  deploy:
    needs: build-test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: actions/download-artifact@v4
        with: { name: site, path: publish }
      - uses: azure/webapps-deploy@v3
        with:
          app-name: shop-web
          publish-profile: ${{ secrets.AZURE_PUBLISH_PROFILE }}
          package: publish
```

- **CI** (continuous integration): build and run the [tests](/notes/dotnet-mvc/testing) on every push and pull request.
- **CD** (continuous delivery/deployment): deploy what passes automatically.
- Credentials live in **repository secrets**, never in the workflow file. See [DevOps](/notes/devops/getting-started) for pipelines in general.

## Hosting options

| Option | Notes |
|---|---|
| **Azure App Service** | The easiest place for ASP.NET Core; deployment slots for zero-downtime swaps |
| **Azure Container Apps** / AWS ECS | Run Docker containers without managing servers |
| **Kubernetes** (AKS, EKS) | Full control for many services; more to learn |
| **IIS** on Windows Server | Traditional; uses the ASP.NET Core Module in front of Kestrel |
| Linux VM + Nginx | Kestrel behind Nginx; you look after the server |

## Database migrations in deployment

- Generate an idempotent SQL script, review it and run it as a pipeline step: `dotnet ef migrations script --idempotent -o migrate.sql`.
- Or build a **migration bundle**, a single executable that applies migrations: `dotnet ef migrations bundle`.
- Avoid `Database.Migrate()` at start-up in production: with several instances they race each other, and the web app's database account then needs permission to change the schema.
- Make changes **backwards compatible** (add a column, deploy, then remove the old one later), so the old version keeps working while the new one rolls out.

## Health checks and observability

```csharp
builder.Services.AddHealthChecks().AddDbContextCheck<AppDbContext>();   // package …HealthChecks.EntityFrameworkCore
app.MapHealthChecks("/health");     // load balancers and orchestrators poll this
```

- **Logs**: structured, with the request's TraceId (see [Logging](/notes/dotnet-mvc/logging)).
- **Metrics**: requests per second, error rate, response time (p95/p99).
- **Traces**: follow one request through the app, the database and other services, with **OpenTelemetry** and a tool such as Application Insights.
- **Alerts**: on a rising error rate, slow pages and failing health checks.

## Release strategies

- **Deployment slots / blue-green**: deploy to a staging slot, warm it up, then swap.
- **Rolling**: replace instances a few at a time.
- **Canary**: send a small share of traffic to the new version first.
- **Feature flags** (`Microsoft.FeatureManagement`): deploy code switched off and turn it on later; the `<feature>` tag helper hides markup until then.

## Quick recap

- `dotnet publish -c Release`; multi-stage Dockerfile (SDK → aspnet image), port 8080.
- Configuration and secrets come from environment variables or a vault; `ASPNETCORE_ENVIRONMENT` defaults to `Production`.
- Persist and share **Data Protection keys**, or deployments sign everyone out and break open forms.
- `UseForwardedHeaders` behind a proxy; HTTPS redirects and secure cookies then work.
- GitHub Actions: restore → build → test → publish → deploy, with secrets in repository settings.
- Run EF migrations as a pipeline step; health checks, logs, metrics and traces watch the live site.
