# Common Patterns at a Glance

> **Remember:** Most code is built from a handful of **patterns**. Once you can see "that's a running total" or "that's a search that stops early", you can read a whole block at once instead of line by line.

## The patterns

| Pattern | What it looks like | What it means |
|---|---|---|
| **Accumulator** | a variable set to `0`, `""` or `[]` before a loop, then added to inside it | "add everything up" or "build a result" |
| **Counter** | a map of `key → count`, increased by 1 inside a loop | "how many of each?" |
| **Best so far** | a variable set to the first item, replaced when something better turns up | "find the biggest / smallest / best" |
| **Search with early exit** | a loop with a `return` or `break` inside an `if` | "find the first one that matches" |
| **Filter → map → reduce** | a chain of method calls | "keep some, change them, combine them" |
| **Guard clause** | an `if` at the top of a function that returns early | "handle the special case first" |
| **Swap** | `temp = a; a = b; b = temp` | "exchange two values" |
| **Flag** | a `false` boolean that's set to `true` inside a loop | "did this ever happen?" |

## Accumulator: building a result

Look for a variable created **just before** a loop and updated **inside** it. Its starting value tells you what's being built: `0` for a sum, `1` for a product, `""` for a string, `[]` for a list.

```js
const words = ['read', 'the', 'code']
let initials = ''
for (const w of words) {
  initials += w[0].toUpperCase()
}
console.log(initials)   // RTC
```

```python
words = ["read", "the", "code"]
initials = ""
for w in words:
    initials += w[0].upper()
print(initials)   # RTC
```

```csharp
string[] words = { "read", "the", "code" };
string initials = "";
foreach (string w in words)
{
    initials += char.ToUpper(w[0]);
}
Console.WriteLine(initials);   // RTC
```

## Counter: how many of each?

A map (dictionary) where each key's value goes up by one. You'll often see a "get the current count, or 0 if there isn't one" step.

```js
const votes = ['red', 'blue', 'red', 'green', 'red']
const counts = new Map()
for (const v of votes) {
  counts.set(v, (counts.get(v) ?? 0) + 1)
}
console.log(counts.get('red'))   // 3
```

```python
votes = ["red", "blue", "red", "green", "red"]
counts = {}
for v in votes:
    counts[v] = counts.get(v, 0) + 1
print(counts["red"])   # 3
```

```csharp
string[] votes = { "red", "blue", "red", "green", "red" };
var counts = new Dictionary<string, int>();
foreach (string v in votes)
{
    counts[v] = counts.GetValueOrDefault(v) + 1;
}
Console.WriteLine(counts["red"]);   // 3
```

## Best so far: the biggest, smallest or best

A variable starts as the **first item** (or a very small/large number), and inside the loop it's **replaced** only when something better comes along. The comparison (`>` or `<`) tells you whether it's looking for the biggest or the smallest.

```js
const temps = [12, 19, 7, 23, 15]
let warmest = temps[0]
for (const t of temps) {
  if (t > warmest) warmest = t
}
console.log(warmest)   // 23
```

```python
temps = [12, 19, 7, 23, 15]
warmest = temps[0]
for t in temps:
    if t > warmest:
        warmest = t
print(warmest)   # 23
```

```csharp
int[] temps = { 12, 19, 7, 23, 15 };
int warmest = temps[0];
foreach (int t in temps)
{
    if (t > warmest) warmest = t;
}
Console.WriteLine(warmest);   // 23
```

## Search with early exit

A loop with a `return` (or `break`) inside an `if` is **looking for something**. It stops at the **first** match. The line after the loop is what happens if nothing matched.

```js
function firstNegative(nums) {
  for (const n of nums) {
    if (n < 0) return n      // found it: stop
  }
  return null                // looked at everything: no match
}

console.log(firstNegative([3, -2, 5, -8]))   // -2
console.log(firstNegative([1, 2]))           // null
```

```python
def first_negative(nums):
    for n in nums:
        if n < 0:
            return n         # found it: stop
    return None              # looked at everything: no match

print(first_negative([3, -2, 5, -8]))   # -2
print(first_negative([1, 2]))           # None
```

```csharp
int? FirstNegative(int[] nums)
{
    foreach (int n in nums)
    {
        if (n < 0) return n;     // found it: stop
    }
    return null;                 // looked at everything: no match
}

Console.WriteLine(FirstNegative(new[] { 3, -2, 5, -8 }));   // -2
Console.WriteLine(FirstNegative(new[] { 1, 2 }) ?? 0);      // 0
```

## Filter → map → reduce

A chain of method calls reads **top to bottom**, one step at a time. Write down the list after each step:

```js
const prices = [5, 12, 8, 20]
const total = prices
  .filter((p) => p >= 8)      // [12, 8, 20]
  .map((p) => p * 2)          // [24, 16, 40]
  .reduce((sum, p) => sum + p, 0)
console.log(total)            // 80
```

```python
prices = [5, 12, 8, 20]
doubled = [p * 2 for p in prices if p >= 8]   # [24, 16, 40]
total = sum(doubled)
print(total)                                  # 80
```

```csharp
int[] prices = { 5, 12, 8, 20 };
int total = prices
    .Where(p => p >= 8)       // 12, 8, 20
    .Select(p => p * 2)       // 24, 16, 40
    .Sum();
Console.WriteLine(total);     // 80
```

| Step | JavaScript | Python | C# (LINQ) |
|---|---|---|---|
| Keep some | `filter` | `if` in a comprehension | `Where` |
| Change each | `map` | the expression at the start of a comprehension | `Select` |
| Combine into one | `reduce` | `sum`, `max`, `"".join` … | `Sum`, `Aggregate` … |

> **Tip:** Read a Python comprehension starting from the `for`: `[p * 2 for p in prices if p >= 8]` means "**for** each `p` in `prices`, **if** `p >= 8`, give `p * 2`".

## Lazy chains run when you use them

JavaScript's `filter` and `map` run straight away and give you a new array. A C# LINQ chain (and a Python **generator expression** in round brackets) is different: it's **lazy**. It's only a recipe, and the work happens when something reads the result, such as `Count()`, `ToList()`, a `foreach` or `list(...)`. If the source list changes in between, the result sees the change:

```csharp
var list = new List<int> { 5, 10 };
var big = list.Where(n => n > 4);   // nothing has run yet
list.Add(20);
Console.WriteLine(big.Count());     // 3: the filter runs now, and sees 20
```

```python
nums = [5, 10]
big = (n for n in nums if n > 4)    # a generator: nothing has run yet
nums.append(20)
print(len(list(big)))               # 3
```

**Fix** (when you want a snapshot): call `.ToList()` in C#, or use square brackets for a list comprehension in Python. A lazy chain is also run **again** every time it's read in C#, and a Python generator can only be read **once**.

## Quick recap

- Starting value before a loop + update inside = accumulator.
- `count = count + 1` in a map = counter.
- "Replace it if this one's better" = best so far.
- `return` inside an `if` inside a loop = search that stops at the first match.
- Method chains: write down the list after each step.
- LINQ chains and Python generators are lazy: they run when the result is read, and see later changes.
