# Searching

> **Remember:** **Linear search** checks every item: O(n), works on anything. **Binary search** needs **sorted** data and halves the search space each step: O(log n).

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

## Binary search beyond arrays

The idea works on anything **sorted or monotonic** (false, false, …, true, true):

- First/last position of a value in a sorted array (keep searching after a match).
- The smallest speed, capacity or size that satisfies a condition ("binary search on the answer").
- `git bisect` finds the commit that introduced a bug the same way.

> **Gotcha:** Off-by-one errors are the classic bug. Be clear whether `hi` is inclusive (`lo <= hi`) or exclusive (`lo < hi`), and make sure every branch shrinks the range.

## Quick recap

- Linear search: O(n), no sorting needed.
- Binary search: sorted data, O(log n): a million items in about 20 steps.
- Works on any monotonic condition; watch the loop bounds.
