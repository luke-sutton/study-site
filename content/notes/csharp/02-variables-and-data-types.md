# Variables & Data Types

> **Remember:** Every variable has a type known at **compile time**. Types are either **value types** (hold the data) or **reference types** (hold a reference to an object on the heap).

## Declaring variables

```csharp
int age = 30;
string name = "Ann";
var price = 9.99m;         // inferred as decimal — still statically typed
const double Pi = 3.14159; // compile-time constant
age = 31;                  // reassign
age = "thirty";            // compile error — type can't change
```

## Built-in types

| Keyword | .NET type | Example | Notes |
|---|---|---|---|
| `int` | `Int32` | `42` | Default whole number |
| `long` | `Int64` | `42L` | Big whole numbers |
| `double` | `Double` | `3.14` | Default decimal number (approximate) |
| `float` | `Single` | `3.14f` | Less precise |
| `decimal` | `Decimal` | `19.99m` | **Exact** — use for money |
| `bool` | `Boolean` | `true` | |
| `char` | `Char` | `'A'` | One UTF-16 character |
| `string` | `String` | `"hi"` | Reference type, immutable |
| `object` | `Object` | anything | Base of all types |
| `DateTime` / `DateOnly` / `TimeSpan` | | `DateTime.Now` | Dates and times |
| `Guid` | | `Guid.NewGuid()` | Unique IDs |

Underscores make big numbers readable: `1_000_000`.

## Value types vs reference types

| | Value types | Reference types |
|---|---|---|
| Examples | `int`, `double`, `bool`, `char`, `DateTime`, `struct`, `enum` | `class`, `string`, arrays, `record`, interfaces, delegates |
| Variable holds | The data itself | A reference to an object on the heap |
| Assignment copies | The whole value | The reference only |
| Default value | `0`, `false`… | `null` |

```csharp
int a = 1;
int b = a;
b = 2;               // a is still 1

var p1 = new Person { Name = "Ann" };
var p2 = p1;
p2.Name = "Bo";      // p1.Name is "Bo" too — same object
```

## Nullable types

```csharp
int? maybeAge = null;          // nullable value type
if (maybeAge.HasValue) Console.WriteLine(maybeAge.Value);
int age = maybeAge ?? 0;

string? nickname = null;       // nullable reference type (compiler warns about null use)
int length = nickname?.Length ?? 0;
```

With `<Nullable>enable</Nullable>` (the default in new projects) the compiler warns when you might use `null` unsafely.

## Converting types

```csharp
double d = 3.7;
int i = (int)d;                  // explicit cast → 3 (truncates)
long big = i;                    // implicit widening — safe
int parsed = int.Parse("42");    // throws FormatException on bad input
if (int.TryParse(input, out int n)) { /* use n */ }   // safe parsing
string s = 42.ToString();
double x = Convert.ToDouble("3.5");
```

## Default values

```csharp
int n = default;        // 0
string? s = default;    // null
```

## Enums

```csharp
enum OrderStatus { Pending, Paid, Shipped }   // underlying ints 0, 1, 2
var status = OrderStatus.Paid;
Console.WriteLine(status);                     // "Paid"
```

## Quick recap

- Static types; `var` is still static (inferred).
- `decimal` for money; `double` for science; `int` by default.
- Value types copy data; reference types copy references.
- `?` for nullable; `TryParse` for safe conversion.
