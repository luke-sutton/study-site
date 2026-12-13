# Getting Started

> **Remember:** A **web API** answers HTTP requests with data (usually **JSON**) for other programs: a Vue front end, a mobile app or another service. **ASP.NET Core** is .NET's framework for building one. Install the **.NET SDK**, create a project with `dotnet new webapi`, run it with `dotnet run`, and add endpoints in `Program.cs`.

## What a web API is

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

## .NET, C# and ASP.NET Core

| Name | What it is |
|---|---|
| **C#** | The programming language (see the [C# notes](/notes/csharp/getting-started)) |
| **.NET** | The free, cross-platform runtime and libraries that run C# on Windows, macOS and Linux |
| **.NET SDK** | The tools for building apps, including the `dotnet` command |
| **ASP.NET Core** | The part of .NET for web apps and APIs |
| **Kestrel** | ASP.NET Core's built-in web server |
| **NuGet** | The package manager for .NET libraries |

> **Note:** ".NET Framework" is the old, Windows-only version. Modern ".NET" (8, 9, 10, 11…) is the cross-platform one. A new version comes out every November, and even-numbered versions get **long-term support (LTS)** for three years. These notes use **.NET 10**, an LTS release.

### When to choose ASP.NET Core for an API

- You want a **fast**, typed, well-supported framework with everything built in: routing, JSON, validation, dependency injection, logging, authentication.
- Your team already knows C#, or the company runs on Microsoft tools and Azure.
- You need it to run for years: LTS versions and a stable framework.

Building a website whose pages are rendered on the server instead? See [.NET MVC](/notes/dotnet-mvc/getting-started).

## Installing the .NET SDK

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

### An editor

| Editor | Notes |
|---|---|
| **Visual Studio** (Windows) | Full IDE with a debugger, test runner and project templates |
| **JetBrains Rider** (all platforms) | Full IDE, free for non-commercial use |
| **VS Code** + the **C# Dev Kit** extension | Lightweight; good for learning |

## Creating the project

```bash
dotnet new webapi -o ShopApi     # create a Web API project in a ShopApi folder
cd ShopApi
```

The template makes a **Minimal API** (endpoints written in `Program.cs`). Add `--use-controllers` for one that uses controller classes instead; both styles are covered later, in [Minimal APIs](/notes/dotnet-api/minimal-apis) and [Controller APIs](/notes/dotnet-api/controller-apis).

In an IDE, it's **File → New Project** (or **New Solution**) and the **ASP.NET Core Web API** template. Visual Studio asks a few questions: pick **.NET 10**, leave **Enable OpenAPI support** ticked, and tick **Use controllers** only if you want controllers. In VS Code, run **.NET: New Project** from the command palette.

## What's in the folder

```text
ShopApi/
  ShopApi.csproj                 project file: .NET version and NuGet packages
  Program.cs                     the whole app: services, pipeline, endpoints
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

`ImplicitUsings` adds the common `using` lines for you, so `Program.cs` needs none. Where to put new files as the API grows is covered next, in [Folder Structure](/notes/dotnet-api/folder-structure).

> **Tip:** Run `dotnet new gitignore` in the folder before your first commit, so `bin/` and `obj/` stay out of Git.

## Running it

```bash
dotnet run      # builds and starts the app
```

```text
Now listening on: http://localhost:5256
Application started. Press Ctrl+C to shut down.
Hosting environment: Development
```

The port number is picked at random when the project is created; it's in `launchSettings.json`. The template has one example endpoint, so try it in a browser or with `curl`:

```bash
curl http://localhost:5256/weatherforecast
# [{"date":"2026-12-13","temperatureC":19,"summary":"Balmy","temperatureF":66}, …]
```

- **Ctrl + C** stops the app.
- `dotnet watch` runs it and reloads when you save a file, which is handy while you learn.
- In an IDE, press **Run** (or **F5** to run with the debugger).
- Open `ShopApi.http` in Visual Studio or Rider (or VS Code with the REST Client extension) and click **Send request** next to each one.
- `http://localhost:5256/openapi/v1.json` is an **OpenAPI** document: a machine-readable description of every endpoint, created for you in Development. Tools such as Postman, Bruno or Scalar read it to let you try the API.

## How `Program.cs` works

Every ASP.NET Core app follows the same four steps:

```csharp
var builder = WebApplication.CreateBuilder(args);   // 1. Create a builder (config, logging, DI)

builder.Services.AddOpenApi();                      // 2. Register services

var app = builder.Build();

if (app.Environment.IsDevelopment())                // 3. Set up the request pipeline (middleware)
{
    app.MapOpenApi();
}
app.UseHttpsRedirection();

app.MapGet("/weatherforecast", () => /* … */);      // 4. Map endpoints (URL + method → code)

app.Run();                                          // Start listening for requests
```

| Piece | Job | Page |
|---|---|---|
| **Services** | Objects your code needs, created for you (dependency injection) | [Dependency Injection & Middleware](/notes/dotnet-api/dependency-injection-and-middleware) |
| **Middleware** | Steps every request passes through: HTTPS, errors, authentication… | [Dependency Injection & Middleware](/notes/dotnet-api/dependency-injection-and-middleware) |
| **Endpoints** | The code that handles one URL and method | [Minimal APIs](/notes/dotnet-api/minimal-apis) |
| **Configuration** | Settings from `appsettings.json` and environment variables | [Configuration & Environment Variables](/notes/dotnet-api/configuration-and-environment-variables) |

> **Gotcha:** When you run the `http` profile you may see "Failed to determine the https port for redirect." That's `UseHttpsRedirection()` noticing there's no HTTPS address. It's harmless locally; use the `https` profile (`dotnet run --launch-profile https`) to run with HTTPS.

## A first change

Add two endpoints to `Program.cs`, just above `app.Run()`:

```csharp
app.MapGet("/hello/{name}", (string name) => $"Hello {name}!");

app.MapGet("/products/{id:int}", (int id) =>
    new Product(id, "Desk lamp", 24.99m));

app.Run();

record Product(int Id, string Name, decimal Price);
```

Restart (or let `dotnet watch` reload), then:

```text
GET /hello/Sam      →  200  Hello Sam!                                      (text/plain)
GET /products/1     →  200  {"id":1,"name":"Desk lamp","price":24.99}       (application/json)
GET /products/abc   →  404  ({id:int} only matches whole numbers)
```

Two things happened for free: the `{id}` part of the URL was converted to an `int` parameter, and the returned object was turned into **JSON** with camelCase names. A string comes back as plain text; anything else as JSON.

## Useful commands

| Command | Does |
|---|---|
| `dotnet new webapi -o Name` | Create a Web API project |
| `dotnet run` / `dotnet watch` | Run (and reload on save) |
| `dotnet build` | Compile and show errors |
| `dotnet add package Name` | Add a NuGet package |
| `dotnet test` | Run the tests (see [Testing](/notes/dotnet-api/testing)) |
| `dotnet new sln` + `dotnet sln add` | Group several projects (API, class library, tests) into a **solution** |

## Quick recap

- A web API returns data (JSON) over HTTP for other programs; ASP.NET Core builds one in C#.
- Install the .NET 10 SDK, check with `dotnet --version`.
- `dotnet new webapi -o ShopApi` (add `--use-controllers` for controllers), or the **ASP.NET Core Web API** template in your IDE.
- `dotnet run` starts it; `dotnet watch` reloads on save; the OpenAPI document is at `/openapi/v1.json` in Development.
- `Program.cs`: create the builder → register services → build → middleware → map endpoints → `Run`.
- Returned objects become camelCase JSON; route values like `{id:int}` become typed parameters.
