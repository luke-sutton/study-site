# Conditionals

> **Remember:** `if / else if / else` for general decisions, the **ternary** for picking a value, and **switch expressions** with pattern matching to replace long `if` chains.

## if / else if / else

```csharp
int score = 72;

if (score >= 90)
{
    Console.WriteLine("A");
}
else if (score >= 70)
{
    Console.WriteLine("B");
}
else
{
    Console.WriteLine("C");
}
```

Conditions must be **`bool`** — `if (count)` doesn't compile; write `if (count > 0)`.

## Combining conditions

```csharp
if (age >= 18 && hasTicket) { }
if (isAdmin || isOwner) { }
if (!(a && b)) { }
if (age is >= 13 and <= 19) { }          // pattern combinators
if (input is null or "") { }
```

## Ternary

```csharp
string label = age >= 18 ? "adult" : "minor";
```

## switch statement

```csharp
switch (day)
{
    case DayOfWeek.Saturday:
    case DayOfWeek.Sunday:                 // several cases share a block
        Console.WriteLine("Weekend");
        break;                             // break is required — no fall-through
    case DayOfWeek.Monday:
        Console.WriteLine("Back to work");
        break;
    default:
        Console.WriteLine("Weekday");
        break;
}
```

## switch expression (C# 8+)

Shorter, returns a value, and the compiler warns if you miss a case:

```csharp
string grade = score switch
{
    >= 90 => "A",
    >= 70 => "B",
    >= 50 => "C",
    _ => "F"                      // _ is the default (discard)
};

decimal shipping = (country, weight) switch     // tuple pattern
{
    ("UK", < 1) => 3.99m,
    ("UK", _) => 6.99m,
    (_, < 1) => 9.99m,
    _ => 14.99m
};
```

## Pattern matching

```csharp
// Type pattern
if (shape is Circle c) Console.WriteLine(c.Radius);

// Property pattern
var description = order switch
{
    { Status: OrderStatus.Paid, Total: > 100 } => "Big paid order",
    { Status: OrderStatus.Paid } => "Paid",
    null => "No order",
    _ => "Other"
};

// List pattern (C# 11)
var result = numbers switch
{
    [] => "empty",
    [var only] => $"one item: {only}",
    [1, .., var last] => $"starts with 1, ends with {last}",
    _ => "something else"
};
```

## Guard clauses

```csharp
public string Ship(Order? order)
{
    if (order is null) return "No order";
    if (!order.IsPaid) return "Not paid";
    return "Shipping!";
}

ArgumentNullException.ThrowIfNull(order);   // built-in guard
```

## Quick recap

- `if` conditions must be real `bool`s.
- `switch` statements need `break`; no implicit fall-through.
- Switch expressions + patterns (`>= 90`, `{ Prop: value }`, `[1, ..]`, `_`).
- `is` patterns: `is null`, `is >= 13 and <= 19`, `is Circle c`.
