# Searching & Sorting

> **Remember:** Binary search needs **sorted** data and halves the search space each step → O(log n). Good general-purpose sorts are O(n log n).

## Linear search — O(n)

Check every item. Works on unsorted data.

## Binary search — O(log n)

```js
function binarySearch(sorted, target) {
  let lo = 0, hi = sorted.length - 1
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2)
    if (sorted[mid] === target) return mid
    if (sorted[mid] < target) lo = mid + 1
    else hi = mid - 1
  }
  return -1
}
```

1,000,000 items → at most ~20 comparisons.

## Sorting algorithms compared

| Algorithm | Best | Average | Worst | Space | Stable? | Notes |
|---|---|---|---|---|---|---|
| Bubble sort | O(n) | O(n²) | O(n²) | O(1) | ✅ | Teaching only |
| Selection sort | O(n²) | O(n²) | O(n²) | O(1) | ❌ | Few swaps |
| Insertion sort | O(n) | O(n²) | O(n²) | O(1) | ✅ | Great for small or nearly sorted data |
| Merge sort | O(n log n) | O(n log n) | O(n log n) | O(n) | ✅ | Predictable; good for linked lists |
| Quick sort | O(n log n) | O(n log n) | O(n²) | O(log n) | ❌ | Fast in practice; bad pivots → worst case |
| Heap sort | O(n log n) | O(n log n) | O(n log n) | O(1) | ❌ | In-place, guaranteed |
| Counting / Radix | O(n + k) | O(n + k) | O(n + k) | O(n + k) | ✅ | Integers in a limited range |

**Stable** = equal items keep their original order (matters when sorting by several keys).

Built-ins: JavaScript's `Array.prototype.sort` uses **TimSort** (stable, a merge + insertion hybrid). .NET's `Array.Sort` uses **introsort** (quick + heap + insertion, unstable); LINQ `OrderBy` is stable.

## Merge sort — divide and conquer

```js
function mergeSort(arr) {
  if (arr.length <= 1) return arr
  const mid = Math.floor(arr.length / 2)
  const left = mergeSort(arr.slice(0, mid))
  const right = mergeSort(arr.slice(mid))
  return merge(left, right)
}

function merge(a, b) {
  const out = []
  let i = 0, j = 0
  while (i < a.length && j < b.length) out.push(a[i] <= b[j] ? a[i++] : b[j++])
  return [...out, ...a.slice(i), ...b.slice(j)]
}
```

Split in half (log n levels) × merge each level (n work) = **O(n log n)**.

## Quick sort

1. Pick a **pivot**.
2. **Partition**: smaller items left, larger right.
3. Recursively sort each side.

A bad pivot (e.g. always the first item on already-sorted data) gives O(n²). Random or median-of-three pivots avoid this.

## Two-pointer and sliding window techniques

**Two pointers** on a sorted array — find a pair summing to a target in O(n):

```js
function pairSum(sorted, target) {
  let l = 0, r = sorted.length - 1
  while (l < r) {
    const s = sorted[l] + sorted[r]
    if (s === target) return [l, r]
    s < target ? l++ : r--
  }
  return null
}
```

**Sliding window** — longest substring without repeating characters, max sum of k consecutive items, etc. Expand the right edge, shrink the left edge when a rule breaks. O(n).

## Quick recap

- Binary search: sorted input, O(log n).
- Merge sort: O(n log n) always, stable, O(n) space.
- Quick sort: O(n log n) average, O(n²) worst, in-place.
- Insertion sort shines on small/nearly-sorted data.
- Two pointers and sliding windows turn many O(n²) problems into O(n).
