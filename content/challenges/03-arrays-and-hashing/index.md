# Arrays & Hashing

> **Remember:** If you catch yourself writing a **nested loop just to look something up**, a **hash map or hash set** can usually turn O(n²) into O(n), using extra memory to save time.

## Spot it when…

- the problem asks "**have I seen this before?**" (duplicates, pairs)
- you need to **count** things (letters, words, votes)
- you need to **group** things that share something (anagrams, same category)

## How it works

A **hash set** answers "is `x` in here?" in O(1) on average. A **hash map** (a dictionary) stores a value for each key, so it answers "what did I store for `x`?" in O(1) too.

| You need… | Use | JavaScript | Python | Swift | C# |
|---|---|---|---|---|---|
| "Seen it before?" | set | `new Set()` | `set()` | `Set<T>` | `HashSet<T>` |
| "Where / how many?" | map | `new Map()` | `dict` | `[K: V]` | `Dictionary<K, V>` |

The trade-off is memory: the set or map can hold up to n items, so the space is O(n).
