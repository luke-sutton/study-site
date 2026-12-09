# Collections, Generics & LINQ

> **Remember:** LINQ lets you **query any collection** with methods like `Where`, `Select` and `OrderBy`. Most LINQ queries are **lazy** — they run when you iterate.

## Common collections

| Type | Use for |
|---|---|
| `T[]` (array) | Fixed size |
| `List<T>` | Resizable ordered list — your default |
| `Dictionary<TKey, TValue>` | Fast key → value lookups (O(1)) |
| `HashSet<T>` | Unique items, fast `Contains` |
| `Queue<T>` | First in, first out |
| `Stack<T>` | Last in, first out |
| `IEnumerable<T>` | "Something you can loop over" — the base interface |

```csharp
var nums = new List<int> { 1, 2, 3 };
List<string> names = ["Ann", "Bo"];       // collection expression (C# 12)
nums.Add(4); nums.Remove(1); nums.Count;

var ages = new Dictionary<string, int> { ["Ann"] = 30 };
ages["Bo"] = 25;
if (ages.TryGetValue("Cy", out var cyAge)) { }  // safe lookup
```

## Generics

```csharp
public class Repository<T> where T : class, IEntity, new()
{
    private readonly List<T> _items = [];
    public void Add(T item) => _items.Add(item);
    public T? Find(int id) => _items.FirstOrDefault(x => x.Id == id);
}

public static T Max<T>(T a, T b) where T : IComparable<T>
    => a.CompareTo(b) >= 0 ? a : b;
```

Constraints: `where T : class` (reference type), `struct`, `new()` (has a parameterless constructor), `SomeBase`, `ISomeInterface`, `notnull`.

## Interfaces you'll see everywhere

| Interface | Meaning |
|---|---|
| `IEnumerable<T>` | Can be iterated with `foreach`; forward-only |
| `ICollection<T>` | + `Count`, `Add`, `Remove` |
| `IList<T>` | + index access `[i]` |
| `IReadOnlyList<T>` | Read-only view with index + count |
| `IQueryable<T>` | Query that can be **translated** (e.g. to SQL by EF Core) |

## Delegates & lambdas

A **delegate** is a type-safe function reference.

```csharp
Func<int, int, int> add = (a, b) => a + b;   // takes 2 ints, returns int
Action<string> log = msg => Console.WriteLine(msg); // returns void
Predicate<int> isEven = n => n % 2 == 0;    // returns bool
```

## LINQ

```csharp
var people = new List<Person> { new("Ann", 31), new("Bo", 17), new("Cy", 45) };

var adults = people
    .Where(p => p.Age >= 18)          // filter
    .OrderBy(p => p.Name)             // sort (ThenBy for secondary)
    .Select(p => p.Name)              // project
    .ToList();                        // execute now

// Query syntax — same thing
var adults2 = from p in people
              where p.Age >= 18
              orderby p.Name
              select p.Name;
```

### Most-used operators

| Operator | Does |
|---|---|
| `Where` | Filter |
| `Select` | Transform each item |
| `SelectMany` | Flatten nested collections |
| `OrderBy` / `OrderByDescending` / `ThenBy` | Sort |
| `GroupBy` | Group by key |
| `Join` | Join two sequences |
| `First` / `FirstOrDefault` | First item (throws / returns default if none) |
| `Single` / `SingleOrDefault` | Exactly one (throws if more than one) |
| `Any` / `All` | Booleans |
| `Count` / `Sum` / `Average` / `Min` / `Max` | Aggregates |
| `Distinct`, `Skip`, `Take`, `Chunk` | Misc |
| `ToList` / `ToArray` / `ToDictionary` | Execute and materialise |

```csharp
var byAge = people.GroupBy(p => p.Age >= 18 ? "adult" : "minor")
                  .Select(g => new { g.Key, Count = g.Count() });
```

### Deferred execution

```csharp
var query = people.Where(p => p.Age > 18);  // nothing runs yet
people.Add(new("Dee", 50));
var list = query.ToList();                  // runs now — includes Dee
```

> **Gotcha:** Iterating a deferred query twice runs it twice. Call `.ToList()` if you'll reuse the results (especially with database queries).

### `IEnumerable` vs `IQueryable`

- `IEnumerable<T>` + LINQ → runs **in memory** in C#.
- `IQueryable<T>` + LINQ → builds an **expression tree** that a provider (EF Core) turns into **SQL**.

Calling `.AsEnumerable()` or `.ToList()` too early pulls everything into memory before filtering.

## Quick recap

- `List<T>` and `Dictionary<K,V>` cover most needs.
- Generics + constraints (`where T : ...`) give reusable, type-safe code.
- `Func`/`Action` + lambdas power LINQ.
- LINQ is lazy until `ToList`/`First`/`Count` etc.
