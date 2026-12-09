# Recursion, Graph Algorithms & Dynamic Programming

> **Remember:** Every recursive function needs a **base case** (when to stop) and a **recursive case** that moves towards it.

## Recursion

```js
function factorial(n) {
  if (n <= 1) return 1          // base case
  return n * factorial(n - 1)   // recursive case
}
```

Each call adds a **stack frame**. Too deep → **stack overflow**. Any recursion can be rewritten as a loop with an explicit stack.

## Graph traversal: BFS vs DFS

| | BFS (Breadth-First) | DFS (Depth-First) |
|---|---|---|
| Uses | **Queue** | **Stack** (or recursion) |
| Explores | Level by level | As deep as possible, then backtracks |
| Finds | **Shortest path in unweighted graphs** | Any path, cycles, topological order, connected components |
| Complexity | O(V + E) | O(V + E) |

```js
function bfs(graph, start) {
  const visited = new Set([start])
  const queue = [start]
  const order = []
  while (queue.length) {
    const node = queue.shift()
    order.push(node)
    for (const next of graph[node]) {
      if (!visited.has(next)) {
        visited.add(next)
        queue.push(next)
      }
    }
  }
  return order
}

function dfs(graph, node, visited = new Set()) {
  if (visited.has(node)) return visited
  visited.add(node)
  for (const next of graph[node]) dfs(graph, next, visited)
  return visited
}
```

> **Gotcha:** Always track **visited** nodes, or cycles will loop forever.

## Other graph algorithms

| Algorithm | Solves | Complexity |
|---|---|---|
| **Dijkstra** | Shortest path with **non-negative** weights | O((V + E) log V) with a heap |
| **Bellman-Ford** | Shortest path with negative weights; detects negative cycles | O(V × E) |
| **A\*** | Shortest path using a heuristic (maps, games) | Depends on heuristic |
| **Topological sort** | Order tasks with dependencies (DAGs only) — build systems, course prerequisites | O(V + E) |
| **Kruskal / Prim** | Minimum spanning tree (cheapest way to connect all nodes) | O(E log E) |
| **Union-Find** | Are two nodes connected? Merge groups | ~O(1) amortised |

## Dynamic programming (DP)

Use DP when a problem has:

1. **Overlapping subproblems** — the same sub-calculation repeats.
2. **Optimal substructure** — the best answer is built from best answers to subproblems.

### Naive Fibonacci — O(2ⁿ)

```js
const fib = n => (n < 2 ? n : fib(n - 1) + fib(n - 2))   // recomputes the same values again and again
```

### Top-down: memoisation — O(n)

```js
function fibMemo(n, memo = new Map()) {
  if (n < 2) return n
  if (memo.has(n)) return memo.get(n)
  const v = fibMemo(n - 1, memo) + fibMemo(n - 2, memo)
  memo.set(n, v)
  return v
}
```

### Bottom-up: tabulation — O(n) time, O(1) space

```js
function fibTab(n) {
  let [a, b] = [0, 1]
  for (let i = 0; i < n; i++) [a, b] = [b, a + b]
  return a
}
```

### Classic DP problems

- Climbing stairs / Fibonacci
- Coin change (fewest coins to make an amount)
- Longest common subsequence
- 0/1 knapsack
- Edit distance (Levenshtein)
- Longest increasing subsequence

## Other strategies

| Strategy | Idea | Example |
|---|---|---|
| **Divide and conquer** | Split, solve parts, combine | Merge sort, binary search |
| **Greedy** | Take the best local choice each step | Coin change with standard coins, Dijkstra, interval scheduling |
| **Backtracking** | Try options, undo on dead ends | Sudoku, N-Queens, permutations |
| **Brute force** | Try everything | Fine for tiny inputs; a baseline |

> **Note:** Greedy is fast but only correct when the problem has the "greedy choice property". Coin change with coins {1, 3, 4} for 6: greedy picks 4+1+1 (3 coins) but 3+3 (2 coins) is optimal → needs DP.

## Problem-solving checklist (interviews)

1. Clarify inputs, outputs, edge cases (empty, one item, duplicates, negatives).
2. Work an example by hand.
3. State the brute-force approach and its Big O.
4. Optimise: hash map? sort first? two pointers? sliding window? BFS/DFS? DP?
5. Code it, then test with your examples and edge cases.
6. State final time and space complexity.

## Quick recap

- Recursion = base case + progress towards it.
- BFS (queue) for shortest unweighted paths; DFS (stack) for exploring.
- Dijkstra for weighted shortest paths (no negatives).
- DP = overlapping subproblems; memoise (top-down) or tabulate (bottom-up).
