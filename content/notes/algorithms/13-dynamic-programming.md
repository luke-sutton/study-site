# Dynamic Programming

> **Remember:** Use dynamic programming (DP) when a problem breaks into **overlapping subproblems** whose best answers build the overall best answer. Store each subproblem's result so it's computed once: **memoisation** (top-down) or **tabulation** (bottom-up).

## When DP applies

Use DP when a problem has:

1. **Overlapping subproblems** — the same sub-calculation repeats.
2. **Optimal substructure** — the best answer is built from best answers to subproblems.

## Naive Fibonacci — O(2ⁿ)

```js
const fib = n => (n < 2 ? n : fib(n - 1) + fib(n - 2))   // recomputes the same values again and again
```

## Top-down: memoisation — O(n)

```js
function fibMemo(n, memo = new Map()) {
  if (n < 2) return n
  if (memo.has(n)) return memo.get(n)
  const v = fibMemo(n - 1, memo) + fibMemo(n - 2, memo)
  memo.set(n, v)
  return v
}
```

## Bottom-up: tabulation — O(n) time, O(1) space

```js
function fibTab(n) {
  let [a, b] = [0, 1]
  for (let i = 0; i < n; i++) [a, b] = [b, a + b]
  return a
}
```

## Classic DP problems

- Climbing stairs / Fibonacci
- Coin change (fewest coins to make an amount)
- Longest common subsequence
- 0/1 knapsack
- Edit distance (Levenshtein)
- Longest increasing subsequence

## A worked example: climbing stairs

*You can climb 1 or 2 steps at a time. How many ways are there to reach step n?*

1. **Define the subproblem**: `ways(i)` = number of ways to reach step `i`.
2. **Find the recurrence**: the last move was 1 or 2 steps, so `ways(i) = ways(i - 1) + ways(i - 2)`.
3. **Base cases**: `ways(0) = 1`, `ways(1) = 1`.
4. **Order**: compute from small `i` up to `n`.

```js
function climbStairs(n) {
  const ways = [1, 1]
  for (let i = 2; i <= n; i++) ways[i] = ways[i - 1] + ways[i - 2]
  return ways[n]
}

climbStairs(5)   // 8
```

## Greedy isn't enough: coin change

With coins {1, 3, 4} and amount 6, greedy picks 4 + 1 + 1 (3 coins), but 3 + 3 (2 coins) is best. DP tries every last coin:

```js
function minCoins(coins, amount) {
  const best = Array(amount + 1).fill(Infinity)
  best[0] = 0
  for (let a = 1; a <= amount; a++)
    for (const c of coins)
      if (c <= a) best[a] = Math.min(best[a], best[a - c] + 1)
  return best[amount] === Infinity ? -1 : best[amount]
}

minCoins([1, 3, 4], 6)   // 2
```

## Quick recap

- DP = overlapping subproblems + optimal substructure.
- Steps: define the subproblem, write the recurrence, set base cases, choose the order.
- Memoisation caches recursive calls; tabulation fills a table from the bottom up.
- Classic problems: stairs, coin change, knapsack, LCS, edit distance.
