# Operators

> **Remember:** Integer division **truncates** (`7 / 2` is `3`). Use `??`, `?.` and `??=` to handle `null` safely, and `is` for type checks and pattern matching.

## Arithmetic

| Operator | Meaning | Example |
|---|---|---|
| `+` `-` `*` | Add, subtract, multiply | `2 * 3` → `6` |
| `/` | Divide | `7 / 2` → `3` (ints!) · `7 / 2.0` → `3.5` |
| `%` | Remainder | `7 % 2` → `1` |
| `++` / `--` | Increment / decrement | `i++` |

```csharp
int a = 7, b = 2;
double result = (double)a / b;   // 3.5 — cast first
Math.Pow(2, 10);                 // 1024 — no ** operator
Math.Round(2.5);                 // 2 (banker's rounding by default!)
Math.Round(2.5, MidpointRounding.AwayFromZero);   // 3
```

## Assignment

```csharp
x += 5;  x -= 3;  x *= 2;  x /= 4;  x %= 3;
name ??= "Guest";      // assign only if null
```

## Comparison

`==`, `!=`, `>`, `<`, `>=`, `<=`

- On value types and `string`, `==` compares **values**.
- On classes, `==` compares **references** (unless the type overloads it — records do).

## Logical

```csharp
isAdult && hasTicket     // AND (short-circuits)
isAdmin || isOwner       // OR  (short-circuits)
!isBanned                // NOT
```

`&` and `|` on bools evaluate **both** sides; on integers they're bitwise.

## Null operators

```csharp
string name = input ?? "Guest";           // null-coalescing
int? len = customer?.Address?.Street?.Length;   // null-conditional
customer?.Notify();                       // only calls if not null
list ??= new List<string>();              // null-coalescing assignment
string definitelyNotNull = maybe!;        // null-forgiving: tells the compiler "trust me"
```

## Conditional (ternary)

```csharp
string label = age >= 18 ? "adult" : "minor";
```

## Type testing and casting

```csharp
if (obj is string s && s.Length > 0) { }  // type pattern + declaration
if (obj is not null) { }
var str = obj as string;                  // null if not a string (no exception)
var n = (int)obj;                         // cast — throws InvalidCastException if wrong
typeof(string)                            // the Type object
obj.GetType()
nameof(customer.Name)                     // "Name"
```

## Relational and logical patterns

```csharp
bool isTeen = age is >= 13 and <= 19;
bool isWeekend = day is DayOfWeek.Saturday or DayOfWeek.Sunday;
```

## Ranges and indices

```csharp
int[] nums = { 10, 20, 30, 40 };
nums[^1];       // 40 — from the end
nums[1..3];     // { 20, 30 } — end exclusive
```

## Overflow

```csharp
int max = int.MaxValue;
max + 1;                 // wraps to int.MinValue silently
checked(max + 1);        // throws OverflowException
```

## Quick recap

- Int division truncates — cast to `double` first.
- `==` compares references for classes (values for records/strings).
- `??`, `?.`, `??=` for nulls; `is` for type checks and patterns.
- `^1` = last element; `1..3` is end-exclusive.
