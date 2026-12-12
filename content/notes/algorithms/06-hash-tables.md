# Hash Tables

> **Remember:** A hash table (Map, Dictionary, `dict`, `Set`) stores **key → value** pairs and finds a key in **O(1) on average** by hashing it to a bucket. "Use a hash map" is the most common way to turn an O(n²) solution into O(n).

## Using one

```js
const ages = new Map()
ages.set('Ann', 34)
ages.get('Ann')        // 34
ages.has('Ben')        // false
ages.delete('Ann')

const seen = new Set([1, 2, 3])
seen.has(2)            // true
```

| Language | Map | Set |
|---|---|---|
| JavaScript | `Map` (or an object) | `Set` |
| Python | `dict` | `set` |
| C# | `Dictionary<K, V>` | `HashSet<T>` |

## How they work

Keys are passed through a **hash function** to choose a bucket. **Collisions** (two keys, same bucket) are handled by chaining (lists in buckets) or open addressing (probe the next slot).

```js
const counts = new Map()
for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1)
```

| Operation | Average | Worst (many collisions) |
|---|---|---|
| Insert, look up, delete | O(1) | O(n) |

Keys must be **hashable** and shouldn't change while stored. Order is not guaranteed in every language (JS `Map` and Python `dict` keep insertion order).

## Classic uses

| Problem | Idea |
|---|---|
| Two Sum | Store each number's index; check whether `target - x` is already there |
| Duplicates | Add to a set; seen before → duplicate |
| Counting / anagrams | Map from item to count |
| Grouping | Map from a key (e.g. sorted letters) to a list |
| Caching | Map from input to a computed result (memoisation) |

```js
function twoSum(nums, target) {
  const indexOf = new Map()
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i]
    if (indexOf.has(need)) return [indexOf.get(need), i]
    indexOf.set(nums[i], i)
  }
  return null
}
```

## Quick recap

- Key → value with O(1) average insert, lookup and delete.
- Hash function picks the bucket; collisions handled by chaining or probing.
- Sets for "seen before?"; maps for counts, groups, indexes and caches.
