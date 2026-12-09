# LINQ

> **Remember:** **LINQ** (Language Integrated Query) lets you filter, transform, sort and group any collection with methods like `Where`, `Select` and `OrderBy`. Most queries are **lazy** — they run when you loop over them or call `ToList()`.

## Method syntax (most common)

```csharp
var people = new List<Person>
{
    new("Ann", 31, "London"), new("Bo", 17, "Leeds"), new("Cy", 45, "London")
};

var adultNames = people
    .Where(p => p.Age >= 18)          // filter
    .OrderBy(p => p.Name)             // sort
    .Select(p => p.Name)              // transform
    .ToList();                        // run the query now
```

## Query syntax (same result)

```csharp
var adultNames2 =
    from p in people
    where p.Age >= 18
    orderby p.Name
    select p.Name;
```

## Operator cheat sheet

| Category | Operators |
|---|---|
| Filter | `Where`, `OfType<T>`, `Distinct`, `DistinctBy` |
| Transform | `Select`, `SelectMany` (flatten) |
| Sort | `OrderBy`, `OrderByDescending`, `ThenBy`, `Reverse` |
| Group | `GroupBy`, `Chunk`, `CountBy` |
| Join | `Join`, `GroupJoin`, `Zip` |
| Single item | `First`, `FirstOrDefault`, `Single`, `SingleOrDefault`, `Last`, `ElementAt` |
| Quantifiers | `Any`, `All`, `Contains` |
| Aggregates | `Count`, `Sum`, `Average`, `Min`, `Max`, `MinBy`, `MaxBy`, `Aggregate` |
| Paging | `Skip`, `Take`, `SkipWhile`, `TakeWhile` |
| Sets | `Union`, `Intersect`, `Except` |
| Materialise | `ToList`, `ToArray`, `ToDictionary`, `ToHashSet`, `ToLookup` |

## Examples

```csharp
people.Any(p => p.Age < 18);                         // true
people.All(p => p.Age > 10);                         // true
people.Count(p => p.City == "London");               // 2
people.Average(p => p.Age);                          // 31
people.MaxBy(p => p.Age);                            // Cy
people.FirstOrDefault(p => p.Name == "Zed");         // null
people.Select(p => new { p.Name, IsAdult = p.Age >= 18 });   // anonymous type

var byCity = people
    .GroupBy(p => p.City)
    .Select(g => new { City = g.Key, Count = g.Count(), Oldest = g.Max(p => p.Age) });

var lookup = people.ToDictionary(p => p.Name);       // name → person

var allTags = posts.SelectMany(p => p.Tags).Distinct();   // flatten lists of tags

var page = people.OrderBy(p => p.Name).Skip(20).Take(10); // paging
```

## First vs Single (and OrDefault)

| Method | 0 matches | 1 match | 2+ matches |
|---|---|---|---|
| `First` | Throws | Returns it | Returns the first |
| `FirstOrDefault` | `default` (null) | Returns it | Returns the first |
| `Single` | Throws | Returns it | **Throws** |
| `SingleOrDefault` | `default` | Returns it | **Throws** |

## Deferred execution

```csharp
var query = people.Where(p => p.Age > 18);   // nothing runs yet
people.Add(new("Dee", 50, "York"));
var list = query.ToList();                   // runs now — includes Dee
```

> **Gotcha:** Enumerating a deferred query twice runs it twice (and for a database, hits the database twice). Call `ToList()` once if you'll reuse the results.

## IEnumerable vs IQueryable

- `IEnumerable<T>` + LINQ → runs **in memory** using C# delegates.
- `IQueryable<T>` + LINQ → builds an **expression tree** that a provider (e.g. **EF Core**) translates to **SQL**.

```csharp
var cheap = db.Products.Where(p => p.Price < 10).ToList();      // WHERE in SQL ✅
var cheap2 = db.Products.ToList().Where(p => p.Price < 10);     // loads EVERY product first ❌
```

## Quick recap

- `Where` filters, `Select` transforms, `OrderBy` sorts, `GroupBy` groups.
- `First` vs `Single`; `OrDefault` returns null instead of throwing.
- Queries are lazy until `ToList`, `Count`, `First`, `foreach`…
- `IQueryable` becomes SQL; filter before `ToList()`.
