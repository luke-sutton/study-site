# Collections

> **Remember:** `List<T>` is your default list, `Dictionary<TKey, TValue>` for lookups by key, `HashSet<T>` for unique items. Arrays are fixed-size.

## Arrays

```csharp
int[] nums = { 3, 1, 2 };
int[] zeros = new int[5];            // { 0, 0, 0, 0, 0 }
string[] names = ["Ann", "Bo"];      // collection expression (C# 12)
nums.Length;                          // 3
nums[0];  nums[^1];                   // first, last
Array.Sort(nums);
int[,] grid = new int[3, 3];          // 2-D array
```

## List<T>

```csharp
var fruits = new List<string> { "apple", "banana" };
fruits.Add("cherry");
fruits.AddRange(["fig", "lime"]);
fruits.Insert(0, "kiwi");
fruits.Remove("banana");              // first match; returns bool
fruits.RemoveAt(0);
fruits.RemoveAll(f => f.StartsWith("l"));
fruits.Contains("fig");               // O(n)
fruits.IndexOf("fig");                // -1 if missing
fruits.Count;                          // number of items
fruits.Sort();
fruits.Sort((a, b) => a.Length.CompareTo(b.Length));
fruits.Find(f => f.Length > 4);
fruits.Clear();
```

## Dictionary<TKey, TValue>

```csharp
var ages = new Dictionary<string, int>
{
    ["Ann"] = 31,
    ["Bo"] = 25
};
ages["Cy"] = 40;                       // add or overwrite
ages.Add("Dee", 22);                   // throws if the key exists
ages["Zed"];                           // KeyNotFoundException if missing!
if (ages.TryGetValue("Zed", out int age)) { }   // safe lookup
ages.ContainsKey("Ann");
ages.Remove("Bo");
ages.GetValueOrDefault("Zed", 0);
foreach (var (name, a) in ages) { }
```

## HashSet<T>

```csharp
var tags = new HashSet<string> { "csharp", "dotnet" };
tags.Add("csharp");                    // returns false — already there
tags.Contains("dotnet");               // O(1)
tags.UnionWith(other);
tags.IntersectWith(other);
```

## Queue, Stack and more

```csharp
var queue = new Queue<string>();       // first in, first out
queue.Enqueue("a"); queue.Dequeue();

var stack = new Stack<int>();          // last in, first out
stack.Push(1); stack.Pop(); stack.Peek();

var pq = new PriorityQueue<string, int>();   // lowest priority value first
pq.Enqueue("urgent", 1);
```

## Which one?

| Need | Use |
|---|---|
| Fixed size, fastest access | `T[]` |
| Ordered, resizable list | `List<T>` |
| Lookup by key (O(1)) | `Dictionary<TKey, TValue>` |
| Unique items / fast `Contains` | `HashSet<T>` |
| First in, first out | `Queue<T>` |
| Last in, first out | `Stack<T>` |
| Read-only view | `IReadOnlyList<T>`, `IReadOnlyDictionary<K,V>` |
| Thread-safe | `ConcurrentDictionary<K,V>`, `ConcurrentQueue<T>` |
| Never changes after creation | `ImmutableList<T>`, `FrozenDictionary<K,V>` |

## Collection interfaces

| Interface | Gives you |
|---|---|
| `IEnumerable<T>` | Can be looped with `foreach` — the most general |
| `ICollection<T>` | + `Count`, `Add`, `Remove` |
| `IList<T>` | + index access `[i]` |
| `IReadOnlyList<T>` | Index + count, no changes |
| `IDictionary<K,V>` | Key/value operations |

> **Tip:** Accept the most general interface you need as a parameter (often `IEnumerable<T>` or `IReadOnlyList<T>`) and return concrete or read-only types.

## Collection expressions (C# 12)

```csharp
List<int> a = [1, 2, 3];
int[] b = [..a, 4, 5];        // spread
```

## Quick recap

- Arrays: fixed, `.Length`. Lists: resizable, `.Count`.
- `Dictionary` indexer throws on missing keys — use `TryGetValue`.
- `HashSet` for uniqueness; `Queue`/`Stack`/`PriorityQueue` for ordering.
- Program to interfaces like `IEnumerable<T>`.
