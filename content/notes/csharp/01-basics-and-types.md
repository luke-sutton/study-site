# Basics & the Type System

> **Remember:** C# is **statically typed** and **compiled**. Every variable has a type known at compile time, and types are either **value types** or **reference types**.

## A minimal program

```csharp
// Program.cs — "top-level statements" (C# 9+)
var name = "World";
Console.WriteLine($"Hello, {name}!");
```

Code runs on the **.NET runtime (CLR)**. C# compiles to **IL** (Intermediate Language), which the **JIT** compiler turns into machine code at runtime.

## Common built-in types

| C# keyword | .NET type | Example |
|---|---|---|
| `int` | `System.Int32` | `42` |
| `long` | `System.Int64` | `42L` |
| `double` | `System.Double` | `3.14` |
| `decimal` | `System.Decimal` | `19.99m` — use for money |
| `bool` | `System.Boolean` | `true` |
| `char` | `System.Char` | `'A'` |
| `string` | `System.String` | `"hi"` |
| `object` | `System.Object` | base of everything |

## Value types vs reference types

| | Value types | Reference types |
|---|---|---|
| Examples | `int`, `bool`, `double`, `DateTime`, `struct`, `enum` | `class`, `string`, arrays, `interface`, `delegate`, `record` |
| Variable holds | The data itself | A reference (pointer) to data on the heap |
| Assignment copies | The whole value | The reference only |
| Default | `0`, `false`, etc. | `null` |

```csharp
int a = 1;
int b = a;
b = 2;            // a is still 1

var p1 = new Person { Name = "Ann" };
var p2 = p1;
p2.Name = "Bo";   // p1.Name is "Bo" too — same object
```

> **Note:** `string` is a reference type but **immutable** and compares by value with `==`, so it often *feels* like a value type.

## `var`

`var` lets the compiler infer the type. It's still **statically typed** — you can't change it later.

```csharp
var count = 10;      // int
count = "ten";       // compile error
```

## Nullable types

```csharp
int? maybeAge = null;           // Nullable<int> — value type that can be null
if (maybeAge.HasValue) Console.WriteLine(maybeAge.Value);
int age = maybeAge ?? 0;        // null-coalescing

string? nickname = null;        // nullable reference type (C# 8+, with <Nullable>enable</Nullable>)
int len = nickname?.Length ?? 0; // null-conditional
nickname ??= "none";            // assign if null
```

With **nullable reference types** on, the compiler warns when you might dereference `null`.

## Strings

```csharp
var name = "Ann";
var msg = $"Hello {name}, you are {age} years old";   // interpolation
var path = @"C:\files\new";                            // verbatim (no escapes)
var json = """
    { "name": "Ann" }
    """;                                               // raw string literal (C# 11)

string.IsNullOrWhiteSpace(input);
name.ToUpper(); name.Contains("n"); name.Split(',');
```

For building strings in a loop, use `StringBuilder` (strings are immutable, so `+=` creates a new string each time).

## Control flow

```csharp
if (x > 0) { } else if (x < 0) { } else { }

for (int i = 0; i < 10; i++) { }
foreach (var item in items) { }
while (running) { }

// switch expression (C# 8+)
string label = score switch
{
    >= 90 => "A",
    >= 70 => "B",
    _ => "C"          // _ is the discard / default
};
```

## Pattern matching

```csharp
if (obj is string s && s.Length > 0) Console.WriteLine(s);

var description = shape switch
{
    Circle { Radius: > 10 } => "big circle",
    Circle c => $"circle r={c.Radius}",
    Square => "square",
    null => "nothing",
    _ => "unknown"
};
```

## Casting & conversion

```csharp
double d = 3.7;
int i = (int)d;               // explicit cast → 3 (truncates)
int parsed = int.Parse("42"); // throws on bad input
if (int.TryParse(input, out var n)) { }  // safe parse
var obj = (object)42;         // boxing: value type → object
var back = (int)obj;          // unboxing
var str = obj as string;      // null if not a string (no exception)
```

## Quick recap

- Value types copy data; reference types copy references.
- `var` is inferred, still static.
- `?` for nullable; `??`, `?.`, `??=` to handle null.
- Switch expressions + pattern matching replace long if/else chains.
