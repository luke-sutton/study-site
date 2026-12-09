# Getting Started

> **Remember:** C# is a **statically typed**, **compiled** language that runs on **.NET**. You create and run projects with the `dotnet` CLI; every statement ends with a semicolon and blocks use braces.

## Creating and running a program

```bash
dotnet --version
dotnet new console -n HelloApp     # create a console project
cd HelloApp
dotnet run                          # build and run
dotnet build                        # compile only
dotnet watch                        # re-run on file changes
```

## Your first program

```csharp
// Program.cs — "top-level statements" (C# 9+)
var name = "World";
Console.WriteLine($"Hello, {name}!");
```

The same program, written the traditional way:

```csharp
namespace HelloApp;

class Program
{
    static void Main(string[] args)
    {
        Console.WriteLine("Hello, World!");
    }
}
```

## Syntax basics

```csharp
// Single-line comment
/* Multi-line comment */
/// <summary>XML doc comment — shows in IntelliSense</summary>

int count = 0;                  // statements end with ;
if (count == 0)
{                               // blocks use braces
    Console.WriteLine("zero");
}
```

| Rule | Detail |
|---|---|
| Statements | End with `;` |
| Blocks | `{ }` |
| Case-sensitive | `name` ≠ `Name` |
| Naming | `PascalCase` for types, methods, properties; `camelCase` for locals/parameters; `_camelCase` for private fields; `IName` for interfaces |
| Strings | `"double quotes"`; `'c'` is a single `char` |

## Output and input

```csharp
Console.WriteLine("Hello");            // with newline
Console.Write("No newline");
Console.WriteLine($"Total: {total:C}"); // formatted as currency

Console.Write("Your name? ");
string? name = Console.ReadLine();     // may return null
int age = int.Parse(Console.ReadLine()!);
```

## How C# runs

```text
C# source  --(compiler)-->  IL (Intermediate Language, in a .dll)  --(JIT at runtime)-->  machine code
```

The **CLR** (Common Language Runtime) runs your code, manages memory with a **garbage collector**, and enforces type safety.

## Project files

| File | Purpose |
|---|---|
| `*.csproj` | Project settings and NuGet package references |
| `*.sln` / `*.slnx` | Groups several projects |
| `Program.cs` | Entry point |
| `bin/`, `obj/` | Build output — don't commit |

## Tooling

| Tool | Purpose |
|---|---|
| `dotnet` CLI | Create, build, run, test, publish |
| **Visual Studio / Rider / VS Code** | IDEs |
| **NuGet** | Package manager (`dotnet add package X`) |
| **xUnit / NUnit / MSTest** | Testing |

## Quick recap

- `dotnet new console`, `dotnet run`.
- Semicolons and braces; `PascalCase` for public members.
- `Console.WriteLine` / `Console.ReadLine`.
- C# compiles to IL, which the CLR JIT-compiles at runtime.
