# Sorting

> **Remember:** Good general-purpose sorts are **O(n log n)**. Merge sort is always O(n log n) and **stable**; quick sort is fast in practice but O(n²) with bad pivots; insertion sort is great for small or nearly sorted data. In real code, use the built-in sort.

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

## Insertion sort

Take each item and slide it left into its place, like sorting playing cards in your hand:

```js
function insertionSort(arr) {
  for (let i = 1; i < arr.length; i++) {
    const item = arr[i]
    let j = i - 1
    while (j >= 0 && arr[j] > item) {
      arr[j + 1] = arr[j]    // shift bigger items right
      j--
    }
    arr[j + 1] = item
  }
  return arr
}
```

## Sorting with a comparator

A **comparator** tells a sort how to order two items `a` and `b`: return a **negative** number to put `a` first, a **positive** number to put `b` first, or 0 to keep them as they are. For numbers, subtracting does the job:

```js
[5, 1, 10].sort((a, b) => a - b)   // [1, 5, 10]: ascending
[5, 1, 10].sort((a, b) => b - a)   // [10, 5, 1]: descending
```

> **Gotcha:** JavaScript's `[10, 9, 1].sort()` gives `[1, 10, 9]`: it compares as **strings**. Pass a comparator: `.sort((a, b) => a - b)`. A comparator that returns `true`/`false` (like `(a, b) => a > b`) doesn't work reliably either: it never returns a negative number.

## Quick recap

- O(n log n) is the target; O(n²) sorts are for teaching or tiny inputs.
- Merge sort: stable, O(n) extra space. Quick sort: in place, watch the pivot.
- Stable = equal items keep their order.
- Use built-in sorts (TimSort in JS/Python, introsort in .NET) with a proper comparator: `(a, b) => a - b` ascending, `(a, b) => b - a` descending.
