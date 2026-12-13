# Classes & Objects

> **Remember:** A **class** bundles data (fields and properties) with behaviour (methods). The four pillars of OOP are **Encapsulation**, **Abstraction**, **Inheritance** and **Polymorphism**. Use **records** for immutable data.

## A class

```csharp
public class BankAccount
{
    private decimal _balance;                       // field — private state

    public string Owner { get; }                    // read-only auto-property
    public string? Nickname { get; set; }           // read/write auto-property
    public decimal Balance => _balance;             // computed, read-only

    public BankAccount(string owner)                // constructor
    {
        Owner = owner;
    }

    public void Deposit(decimal amount)
    {
        if (amount <= 0) throw new ArgumentException("Amount must be positive");
        _balance += amount;
    }
}

var account = new BankAccount("Ann");
account.Deposit(50m);
Console.WriteLine(account.Balance);
```

**Primary constructors** (C# 12) shorten simple classes:

```csharp
public class Greeter(string name)
{
    public string Greet() => $"Hello {name}";
}
```

## Properties

```csharp
public int Age { get; set; }                         // auto-property
public string Name { get; init; } = "";              // set only during initialisation
public required string Email { get; init; }          // must be set when created
public int Score { get; private set; }               // public read, private write

private int _stock;
public int Stock
{
    get => _stock;
    set => _stock = value >= 0 ? value : throw new ArgumentOutOfRangeException(nameof(value));
}
```

Object initialiser: `var u = new User { Name = "Ann", Email = "a@b.com" };`

## Access modifiers

| Modifier | Visible to |
|---|---|
| `public` | Everyone |
| `private` | This class only (default for members) |
| `protected` | This class and subclasses |
| `internal` | This project/assembly (default for classes) |
| `protected internal` | Same assembly **or** subclasses |
| `private protected` | Subclasses in the same assembly |

## Inheritance and polymorphism

```csharp
public class Animal
{
    public string Name { get; init; } = "";
    public virtual string Speak() => "...";         // can be overridden
}

public class Dog : Animal
{
    public override string Speak() => "Woof";        // replace behaviour
}

public sealed class Puppy : Dog { }                  // can't be inherited further

List<Animal> pets = [new Dog { Name = "Rex" }, new Animal()];
foreach (var p in pets) Console.WriteLine(p.Speak());   // polymorphism: "Woof", "..."
```

A class can inherit directly from **only one class** (C# has *single inheritance*), but it can implement **many interfaces** (see the next section). It still gets everything further up the chain: `Puppy` inherits from `Dog`, which inherits from `Animal`.

```csharp
public class Cat : Animal { }
public class Robot { }
public class RoboCat : Cat, Robot { }       // ❌ error: only one base class allowed
public class Pet : Animal, IComparable<Pet> // ✅ one class plus any number of interfaces
{
    public int CompareTo(Pet? other) => string.Compare(Name, other?.Name);
}
```

Call the parent with `base.Speak()` or `: base(args)` in a constructor.

## Interfaces and abstract classes

```csharp
public interface IShape
{
    double Area();
}

public abstract class Shape : IShape
{
    public abstract double Area();                    // must be implemented
    public override string ToString() => $"{GetType().Name}: {Area():F2}";
}

public class Circle(double radius) : Shape
{
    public override double Area() => Math.PI * radius * radius;
}
```

| | Interface | Abstract class |
|---|---|---|
| How many per class | Many | One |
| Instance fields / constructors | No | Yes |
| Use for | A capability/contract (`IComparable`, `IDisposable`) | Shared code + state for related classes |

## Static members

```csharp
public static class MathHelpers
{
    public static int Square(int x) => x * x;
}
MathHelpers.Square(4);
```

## Records

```csharp
public record Person(string Name, int Age);

var a = new Person("Ann", 30);
var b = new Person("Ann", 30);
a == b;                          // true — value equality
var older = a with { Age = 31 }; // non-destructive copy
Console.WriteLine(a);            // Person { Name = Ann, Age = 30 }
```

`record` = reference type; `record struct` = value type. Great for DTOs and immutable data.

## Structs

`struct` is a small **value type** (e.g. `Point`), copied on assignment, no inheritance.

## The four pillars

| Pillar | Meaning |
|---|---|
| **Encapsulation** | Hide state behind methods/properties (`_balance` only changes via `Deposit`) |
| **Abstraction** | Expose *what*, hide *how* (interfaces) |
| **Inheritance** | Reuse and extend a base class |
| **Polymorphism** | One interface, many implementations (`virtual` / `override`) |

## Quick recap

- Fields are private; expose properties (`get; set;`, `init`, `required`).
- `virtual` / `override` for polymorphism; `sealed` stops inheritance; `abstract` forces it.
- One base class, many interfaces.
- `record` for immutable data with value equality and `with`.
