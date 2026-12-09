# Generics & Delegates

> **Remember:** **Generics** (`List<T>`) let one class or method work with any type while staying type-safe. **Delegates** (`Func`, `Action`) are type-safe references to methods — the basis of lambdas, LINQ and events.

## Generic methods and classes

```csharp
public static T Max<T>(T a, T b) where T : IComparable<T>
    => a.CompareTo(b) >= 0 ? a : b;

Max(3, 7);            // 7 — T inferred as int
Max("a", "b");        // "b"

public class Repository<T> where T : class, IEntity
{
    private readonly List<T> _items = [];
    public void Add(T item) => _items.Add(item);
    public T? Find(int id) => _items.FirstOrDefault(x => x.Id == id);
}

var repo = new Repository<Customer>();
```

Without generics you'd use `object`, losing type safety and **boxing** value types.

## Constraints

| Constraint | `T` must… |
|---|---|
| `where T : class` | Be a reference type |
| `where T : struct` | Be a non-nullable value type |
| `where T : new()` | Have a public parameterless constructor |
| `where T : BaseClass` | Inherit from `BaseClass` |
| `where T : IInterface` | Implement the interface |
| `where T : notnull` | Be non-nullable |

## Generic interfaces you'll use

`IEnumerable<T>`, `IComparable<T>`, `IEquatable<T>`, `IRepository<T>`, `ILogger<T>`.

## Delegates

```csharp
Func<int, int, int> add = (a, b) => a + b;    // last type = return type
Func<string> getName = () => "Ann";           // no parameters, returns string
Action<string> log = msg => Console.WriteLine(msg);   // returns void
Action cleanup = () => Console.WriteLine("done");
Predicate<int> isEven = n => n % 2 == 0;      // returns bool

add(2, 3);           // 5
```

| Delegate | Signature |
|---|---|
| `Action` / `Action<T1..>` | Takes 0–16 parameters, returns `void` |
| `Func<TResult>` / `Func<T1.., TResult>` | Takes parameters, returns `TResult` |
| `Predicate<T>` | Takes `T`, returns `bool` |

Custom delegate types are possible (`delegate int Op(int a, int b);`) but `Func`/`Action` usually suffice.

## Passing behaviour around

```csharp
decimal ApplyDiscount(decimal price, Func<decimal, decimal> rule) => rule(price);

ApplyDiscount(100m, p => p * 0.9m);         // 90
ApplyDiscount(100m, p => p - 15m);          // 85
```

## Events

Events are delegates that other code can **subscribe** to (the Observer pattern):

```csharp
public class Button
{
    public event EventHandler? Clicked;
    public void Click() => Clicked?.Invoke(this, EventArgs.Empty);
}

var button = new Button();
button.Clicked += (sender, e) => Console.WriteLine("Clicked!");   // subscribe
button.Click();
```

> **Warning:** Unsubscribe (`-=`) from long-lived publishers, or subscribers can't be garbage collected (a memory leak).

## Covariance and contravariance (briefly)

- `IEnumerable<out T>` is **covariant**: an `IEnumerable<string>` can be used where `IEnumerable<object>` is expected.
- `Action<in T>` is **contravariant**: an `Action<object>` can be used where `Action<string>` is expected.

## Quick recap

- Generics give reusable, type-safe code without boxing.
- Constraints (`where T : ...`) say what `T` must support.
- `Func` returns a value, `Action` returns void, `Predicate` returns bool.
- Events are delegates with subscribe/unsubscribe — remember to unsubscribe.
