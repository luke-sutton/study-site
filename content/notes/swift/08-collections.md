# Collections

> **Remember:** Swift's three main collections are **Array** (ordered), **Dictionary** (key → value) and **Set** (unique values). All are **value types**, and they're **strongly typed** — `[String]` can only hold strings.

## Arrays

```swift
var fruits = ["apple", "banana"]          // [String]
var empty: [Int] = []
var zeros = Array(repeating: 0, count: 5)

fruits.append("cherry")
fruits += ["fig", "lime"]
fruits.insert("kiwi", at: 0)
fruits.remove(at: 0)
fruits.removeLast()
fruits.removeAll { $0.hasPrefix("f") }
fruits.count
fruits.isEmpty
fruits[0]                                 // ⚠️ crashes if out of range
fruits.first                              // Optional — safe
fruits.last
fruits.contains("apple")
fruits.firstIndex(of: "banana")           // Int?
fruits.sort()                             // in place
let sorted = fruits.sorted()              // new array
let sortedByLength = fruits.sorted { $0.count < $1.count }
fruits[1...2]                             // ArraySlice
```

> **Gotcha:** Accessing an index that doesn't exist **crashes**. Check `indices.contains(i)` or use `.first` / `.last`.

### Transforming

```swift
let nums = [1, 2, 3, 4]
nums.map { $0 * 2 }                       // [2, 4, 6, 8]
nums.filter { $0.isMultiple(of: 2) }      // [2, 4]
nums.reduce(0, +)                         // 10
nums.compactMap { Int("\($0)") }          // map and drop nils
[[1, 2], [3]].flatMap { $0 }              // [1, 2, 3]
nums.contains { $0 > 3 }                  // true
nums.allSatisfy { $0 > 0 }                // true
nums.min(), nums.max()                    // Optionals
Dictionary(grouping: words, by: { $0.first! })   // group into a dictionary
```

## Dictionaries

```swift
var ages: [String: Int] = ["Ann": 31, "Bo": 25]
ages["Cy"] = 40                           // add or update
ages["Bo"] = nil                          // remove
let annAge = ages["Ann"]                  // Int? — the key might not exist
let zedAge = ages["Zed", default: 0]      // with a default
ages["Ann", default: 0] += 1              // handy for counting
ages.keys, ages.values, ages.count
ages.updateValue(32, forKey: "Ann")       // returns the old value
for (name, age) in ages { }               // unordered!
```

Counting with a dictionary:

```swift
var counts: [Character: Int] = [:]
for char in "hello" {
    counts[char, default: 0] += 1
}
```

## Sets

```swift
var tags: Set<String> = ["swift", "ios"]
tags.insert("swiftui")
tags.remove("ios")
tags.contains("swift")                    // fast O(1)
let unique = Set([1, 2, 2, 3])            // {1, 2, 3}

a.union(b), a.intersection(b), a.subtracting(b), a.symmetricDifference(b)
a.isSubset(of: b)
```

Elements must be **Hashable** (Strings, numbers and most standard types are).

## Which one?

| Need | Use |
|---|---|
| Ordered list | `Array` |
| Look up by key | `Dictionary` |
| Unique values / fast `contains` | `Set` |
| Fixed group of different types | Tuple |

## Value semantics

```swift
var a = [1, 2, 3]
var b = a          // a copy (cheap — copy-on-write)
b.append(4)        // a is unchanged
let c = [1, 2]
c.append(3)        // ❌ a `let` array can't change
```

## Quick recap

- `[T]`, `[K: V]`, `Set<T>`; all value types; `let` makes them immutable.
- Out-of-range array access crashes — prefer `.first`, `.last`, bounds checks.
- Dictionary lookups return optionals; `[key, default: x]` for defaults and counting.
- `map`, `filter`, `reduce`, `compactMap`, `sorted(by:)`.
