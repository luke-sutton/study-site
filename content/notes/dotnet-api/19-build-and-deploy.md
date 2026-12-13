# Build & Deploy

> **Remember:** Build once with `dotnet publish -c Release` (often into a **Docker** image), run tests and deploy automatically with **CI/CD**, keep configuration and secrets **outside** the build (environment variables, a vault), apply database migrations as a deliberate pipeline step, and watch the running app with **health checks**, logs, metrics and traces. It's the same for Minimal API and controller projects.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Make the release build | `dotnet publish -c Release -o ./publish` |
| Include the .NET runtime | `dotnet publish -c Release -r linux-x64 --self-contained` |
| Build a Docker image | A multi-stage `Dockerfile` (SDK → `aspnet` image), or `dotnet publish /t:PublishContainer` |
| Run the API and a database locally | `docker compose up` with a `docker-compose.yml` |
| Build and test every push | A GitHub Actions workflow: restore → build → test → publish |
| Deploy from the pipeline | A deploy job on `main` with secrets from repository settings |
| Set production settings | Environment variables (`ConnectionStrings__Shop`) or Key Vault; `ASPNETCORE_ENVIRONMENT=Production` |
| Update the database | `dotnet ef migrations script --idempotent` or `dotnet ef migrations bundle`, run by the pipeline |
| Tell the load balancer the app is OK | `AddHealthChecks()` + `app.MapHealthChecks("/health/ready")` |
| See traces and metrics | OpenTelemetry (`AddOpenTelemetry()…`) |
| Run behind Nginx or a load balancer | `app.UseForwardedHeaders()` |
| Turn a feature on after deploying | Feature flags (`Microsoft.FeatureManagement`) |

## Build the app for release

```bash
dotnet publish -c Release -o ./publish                    # framework-dependent: needs .NET on the server
dotnet publish -c Release -r linux-x64 --self-contained   # includes the .NET runtime
dotnet ./publish/ShopApi.dll                              # run it
```

On the server, set `ASPNETCORE_ENVIRONMENT=Production` (or leave it unset: that's the default) and supply connection strings and secrets as environment variables or from a vault.

## Run it in Docker

A **multi-stage** Dockerfile builds with the big SDK image and runs on the small runtime image:

```dockerfile
# Dockerfile
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY *.csproj .
RUN dotnet restore
COPY . .
RUN dotnet publish -c Release -o /app

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app .
EXPOSE 8080
ENTRYPOINT ["dotnet", "ShopApi.dll"]
```

```bash
docker build -t shop-api .
docker run -p 8080:8080 -e ConnectionStrings__Shop="…" shop-api
```

- Containers listen on port **8080** by default.
- `__` (double underscore) in an environment variable name maps to `:` in configuration.
- .NET can build an image without a Dockerfile: `dotnet publish /t:PublishContainer`.

## Run the API and its database locally

```yaml
# docker-compose.yml
services:
  api:
    build: .
    ports: ["8080:8080"]
    environment:
      ConnectionStrings__Shop: "Server=db;Database=Shop;User Id=sa;Password=Your_password123;TrustServerCertificate=True"
    depends_on: [db]
  db:
    image: mcr.microsoft.com/mssql/server:2022-latest
    environment:
      ACCEPT_EULA: "Y"
      MSSQL_SA_PASSWORD: "Your_password123"
```

```bash
docker compose up --build
```

(That password is for a throwaway local container only.)

## Run tests on every push

**CI** (continuous integration) builds and tests every push and pull request; **CD** (continuous delivery) deploys what passes:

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
        with: { dotnet-version: '10.x' }
      - run: dotnet restore
      - run: dotnet build --no-restore -c Release
      - run: dotnet test --no-build -c Release
      - run: dotnet publish ShopApi -c Release -o publish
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

Store credentials in **repository secrets**, never in the workflow file.

## Update the database during a deployment

Apply EF Core migrations as a **step in the pipeline**, not when the app starts:

```bash
dotnet ef migrations script --idempotent -o migrate.sql   # review it, then run it against the database
dotnet ef migrations bundle -o efbundle                  # or: one executable that applies the migrations
./efbundle --connection "…"
```

> **Gotcha:** Calling `Database.Migrate()` at start-up is fine on your machine, but with several instances they all try to migrate at once, and the app needs permission to change the schema. Keep it for development.

## Add health checks

A **health check** endpoint tells a load balancer or orchestrator whether this copy of the API can take traffic:

```csharp
// dotnet add package Microsoft.Extensions.Diagnostics.HealthChecks.EntityFrameworkCore
using Microsoft.AspNetCore.Diagnostics.HealthChecks;

builder.Services.AddHealthChecks()
    .AddDbContextCheck<ShopDb>(tags: ["ready"]);

var app = builder.Build();

app.MapHealthChecks("/health/live", new HealthCheckOptions { Predicate = _ => false });                     // the process is up
app.MapHealthChecks("/health/ready", new HealthCheckOptions { Predicate = c => c.Tags.Contains("ready") }); // and can reach the database
```

```text
GET /health/live   → 200 Healthy
GET /health/ready  → 200 Healthy, or 503 Unhealthy when the database is down
```

Keep **liveness** cheap (no dependencies): if it checked the database, a database outage would make the orchestrator restart every healthy copy. Use **readiness** for "can serve requests right now".

## See what the running app is doing

**OpenTelemetry** sends traces and metrics (and logs) to a monitoring tool:

```csharp
builder.Services.AddOpenTelemetry()
    .WithTracing(t => t.AddAspNetCoreInstrumentation().AddHttpClientInstrumentation())
    .WithMetrics(m => m.AddAspNetCoreInstrumentation())
    .UseOtlpExporter();          // or .UseAzureMonitor() for Application Insights
```

- **Logs**: structured, with the trace id on every entry ([Errors & Logging](/notes/dotnet-api/errors-and-logging)).
- **Metrics**: request rate, error rate, latency (p95/p99).
- **Traces**: follow one request across services and see which call was slow.
- **Alerts**: on error rates, latency and failing health checks.

## Run behind a reverse proxy

In production the API usually sits behind a load balancer or reverse proxy (Azure Front Door, Nginx, a Kubernetes ingress) that handles HTTPS and forwards plain HTTP to Kestrel. Trust the forwarded headers so the app knows the caller's real IP and that the request was HTTPS:

```csharp
using Microsoft.AspNetCore.HttpOverrides;

builder.Services.Configure<ForwardedHeadersOptions>(o =>
    o.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto);

var app = builder.Build();
app.UseForwardedHeaders();   // first, before anything that uses the scheme or IP
```

Azure App Service and IIS set this up for you; containers and VMs behind your own proxy need it. Only trust proxies you run (`KnownProxies` / `KnownNetworks`), or anyone could fake their IP address.

## Check everything before going live

| Check | Why | Page |
|---|---|---|
| `ASPNETCORE_ENVIRONMENT` is `Production` (or unset) | No developer exception page, production settings | [Configuration & Environments](/notes/dotnet-api/configuration-and-environments) |
| Secrets come from environment variables or a vault | Nothing sensitive in the image or Git | [Configuration & Environments](/notes/dotnet-api/configuration-and-environments) |
| Errors return Problem Details without stack traces | No internals leaked | [Errors & Logging](/notes/dotnet-api/errors-and-logging) |
| HTTPS, HSTS, exact CORS origins, rate limiting | The basics of API security | [Sign-in & Security](/notes/dotnet-api/sign-in-and-security) |
| OpenAPI and Scalar only in Development (or protected) | Don't hand attackers a map | [Requests & Responses](/notes/dotnet-api/requests-and-responses) |
| Log levels `Information` or `Warning` | Debug logging is slow and noisy | [Errors & Logging](/notes/dotnet-api/errors-and-logging) |
| Health checks and alerts in place | You hear about problems before your users do | This page |
| Migrations applied by the pipeline | The database matches the code | [Database with EF Core](/notes/dotnet-api/database-with-ef-core) |

## How it works

### Hosting options

| Option | Notes |
|---|---|
| **Azure App Service** | Easiest PaaS for ASP.NET Core; deployment slots for zero-downtime swaps |
| **Azure Container Apps** / AWS ECS | Run containers without managing servers; scale to zero |
| **Kubernetes** (AKS, EKS) | Full control for many services; more complex |
| **IIS** on Windows Server | Traditional; uses the ASP.NET Core Module |
| Linux VM + Nginx reverse proxy | Kestrel behind Nginx; you manage the server |

### Configuration per environment

```text
appsettings.json                   shared defaults
appsettings.Development.json       local overrides
appsettings.Production.json        production overrides (no secrets!)
Environment variables / Key Vault  secrets and per-deployment values
```

### Release strategies

- **Deployment slots / blue-green:** deploy to a staging slot, warm it up, then swap.
- **Rolling:** replace instances gradually.
- **Canary:** send a small percentage of traffic to the new version first.
- **Feature flags** (`Microsoft.FeatureManagement`): deploy code switched off, turn it on later.

## Quick recap

- `dotnet publish -c Release`; a multi-stage Dockerfile (SDK → `aspnet` runtime image) listening on 8080.
- GitHub Actions: restore → build → test → publish → deploy; secrets in repository settings.
- Azure App Service, Container Apps, Kubernetes, IIS or a VM behind Nginx.
- Run EF migrations as a pipeline step (script or bundle), not at start-up.
- Settings and secrets from environment variables and a vault; liveness and readiness health checks; OpenTelemetry for traces and metrics.
- Behind a proxy, `UseForwardedHeaders()`; run the go-live checklist before the first release.
