# Memory & Modern C#

> **Remember:** The **garbage collector** frees objects you no longer reference, but **unmanaged resources** (files, sockets, DB connections) need `Dispose()` — use `using`. Modern C# keeps adding features that cut boilerplate.

## Stack and heap

- **Stack** — method call frames and local value types. Freed automatically when the method returns.
- **Heap** — objects (reference types). Freed by the **garbage collector**.

## The garbage collector

- **Generational**: Gen 0 (new objects, collected often) → Gen 1 → Gen 2 (long-lived). Most objects die young, so this is efficient.
- Objects ≥ 85 KB go on the **Large Object Heap**.
- You rarely call `GC.Collect()` yourself.

## IDisposable and using

```csharp
using var file = File.OpenRead(path);          // disposed at the end of the scope
using (var conn = new SqlConnection(cs)) { }  // disposed at the end of the block
await using var stream = GetStreamAsync();     // IAsyncDisposable
```

Implement `IDisposable` when your class owns something that needs releasing.

## Boxing

Putting a value type into an `object` (or non-generic interface) copies it onto the heap — **boxing**. Getting it back is **unboxing**. Generics avoid it:

```csharp
object boxed = 42;          // boxing
int back = (int)boxed;      // unboxing
var list = new List<int>(); // no boxing
```

## Span<T>

A view over contiguous memory (array, string, stack) **without allocating**:

```csharp
ReadOnlySpan<char> date = "2025-01-15".AsSpan();
int year = int.Parse(date[..4]);
```

## Interview distinctions

| Pair | Difference |
|---|---|
| `const` vs `readonly` | `const` is compile-time and implicitly static; `readonly` is set at runtime (in the constructor) |
| `ref` vs `out` | `ref` must be initialised first; `out` must be assigned by the method |
| `is` vs `as` | `is` tests (and pattern-matches); `as` casts or returns `null` |
| `==` vs `Equals` | `==` is reference equality for classes unless overloaded; `Equals` can be overridden |
| `string` vs `StringBuilder` | Immutable vs mutable for many appends |
| `abstract` vs `virtual` | Must override (no body) vs may override (has a body) |
| `override` vs `new` | Participates in polymorphism vs hides the base member |
| `class` vs `struct` | Reference type on the heap vs value type, copied |
| `class` vs `record` | Reference equality vs value equality + `with` |
| `IEnumerable` vs `IQueryable` | In memory vs translated to SQL |
| `Task.Run` vs `async` I/O | CPU work on the thread pool vs waiting without a thread |

## Feature timeline (highlights)

| Version | Notable features |
|---|---|
| C# 6 | `$""` interpolation, `?.`, `nameof`, expression-bodied members |
| C# 7 | Tuples, `out var`, pattern matching with `is`, local functions |
| C# 8 | Nullable reference types, switch expressions, `using` declarations, async streams |
| C# 9 | Records, `init`, top-level statements, target-typed `new()` |
| C# 10 | `global using`, file-scoped namespaces, record structs |
| C# 11 | Raw string literals, `required`, list patterns |
| C# 12 | Primary constructors for classes, collection expressions `[1, 2]` |
| C# 13 | `params` collections, `System.Threading.Lock` |

## Handy modern syntax

```csharp
namespace MyApp;                        // file-scoped namespace
Person p = new("Ann", 30);              // target-typed new
var (name, age) = GetPerson();          // tuple deconstruction
int[] more = [..numbers, 4, 5];         // spread
string json = """{"a": 1}""";           // raw string
```

## Quick recap

- Stack for locals/value types, heap for objects; generational GC.
- `using` for anything `IDisposable`.
- Generics avoid boxing; `Span<T>` avoids allocations.
- Learn the "X vs Y" pairs — classic interview questions.
