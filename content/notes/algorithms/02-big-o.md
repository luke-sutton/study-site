# Big O Notation

> **Remember:** Big O describes **how the work grows as the input grows** — it ignores constants and focuses on the worst-case trend.

## The common complexities (fastest → slowest)

| Big O | Name | Example | n = 1,000 → steps (roughly) |
|---|---|---|---|
| O(1) | Constant | Array index, hash map lookup | 1 |
| O(log n) | Logarithmic | Binary search | 10 |
| O(n) | Linear | Loop through an array | 1,000 |
| O(n log n) | Linearithmic | Merge sort, efficient sorting | 10,000 |
| O(n²) | Quadratic | Nested loops over the same data | 1,000,000 |
| O(2ⁿ) | Exponential | Naive recursive Fibonacci, all subsets | astronomically many |
| O(n!) | Factorial | All permutations (brute-force travelling salesman) | even worse |

## How to work it out

1. **Count the loops**. One loop over n → O(n). A loop inside a loop → O(n²).
2. **Drop constants**. O(2n) → O(n). O(n/2) → O(n).
3. **Keep the biggest term**. O(n² + n) → O(n²).
4. **Different inputs, different letters**. Looping over `a` then `b` → O(a + b). Nested → O(a × b).
5. **Halving each step** → O(log n).

```js
// O(n)
function sum(arr) {
  let total = 0
  for (const x of arr) total += x
  return total
}

// O(n²)
function hasDuplicate(arr) {
  for (let i = 0; i < arr.length; i++)
    for (let j = i + 1; j < arr.length; j++)
      if (arr[i] === arr[j]) return true
  return false
}

// O(n) — trade memory for speed with a Set
function hasDuplicateFast(arr) {
  const seen = new Set()
  for (const x of arr) {
    if (seen.has(x)) return true
    seen.add(x)
  }
  return false
}
```

> **Tip:** "Use a hash map/set" is the most common way to turn O(n²) into O(n).

## Space complexity

Big O also measures **extra memory**. `hasDuplicateFast` uses O(n) space for the Set; `hasDuplicate` uses O(1). Recursion uses stack space proportional to its depth.

## Best, average, worst

- **Big O** — upper bound (usually means worst case in practice).
- **Big Ω (Omega)** — lower bound.
- **Big Θ (Theta)** — tight bound.

Quicksort: average O(n log n), worst O(n²).

**Amortised** O(1): e.g. pushing to a dynamic array is usually O(1); occasionally it resizes (O(n)), but averaged over many pushes it's O(1).

## Quick recap

- O(1) < O(log n) < O(n) < O(n log n) < O(n²) < O(2ⁿ) < O(n!).
- Drop constants and lower-order terms.
- Nested loops multiply; sequential loops add.
- Hash sets/maps often turn O(n²) into O(n).
