# Modules & Packages

> **Remember:** C# organises code with **namespaces** (imported with `using`), compiles each **project** into an **assembly** (`.dll`/`.exe`), and installs third-party libraries from **NuGet**.

## Namespaces

```csharp
// Services/EmailSender.cs
namespace MyApp.Services;          // file-scoped namespace (C# 10)

public class EmailSender { }
```

```csharp
// Program.cs
using MyApp.Services;              // import the namespace
using Json = System.Text.Json.JsonSerializer;   // alias

var sender = new EmailSender();
```

- Convention: namespaces match the **folder structure** (`MyApp.Services` → `Services/`).
- `global using System.Text.Json;` makes a namespace available in every file of the project.
- **Implicit usings** (on by default) automatically import common namespaces like `System`, `System.Linq` and `System.Collections.Generic`.

## Projects and assemblies

| Term | Meaning |
|---|---|
| **Project** (`.csproj`) | Source files + settings + package references |
| **Assembly** | The compiled output (`.dll` or `.exe`) |
| **Solution** (`.sln` / `.slnx`) | A group of related projects |
| **Project reference** | One project using another in the same solution |

```bash
dotnet new sln -n Shop
dotnet new classlib -n Shop.Core
dotnet new webapi -n Shop.Api
dotnet sln add Shop.Core Shop.Api
dotnet add Shop.Api reference Shop.Core    # Shop.Api can now use Shop.Core
```

`internal` members are visible only inside their own assembly — a good way to hide implementation details.

## NuGet packages

```bash
dotnet add package Serilog                   # install latest
dotnet add package Newtonsoft.Json --version 13.0.3
dotnet remove package Serilog
dotnet list package --outdated
dotnet restore                               # download everything in the .csproj
```

```xml
<!-- MyApp.csproj -->
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net9.0</TargetFramework>
    <Nullable>enable</Nullable>
    <ImplicitUsings>enable</ImplicitUsings>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="Serilog" Version="4.0.0" />
    <ProjectReference Include="..\Shop.Core\Shop.Core.csproj" />
  </ItemGroup>
</Project>
```

For large solutions, **Central Package Management** (`Directory.Packages.props`) keeps versions in one place.

## Common dotnet commands

| Command | Does |
|---|---|
| `dotnet new <template>` | Create a project (`console`, `classlib`, `webapi`, `mvc`, `xunit`) |
| `dotnet build` | Compile |
| `dotnet run` | Build and run |
| `dotnet test` | Run tests |
| `dotnet publish -c Release` | Produce deployable output |
| `dotnet tool install -g dotnet-ef` | Install a CLI tool |

## Well-known packages

| Area | Packages |
|---|---|
| Data | Entity Framework Core, Dapper |
| Logging | Serilog, NLog |
| Testing | xUnit, NUnit, Moq, NSubstitute, FluentAssertions |
| Validation | FluentValidation |
| HTTP resilience | Polly / Microsoft.Extensions.Http.Resilience |
| Mapping / messaging | Mapster, MediatR |

## Quick recap

- `namespace` organises types; `using` imports; file-scoped namespaces save indentation.
- Projects compile to assemblies; solutions group projects; `internal` = assembly-only.
- `dotnet add package` installs from NuGet into the `.csproj`.
