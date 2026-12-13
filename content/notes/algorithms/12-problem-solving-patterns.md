# Problem-Solving Patterns

> **Remember:** Most interview problems are variations on a few patterns: **hash maps**, **two pointers**, **sliding windows**, **BFS/DFS**, **divide and conquer**, **greedy**, **backtracking** and **dynamic programming**. Start with brute force, then ask which pattern removes the wasted work.

## Two pointers and sliding windows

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

```js
// Longest substring without repeating characters: O(n)
function longestUnique(s) {
  const lastSeen = new Map()
  let start = 0, best = 0
  for (let end = 0; end < s.length; end++) {
    if (lastSeen.get(s[end]) >= start) start = lastSeen.get(s[end]) + 1   // shrink the window
    lastSeen.set(s[end], end)
    best = Math.max(best, end - start + 1)
  }
  return best
}

longestUnique('abcabcbb')   // 3 ("abc")
```

### Why a sliding window is still O(n)

Many sliding windows have an inner `while` loop that shrinks the window from the left. That looks like O(n²), but it isn't: the left edge only ever moves **forwards**, so each item enters the window once (when `end` reaches it) and leaves at most once (when `start` passes it). That's at most 2n moves in total, which is O(n).

```js
// Shortest subarray with a sum of at least target (positive numbers): O(n)
function shortestWithSum(nums, target) {
  let start = 0, sum = 0, best = Infinity
  for (let end = 0; end < nums.length; end++) {
    sum += nums[end]
    while (sum >= target) {            // shrink while the rule still holds
      best = Math.min(best, end - start + 1)
      sum -= nums[start++]
    }
  }
  return best === Infinity ? 0 : best
}

shortestWithSum([2, 3, 1, 2, 4, 3], 7)   // 2 ([4, 3])
```

## Strategies

| Strategy | Idea | Example |
|---|---|---|
| **Divide and conquer** | Split, solve parts, combine | Merge sort, binary search |
| **Greedy** | Take the best local choice each step | Coin change with standard coins, Dijkstra, interval scheduling |
| **Backtracking** | Try options, undo on dead ends | Sudoku, N-Queens, permutations |
| **Brute force** | Try everything | Fine for tiny inputs; a baseline |

> **Note:** Greedy is fast but only correct when the problem has the "greedy choice property". Coin change with coins {1, 3, 4} for 6: greedy picks 4+1+1 (3 coins) but 3+3 (2 coins) is optimal → needs DP.

## Choosing a data structure

| Structure | Access | Search | Insert | Delete | Notes |
|---|---|---|---|---|---|
| Array / List | O(1) | O(n) | O(n) (O(1) at end) | O(n) | Contiguous memory, cache-friendly |
| Linked list | O(n) | O(n) | O(1) at known node | O(1) at known node | No random access |
| Hash table (Map/Dictionary) | — | O(1) avg | O(1) avg | O(1) avg | Worst O(n) with many collisions |
| Stack | O(n) | O(n) | O(1) push | O(1) pop | LIFO |
| Queue | O(n) | O(n) | O(1) enqueue | O(1) dequeue | FIFO |
| Binary search tree (balanced) | O(log n) | O(log n) | O(log n) | O(log n) | Sorted order; unbalanced → O(n) |
| Heap (priority queue) | O(1) min/max | O(n) | O(log n) | O(log n) remove top | Always know the smallest/largest |
| Trie | — | O(length of word) | O(length) | O(length) | Prefix search / autocomplete |
| Graph | — | O(V + E) traversal | | | Nodes + edges |

## Which pattern?

| The problem mentions… | Try |
|---|---|
| "Have we seen this before?", counts, pairs summing to a target | Hash map / set |
| A **sorted** array, pairs, palindromes | Two pointers |
| A contiguous subarray or substring | Sliding window |
| Sorted data, or "smallest value that works" | Binary search |
| Shortest path, levels, nearest | BFS |
| All paths, connected parts, cycles | DFS |
| "Top K", "smallest/largest so far" | Heap |
| All combinations/permutations | Backtracking |
| "How many ways", "minimum cost", overlapping choices | Dynamic programming |

## Problem-solving checklist (interviews)

1. Clarify inputs, outputs, edge cases (empty, one item, duplicates, negatives).
2. Work an example by hand.
3. State the brute-force approach and its Big O.
4. Optimise: hash map? sort first? two pointers? sliding window? BFS/DFS? DP?
5. Code it, then test with your examples and edge cases.
6. State final time and space complexity.

## Quick recap

- Brute force first, then optimise.
- Hash maps, two pointers and sliding windows turn many O(n²) problems into O(n).
- Greedy is fast but only sometimes correct; backtracking tries and undoes.
- Pick structures by the operations you need to be fast.
