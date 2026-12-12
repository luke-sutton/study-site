# Deployment & DevOps

> **Remember:** Build once with `dotnet publish`, package it (often as a **Docker** image), run tests and deploy automatically with **CI/CD** (e.g. GitHub Actions), keep configuration and secrets **outside** the code, and monitor the running app with **logs, metrics, traces and health checks**.

## Publishing

```bash
dotnet publish -c Release -o ./publish        # framework-dependent output
dotnet publish -c Release -r linux-x64 --self-contained   # includes the .NET runtime
dotnet ./publish/Shop.Api.dll                 # run it
```

Set `ASPNETCORE_ENVIRONMENT=Production` and provide the connection strings and secrets as environment variables or from a vault.

## Docker

```dockerfile
# Dockerfile — multi-stage build
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src
COPY *.csproj .
RUN dotnet restore
COPY . .
RUN dotnet publish -c Release -o /app

FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app
COPY --from=build /app .
EXPOSE 8080
ENTRYPOINT ["dotnet", "Shop.Api.dll"]
```

```bash
docker build -t shop-api .
docker run -p 8080:8080 -e ConnectionStrings__Default="..." shop-api
```

- The **SDK** image builds; the smaller **aspnet** runtime image runs.
- Containers listen on port **8080** by default from .NET 8.
- `__` (double underscore) in an environment variable name maps to `:` in configuration (`ConnectionStrings:Default`).
- .NET can also build images without a Dockerfile: `dotnet publish /t:PublishContainer`.

### docker-compose for local development

```yaml
services:
  api:
    build: .
    ports: ["8080:8080"]
    environment:
      ConnectionStrings__Default: "Server=db;Database=Shop;User Id=sa;Password=Your_password123;TrustServerCertificate=True"
    depends_on: [db]
  db:
    image: mcr.microsoft.com/mssql/server:2022-latest
    environment:
      ACCEPT_EULA: "Y"
      MSSQL_SA_PASSWORD: "Your_password123"
```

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
        with: { dotnet-version: '9.0.x' }
      - run: dotnet restore
      - run: dotnet build --no-restore -c Release
      - run: dotnet test --no-build -c Release
      - run: dotnet publish src/Shop.Api -c Release -o publish
      - uses: actions/upload-artifact@v4
        with: { name: api, path: publish }

  deploy:
    needs: build-test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production
    steps:
      - uses: actions/download-artifact@v4
        with: { name: api, path: publish }
      - uses: azure/webapps-deploy@v3
        with:
          app-name: shop-api
          publish-profile: ${{ secrets.AZURE_PUBLISH_PROFILE }}
          package: publish
```

- **CI** (continuous integration): build and test every push and pull request.
- **CD** (continuous delivery/deployment): automatically deploy what passes.
- Store credentials in **repository secrets**, never in the workflow file.

## Hosting options

| Option | Notes |
|---|---|
| **Azure App Service** | Easiest PaaS for ASP.NET Core; deployment slots for zero-downtime swaps |
| **Azure Container Apps** / AWS ECS | Run Docker containers without managing servers; scale to zero |
| **Kubernetes** (AKS, EKS) | Full control for many services; more complex |
| **IIS** on Windows Server | Traditional; uses the ASP.NET Core Module |
| Linux VM + Nginx reverse proxy | Kestrel behind Nginx; you manage the server |

## Database migrations in deployment

- Generate an idempotent SQL script: `dotnet ef migrations script --idempotent -o migrate.sql`, review it, and run it as a pipeline step.
- Or build a **migration bundle**: `dotnet ef migrations bundle` → a single executable that applies migrations.
- Avoid calling `Database.Migrate()` on app start when running several instances.

## Configuration per environment

```text
appsettings.json                 shared defaults
appsettings.Development.json     local overrides
appsettings.Production.json      production overrides (no secrets!)
Environment variables / Key Vault  secrets and per-deployment values
```

Environment variables use `__` for nesting (`ConnectionStrings__Default`). See [Configuration & Environment Variables](/notes/dotnet/configuration-and-environment-variables).

## Observability

```csharp
builder.Services.AddHealthChecks().AddDbContextCheck<AppDbContext>();
app.MapHealthChecks("/health");                       // used by load balancers / orchestrators

builder.Services.AddOpenTelemetry()
    .WithTracing(t => t.AddAspNetCoreInstrumentation().AddHttpClientInstrumentation())
    .WithMetrics(m => m.AddAspNetCoreInstrumentation())
    .UseAzureMonitor();                               // or an OTLP exporter
```

- **Logs** — structured (Serilog / `ILogger`), with correlation IDs. See [Logging](/notes/dotnet/logging).
- **Metrics** — request rate, error rate, latency (p95/p99).
- **Traces** — follow one request across services (OpenTelemetry).
- **Alerts** — on error rates and failing health checks.

## Release strategies

- **Deployment slots / blue-green** — deploy to a staging slot, warm it up, then swap.
- **Rolling** — replace instances gradually.
- **Canary** — send a small % of traffic to the new version first.
- **Feature flags** (`Microsoft.FeatureManagement`) — deploy code switched off, turn it on later.

## Quick recap

- `dotnet publish -c Release`; multi-stage Dockerfile (SDK → aspnet runtime image).
- GitHub Actions: restore → build → test → publish → deploy, secrets in repository settings.
- Azure App Service / Container Apps / Kubernetes / IIS.
- Run EF migrations as a deliberate pipeline step.
- Config via environment variables and Key Vault; health checks + OpenTelemetry for observability.
