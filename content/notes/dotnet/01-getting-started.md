# Getting Started

> **Remember:** **.NET** is Microsoft's free, cross-platform platform for running C# code; **ASP.NET Core** is its web framework. You create and run apps with the `dotnet` CLI. Every web app's `Program.cs` builds a **host**, registers **services** (DI), configures a **middleware pipeline**, maps **endpoints** and runs.

## .NET, C# and ASP.NET Core

| Name | What it is |
|---|---|
| **C#** | The programming language (see the [C# notes](/notes/csharp/getting-started)) |
| **.NET** | The runtime and libraries that run C# on Windows, macOS and Linux |
| **.NET SDK** | The tools for building apps, including the `dotnet` command |
| **ASP.NET Core** | The part of .NET for web apps and APIs |
| **NuGet** | The package manager for .NET libraries |

> **Note:** ".NET Framework" is the old, Windows-only version. Modern ".NET" (5, 6, 7, 8, 9…) is the cross-platform one. Even-numbered versions get long-term support (LTS).

## Installing and checking

Install the **.NET SDK** from dot.net, then:

```bash
dotnet --version          # check the SDK is installed
dotnet new list           # project templates you can create
```

## Your first web app

```bash
dotnet new web -o HelloApi       # an empty ASP.NET Core app
cd HelloApi
dotnet run                       # builds and starts it; shows the URL, e.g. http://localhost:5123
dotnet watch                     # runs and restarts when you save changes
```

The generated `Program.cs` is the whole app:

```csharp
var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.MapGet("/", () => "Hello World!");

app.Run();
```

Open the URL in a browser and you'll see `Hello World!`.

| Template | Creates |
|---|---|
| `dotnet new web` | Empty web app (Minimal APIs) |
| `dotnet new webapi` | JSON API with OpenAPI |
| `dotnet new mvc` | Server-rendered MVC app |
| `dotnet new xunit` | Test project |

## Project files

```text
HelloApi/
  HelloApi.csproj            project file: target framework, NuGet packages
  Program.cs                 entry point
  appsettings.json           configuration
  Properties/launchSettings.json   local URLs and environment
```

```bash
dotnet add package Microsoft.EntityFrameworkCore.SqlServer   # add a NuGet package
dotnet build                                                 # compile
dotnet test                                                  # run tests
```

A **solution** (`.sln`/`.slnx`) groups several projects, for example the API, a class library and a test project.

## A fuller Program.cs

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

## What comes next

Each piece has its own page: [Dependency Injection & Middleware](/notes/dotnet/dependency-injection-and-middleware), [Configuration & Environment Variables](/notes/dotnet/configuration-and-environment-variables) and [Logging](/notes/dotnet/logging). Then build endpoints with [Minimal APIs](/notes/dotnet/minimal-apis).

## Quick recap

- .NET runs C#; ASP.NET Core is the web framework; the SDK gives you the `dotnet` CLI.
- `dotnet new web`, `dotnet run`, `dotnet watch`, `dotnet add package`, `dotnet test`.
- `CreateBuilder` → register services → `Build` → middleware → map endpoints → `Run`.
- Minimal APIs, controller APIs and MVC apps share the same host, DI and pipeline.
