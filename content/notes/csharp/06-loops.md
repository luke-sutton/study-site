# Loops

> **Remember:** Use `foreach` to go through every item of a collection, `for` when you need the **index** or custom steps, and `while` / `do...while` when you don't know how many times you'll loop. LINQ (`Where`, `Select`) is for **transforming** collections.

## Which loop should I use?

| I want to… | Use |
|---|---|
| Go through every item | `foreach (var item in items)` |
| Count / need the index / step by 2 | `for (int i = 0; i < n; i++)` |
| Index **and** item | `for` loop, or `foreach (var (item, i) in items.Select((x, i) => (x, i)))` |
| Keys and values of a dictionary | `foreach (var (key, value) in dict)` |
| Repeat until a condition changes | `while (condition)` |
| Run at least once | `do { } while (condition);` |
| Build a new collection from an old one | LINQ: `items.Select(...)`, `items.Where(...)` |

## `for` loop

```csharp
for (int i = 0; i < 5; i++)
{
    Console.WriteLine(i);           // 0, 1, 2, 3, 4
}

for (int i = 10; i > 0; i -= 2)
{
    Console.WriteLine(i);           // 10, 8, 6, 4, 2
}

string[] fruits = { "apple", "banana", "cherry" };
for (int i = 0; i < fruits.Length; i++)     // arrays: Length; lists: Count
{
    Console.WriteLine($"{i}: {fruits[i]}");
}
```

The three parts: **initialiser** (`int i = 0`), **condition** (`i < 5`), **iterator** (`i++`).

## `foreach` loop

```csharp
foreach (var fruit in fruits)
{
    Console.WriteLine(fruit);
}

foreach (char c in "hello")
{
    Console.WriteLine(c);
}

var ages = new Dictionary<string, int> { ["Ann"] = 31, ["Bo"] = 25 };
foreach (var (name, age) in ages)            // deconstruct KeyValuePair
{
    Console.WriteLine($"{name} is {age}");
}
foreach (var pair in ages)
{
    Console.WriteLine($"{pair.Key}: {pair.Value}");
}
```

> **Gotcha:** You can't add to or remove from a collection while `foreach`-ing over it — you'll get `InvalidOperationException`. Loop over a copy (`.ToList()`) or use a `for` loop backwards.

```csharp
for (int i = list.Count - 1; i >= 0; i--)
{
    if (list[i] < 0) list.RemoveAt(i);       // safe: going backwards
}
list.RemoveAll(x => x < 0);                  // or simply this
```

## `while` and `do...while`

```csharp
int attempts = 0;
while (attempts < 3)
{
    Console.WriteLine($"Trying... {attempts}");
    attempts++;
}

string? input;
do
{
    Console.Write("Type yes: ");
    input = Console.ReadLine();
} while (input != "yes");                    // body runs at least once
```

> **Warning:** Make sure the condition eventually becomes false, or the loop never ends.

## `break` and `continue`

```csharp
foreach (var n in new[] { 1, 2, 3, 4, 5, 6 })
{
    if (n == 2) continue;      // skip to the next item
    if (n == 5) break;         // leave the loop
    Console.WriteLine(n);      // 1, 3, 4
}
```

To leave **nested** loops, move them into a method and `return`, or use a flag variable.

## Repeating N times

```csharp
for (int i = 0; i < 3; i++) Console.WriteLine("Hi");
foreach (var i in Enumerable.Range(1, 5)) { }   // 1, 2, 3, 4, 5
```

## LINQ instead of loops (for transforming data)

```csharp
var nums = new List<int> { 1, 2, 3, 4 };

var doubled = nums.Select(n => n * 2).ToList();     // [2, 4, 6, 8]
var evens = nums.Where(n => n % 2 == 0).ToList();   // [2, 4]
int total = nums.Sum();                              // 10
bool anyBig = nums.Any(n => n > 3);                  // true
nums.ForEach(n => Console.WriteLine(n));             // List<T> only
```

(See the *LINQ* page.)

## Async loops

```csharp
foreach (var url in urls)
{
    var html = await client.GetStringAsync(url);    // one after another
}
await Task.WhenAll(urls.Select(u => client.GetStringAsync(u)));   // in parallel
await foreach (var item in GetItemsAsync()) { }    // IAsyncEnumerable<T>
Parallel.ForEach(items, item => Process(item));    // CPU-bound work on many threads
```

## Quick recap

- `foreach` for items, `for` for indexes and steps, `while` / `do...while` for unknown counts.
- Arrays use `.Length`, lists use `.Count`.
- Don't modify a collection inside `foreach` — loop backwards or use `RemoveAll`.
- `break` exits, `continue` skips.
- LINQ (`Select`, `Where`) to transform instead of hand-written loops.
