# Recursion

> **Remember:** A recursive function calls itself on a **smaller** version of the problem. Every recursive function needs a **base case** (when to stop) and a **recursive case** that moves towards it. Each call uses stack space.

## The shape of a recursive function

```js
function factorial(n) {
  if (n <= 1) return 1          // base case
  return n * factorial(n - 1)   // recursive case
}
```

Each call adds a **stack frame**. Too deep → **stack overflow**. Any recursion can be rewritten as a loop with an explicit stack.

## Tracing a call

```text
factorial(4)
= 4 * factorial(3)
= 4 * (3 * factorial(2))
= 4 * (3 * (2 * factorial(1)))
= 4 * (3 * (2 * 1))          ← base case reached, now unwind
= 24
```

## Recursion on lists and trees

Recursion fits data that contains smaller copies of itself:

```js
// Sum of an array: first item + sum of the rest
const sum = arr => (arr.length === 0 ? 0 : arr[0] + sum(arr.slice(1)))

// Depth of a tree: 1 + the deeper subtree
const depth = node => (node ? 1 + Math.max(depth(node.left), depth(node.right)) : 0)
```

## Common mistakes

| Mistake | Result |
|---|---|
| No base case, or one that's never reached | Infinite recursion → stack overflow |
| The recursive call doesn't make the problem smaller | Same |
| Recomputing the same calls over and over | Exponential time: fix with memoisation (see [Dynamic Programming](/notes/algorithms/dynamic-programming)) |

## Recursion vs loops

| Recursion | Loop |
|---|---|
| Natural for trees, graphs, divide and conquer, backtracking | Natural for walking a list |
| Uses O(depth) stack space | O(1) extra space |
| Can overflow the stack on deep inputs | No stack limit |

## Quick recap

- Base case + recursive case on a smaller input.
- Each call adds a stack frame; too deep → stack overflow.
- Great for trees and divide-and-conquer; memoise repeated work.
- Any recursion can become a loop with an explicit stack.
