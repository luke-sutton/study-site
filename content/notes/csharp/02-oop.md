# Classes, OOP & Records

> **Remember:** The four pillars of OOP are **Encapsulation**, **Abstraction**, **Inheritance** and **Polymorphism**.

## A class

```csharp
public class BankAccount
{
    private decimal _balance;                  // field (private state)

    public string Owner { get; }               // read-only auto-property
    public decimal Balance => _balance;        // expression-bodied property
    public string? Nickname { get; set; }      // read/write auto-property

    public BankAccount(string owner)           // constructor
    {
        Owner = owner;
    }

    public void Deposit(decimal amount)
    {
        if (amount <= 0) throw new ArgumentException("Amount must be positive");
        _balance += amount;
    }
}

var acc = new BankAccount("Ann");
acc.Deposit(50m);
```

**Primary constructors** (C# 12) shorten this:

```csharp
public class Greeter(string name)
{
    public string Greet() => $"Hello {name}";
}
```

## Access modifiers

| Modifier | Visible to |
|---|---|
| `public` | Everyone |
| `private` | Same class only (default for members) |
| `protected` | Same class + subclasses |
| `internal` | Same assembly (project) — default for classes |
| `protected internal` | Same assembly OR subclasses |
| `private protected` | Subclasses in the same assembly |

## The four pillars

### 1. Encapsulation
Hide internal state; expose behaviour. Above, `_balance` can only change via `Deposit`.

### 2. Abstraction
Expose *what* something does, not *how*. Interfaces and abstract classes do this.

### 3. Inheritance

```csharp
public class Animal
{
    public string Name { get; init; } = "";
    public virtual string Speak() => "...";       // virtual = can be overridden
}

public class Dog : Animal
{
    public override string Speak() => "Woof";     // override
}

public sealed class Puppy : Dog { }               // sealed = can't inherit further
```

C# supports **single inheritance** of classes but a class can implement **many interfaces**.

### 4. Polymorphism
One interface, many forms. Code written against `Animal` works with any subclass:

```csharp
List<Animal> pets = [new Dog(), new Cat()];
foreach (var p in pets) Console.WriteLine(p.Speak());   // Woof, Meow
```

## Interfaces vs abstract classes

```csharp
public interface IShape
{
    double Area();
    string Describe() => $"Area: {Area()}";   // default implementation (C# 8+)
}

public abstract class Shape
{
    public abstract double Area();            // must be implemented
    public override string ToString() => $"{GetType().Name} {Area():F2}";
}
```

| | Interface | Abstract class |
|---|---|---|
| Multiple? | A class can implement many | Only one base class |
| Fields / state | No instance fields | Yes |
| Constructors | No | Yes |
| Use when | Defining a *capability/contract* (`IComparable`, `IDisposable`) | Sharing *code and state* among closely related classes |

## `static`

`static` members belong to the **type**, not instances.

```csharp
public static class MathHelpers
{
    public static int Square(int x) => x * x;
}
MathHelpers.Square(4);
```

### Extension methods

Add methods to existing types without changing them:

```csharp
public static class StringExtensions
{
    public static bool IsBlank(this string? s) => string.IsNullOrWhiteSpace(s);
}
"  ".IsBlank();   // true
```

## Structs

`struct` is a **value type** — good for small, immutable data (e.g. a `Point`). No inheritance.

```csharp
public readonly struct Point(int x, int y)
{
    public int X { get; } = x;
    public int Y { get; } = y;
}
```

## Records

`record` gives you **value-based equality**, immutability and nice `ToString` for free. Perfect for DTOs.

```csharp
public record Person(string Name, int Age);

var a = new Person("Ann", 30);
var b = new Person("Ann", 30);
a == b;                          // true — compares values, not references
var older = a with { Age = 31 }; // non-destructive copy
```

`record` is a reference type; `record struct` is a value type.

## Object initialisers & `init`

```csharp
public class Options
{
    public int Retries { get; init; } = 3;   // settable only during initialisation
    public required string Url { get; init; } // must be set (C# 11)
}
var o = new Options { Url = "https://x", Retries = 5 };
```

## Equality

- `==` on classes compares **references** (unless overloaded).
- `.Equals()` can be overridden for value equality.
- `record`s and `string` compare by value.

## Quick recap

- Classes hold state + behaviour; use properties, not public fields.
- `virtual`/`override` for polymorphism; `abstract` forces implementation; `sealed` stops it.
- Interfaces = contracts (many); abstract classes = shared base (one).
- `record` for immutable data with value equality.
