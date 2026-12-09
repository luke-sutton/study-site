# Modern C# Cheatsheet

> **Remember:** Modern C# focuses on **less boilerplate** and **safer code** — records, pattern matching, nullable references, and concise syntax.

## Feature timeline (highlights)

| Version | Notable features |
|---|---|
| C# 6 | String interpolation `$""`, `?.`, `nameof`, expression-bodied members |
| C# 7 | Tuples, `out var`, pattern matching (`is`), local functions |
| C# 8 | Nullable reference types, switch expressions, `using` declarations, default interface methods, async streams |
| C# 9 | Records, `init`, top-level statements, target-typed `new()` |
| C# 10 | `global using`, file-scoped namespaces, record structs |
| C# 11 | Raw string literals, `required` members, list patterns, generic math |
| C# 12 | Primary constructors for classes, collection expressions `[1, 2]` |
| C# 13 | `params` collections, new `Lock` type |

## Syntax shortcuts

```csharp
namespace MyApp.Services;                   // file-scoped namespace

global using System.Text.Json;              // available in every file

Person p = new("Ann", 30);                  // target-typed new

var (name, age) = GetPerson();              // tuple deconstruction
(string Name, int Age) GetPerson() => ("Ann", 30);

Console.WriteLine(nameof(p.Name));          // "Name" — refactor-safe

int[] numbers = [1, 2, 3];
int[] more = [..numbers, 4, 5];             // spread
```

## List patterns (C# 11)

```csharp
var result = numbers switch
{
    [] => "empty",
    [var only] => $"one: {only}",
    [1, .., var last] => $"starts with 1, ends with {last}",
    _ => "other"
};
```

## Local functions

```csharp
int Factorial(int n)
{
    return Calc(n);
    static int Calc(int x) => x <= 1 ? 1 : x * Calc(x - 1);
}
```

## Indices and ranges

```csharp
var arr = new[] { 10, 20, 30, 40 };
arr[^1];      // 40 — from the end
arr[1..3];    // { 20, 30 } — end exclusive
```

## Span<T>

`Span<T>` is a view over a contiguous block of memory (array, stack, string) **without allocating**. Used for high-performance parsing.

```csharp
ReadOnlySpan<char> span = "2024-01-15".AsSpan();
int year = int.Parse(span[..4]);
```

## Common interview distinctions

| Pair | Difference |
|---|---|
| `const` vs `readonly` | `const` is compile-time and implicitly static; `readonly` is set at runtime (constructor) |
| `ref` vs `out` | `ref` must be initialised before passing; `out` must be assigned by the method |
| `in` parameter | Pass by reference, read-only |
| `is` vs `as` | `is` tests (and can pattern-match); `as` casts or returns `null` |
| `==` vs `Equals` | `==` is reference equality for classes unless overloaded; `Equals` can be overridden |
| `string` vs `StringBuilder` | `string` immutable; `StringBuilder` mutable, for many appends |
| `abstract` vs `virtual` | `abstract` has no body and must be overridden; `virtual` has a body and may be overridden |
| `override` vs `new` | `override` replaces in the virtual call chain; `new` hides the member (no polymorphism) |
| `First` vs `Single` | `First` takes the first match; `Single` throws if there's more than one |
| `IEnumerable` vs `IQueryable` | In-memory vs translatable (e.g. to SQL) |

## Quick recap

- Know which version introduced the big features.
- Learn the "X vs Y" pairs — they're classic interview questions.
- `Span<T>` for allocation-free slicing.
