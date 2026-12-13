# Getting Started

> **Remember:** Install the **.NET 10 SDK**, create an API with `dotnet new webapi -o ShopApi` (add `--use-controllers` for controller classes), run it with `dotnet run` or `dotnet watch`, and try it with the `.http` file. `Program.cs` does four things in order: create the builder, register services, set up middleware, map endpoints, then `app.Run()`.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Install .NET | The **.NET 10 SDK** from [dot.net](https://dot.net) (or `brew install --cask dotnet-sdk`, `winget install Microsoft.DotNet.SDK.10`) |
| Check what's installed | `dotnet --version`, `dotnet --list-sdks` |
| Create a Minimal API | `dotnet new webapi -o ShopApi` |
| Create a controller API | `dotnet new webapi --use-controllers -o ShopApi` |
| Keep `bin/` and `obj/` out of Git | `dotnet new gitignore` |
| Run it | `dotnet run` |
| Run it and reload on save | `dotnet watch` |
| Run it with HTTPS | `dotnet run --launch-profile https` |
| Try an endpoint | The `.http` file (**Send request**), `curl`, or a browser for `GET` |
| See every endpoint | `/openapi/v1.json` (in Development) |
| Add a NuGet package | `dotnet add package Microsoft.EntityFrameworkCore.SqlServer` |
| Group the API and its tests | `dotnet new sln`, then `dotnet sln add ShopApi ShopApi.Tests` |
| Pin the SDK version for a repo | `dotnet new globaljson --sdk-version 10.0.100` |

## Install the .NET SDK and an editor

Download the **.NET 10 SDK** from [dot.net](https://dot.net), or use a package manager:

```bash
brew install --cask dotnet-sdk          # macOS (Homebrew)
winget install Microsoft.DotNet.SDK.10  # Windows
```

Installing Visual Studio (Windows) also installs the SDK. Then check it worked:

```bash
dotnet --version        # e.g. 10.0.100
dotnet --list-sdks      # every SDK installed
dotnet new list         # project templates you can create
```

| Editor | Notes |
|---|---|
| **Visual Studio** (Windows) | Full IDE with a debugger, test runner and project templates |
| **JetBrains Rider** (all platforms) | Full IDE, free for non-commercial use |
| **VS Code** + the **C# Dev Kit** extension | Lightweight; good for learning |

> **Tip:** With several SDKs installed, `dotnet` uses the newest. A `global.json` (`dotnet new globaljson --sdk-version 10.0.100`) pins a folder to one version, so everyone on the team builds the same way.

## Create a project

```bash
dotnet new webapi -o ShopApi                    # Minimal API: endpoints mapped in Program.cs
dotnet new webapi --use-controllers -o ShopApi  # controllers: endpoints as methods in classes
cd ShopApi
dotnet new gitignore                            # before your first commit
```

Both styles are fully supported; [Endpoints & Routing](/notes/dotnet-api/endpoints-and-routing) shows every task in each. Pick one per project.

In an IDE, it's **File → New Project** (or **New Solution**) and the **ASP.NET Core Web API** template. Visual Studio asks a few questions: pick **.NET 10**, leave **Enable OpenAPI support** ticked, and tick **Use controllers** only if you want controllers. In VS Code, run **.NET: New Project** from the command palette.

The template creates:

```text
ShopApi/
  ShopApi.csproj                 project file: .NET version and NuGet packages
  Program.cs                     the whole app: services, pipeline, endpoints
  Controllers/                   only with --use-controllers
  appsettings.json               configuration (log levels, connection strings…)
  appsettings.Development.json   overrides used only on your machine
  ShopApi.http                   example requests you can send from the IDE
  Properties/launchSettings.json local URLs and environment for `dotnet run`
  bin/, obj/                     build output (created when you build; don't commit)
```

The project file is short:

```xml
<Project Sdk="Microsoft.NET.Sdk.Web">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="Microsoft.AspNetCore.OpenApi" Version="10.0.0" />
  </ItemGroup>
</Project>
```

`ImplicitUsings` adds the common `using` lines for you, so `Program.cs` needs none. `Nullable` makes the compiler warn about possible `null`s. Where new files go as the API grows is in [Folder Structure](/notes/dotnet-api/folder-structure).

## Run it

```bash
dotnet run      # builds and starts the app
dotnet watch    # the same, and restarts when you save a file
```

```text
Now listening on: http://localhost:5256
Application started. Press Ctrl+C to shut down.
Hosting environment: Development
```

The port is picked at random when the project is created; it's in `Properties/launchSettings.json`. **Ctrl + C** stops the app. In an IDE, press **Run** (or **F5** to run with the debugger).

> **Gotcha:** When you run the `http` profile you may see "Failed to determine the https port for redirect." That's `UseHttpsRedirection()` noticing there's no HTTPS address. It's harmless locally; use the `https` profile (`dotnet run --launch-profile https`) to run with HTTPS.

## Try an endpoint

The template has one example endpoint. Call it with `curl`, a browser, or the `.http` file:

```bash
curl http://localhost:5256/weatherforecast
# [{"date":"2026-12-13","temperatureC":19,"summary":"Balmy","temperatureF":66}, …]
```

```text
# ShopApi.http: VS Code (C# Dev Kit), Visual Studio and Rider show "Send request" above each one
@ShopApi_HostAddress = http://localhost:5256

GET {{ShopApi_HostAddress}}/weatherforecast/
Accept: application/json

###
```

`http://localhost:5256/openapi/v1.json` is an **OpenAPI** document: a machine-readable description of every endpoint, created for you in Development. Tools such as Postman, Bruno or Scalar read it to let you try the API.

## Make a first change

**Minimal API:** add two endpoints to `Program.cs`, just above `app.Run()`:

```csharp
app.MapGet("/hello/{name}", (string name) => $"Hello {name}!");

app.MapGet("/products/{id:int}", (int id) =>
    new Product(id, "Desk lamp", 24.99m));

app.Run();

record Product(int Id, string Name, decimal Price);
```

**Controller:** add a class to `Controllers/`:

```csharp
// Controllers/HelloController.cs
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("hello")]
public class HelloController : ControllerBase
{
    [HttpGet("{name}")]                   // GET /hello/Sam
    public string Get(string name) => $"Hello {name}!";
}
```

Restart (or let `dotnet watch` reload), then:

```text
GET /hello/Sam      →  200  Hello Sam!                                      (text/plain)
GET /products/1     →  200  {"id":1,"name":"Desk lamp","price":24.99}       (application/json)
GET /products/abc   →  404  ({id:int} only matches whole numbers)
```

Two things happened for free: the `{id}` part of the URL became an `int` parameter, and the returned object was turned into **JSON** with camelCase names. A string comes back as plain text; anything else as JSON.

## Add a package

Libraries come from **NuGet**:

```bash
dotnet add package Microsoft.EntityFrameworkCore.SqlServer   # adds a <PackageReference> to the .csproj
dotnet list package --outdated                                # what can be updated
dotnet remove package Some.Package
```

Most libraries then need registering in `Program.cs` (`builder.Services.AddDbContext<…>()`, `builder.Services.AddAuthentication()…`); their docs say how.

> **Tip:** Keep the `Microsoft.AspNetCore.*` and `Microsoft.EntityFrameworkCore.*` packages on the same major version as your .NET (10.x for .NET 10).

## Add a test project and a solution

A **solution** groups projects, so one `dotnet build` or `dotnet test` covers them all:

```bash
dotnet new sln -n Shop                     # Shop.slnx
dotnet new xunit -o ShopApi.Tests
dotnet sln add ShopApi ShopApi.Tests
dotnet add ShopApi.Tests reference ShopApi
dotnet test
```

[Testing](/notes/dotnet-api/testing) covers what goes in it.

## How it works

### What a web API is

A website sends **HTML** for people to read. A web API sends **data** for programs to use:

```text
Vue app / mobile app / other service
        │  GET /products/1
        ▼
     Your API  ──▶  database, other services
        │  200 OK  {"id":1,"name":"Desk lamp","price":24.99}
        ▼
Vue app shows the product
```

Each request names a **resource** with a URL (`/products/1`) and an **HTTP method** saying what to do with it (`GET` to read, `POST` to create, `PUT` to replace, `DELETE` to remove). The response has a **status code** (`200 OK`, `404 Not Found`…) and usually a JSON body. If HTTP itself is new to you, read [HTTP Requests & Responses](/notes/web-fundamentals/http-requests-and-responses) first.

### .NET, C# and ASP.NET Core

| Name | What it is |
|---|---|
| **C#** | The programming language (see the [C# notes](/notes/csharp/getting-started)) |
| **.NET** | The free, cross-platform runtime and libraries that run C# on Windows, macOS and Linux |
| **.NET SDK** | The tools for building apps, including the `dotnet` command |
| **ASP.NET Core** | The part of .NET for web apps and APIs |
| **Kestrel** | ASP.NET Core's built-in web server |
| **NuGet** | The package manager for .NET libraries |

> **Note:** ".NET Framework" is the old, Windows-only version. Modern ".NET" (8, 9, 10, 11…) is the cross-platform one. A new version comes out every November, and even-numbered versions get **long-term support (LTS)** for three years. These notes use **.NET 10**, an LTS release.

Choose ASP.NET Core for an API when you want a fast, typed framework with everything built in (routing, JSON, validation, dependency injection, logging, authentication), your team knows C#, or you need long-term support. Building a website whose pages are rendered on the server instead? See [.NET MVC](/notes/dotnet-mvc/getting-started).

### How `Program.cs` works

Every ASP.NET Core app follows the same steps:

```csharp
var builder = WebApplication.CreateBuilder(args);   // 1. Create a builder (config, logging, DI)

builder.Services.AddOpenApi();                      // 2. Register services
builder.Services.AddControllers();                  //    (controller APIs only)

var app = builder.Build();

if (app.Environment.IsDevelopment())                // 3. Set up the request pipeline (middleware)
{
    app.MapOpenApi();
}
app.UseHttpsRedirection();

app.MapGet("/weatherforecast", () => /* … */);      // 4. Map endpoints (URL + method → code)
app.MapControllers();                               //    (controller APIs only)

app.Run();                                          // Start listening for requests
```

| Piece | Job | Page |
|---|---|---|
| **Services** | Objects your code needs, created for you (dependency injection) | [Services & Dependency Injection](/notes/dotnet-api/services-and-dependency-injection) |
| **Middleware** | Steps every request passes through: HTTPS, errors, authentication… | [Middleware](/notes/dotnet-api/middleware) |
| **Endpoints** | The code that handles one URL and method | [Endpoints & Routing](/notes/dotnet-api/endpoints-and-routing) |
| **Configuration** | Settings from `appsettings.json` and environment variables | [Configuration & Environments](/notes/dotnet-api/configuration-and-environments) |

## Quick recap

- Install the .NET 10 SDK (`dotnet --version`); use Visual Studio, Rider or VS Code + C# Dev Kit.
- `dotnet new webapi -o ShopApi` (add `--use-controllers` for controllers); `dotnet new gitignore`.
- `dotnet run` starts it, `dotnet watch` reloads on save; try endpoints with the `.http` file; OpenAPI at `/openapi/v1.json`.
- `dotnet add package` for NuGet; a solution groups the API and its test project.
- `Program.cs`: builder → services → build → middleware → endpoints → `Run`.
- Returned objects become camelCase JSON; route values like `{id:int}` become typed parameters.
