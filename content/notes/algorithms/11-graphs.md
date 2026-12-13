# Graphs

> **Remember:** A graph is **vertices** (nodes) joined by **edges**, which may be directed and/or weighted. Store it as an **adjacency list**. **BFS** (queue) finds shortest paths in unweighted graphs; **DFS** (stack or recursion) explores deeply. Always track visited nodes.

## Representing a graph

**Vertices** (nodes) connected by **edges**. Edges can be **directed** or **undirected**, **weighted** or not.

```js
// Adjacency list — the usual representation
const graph = {
  A: ['B', 'C'],
  B: ['D'],
  C: ['D'],
  D: [],
}
```

| Representation | Space | Check if edge exists |
|---|---|---|
| Adjacency list | O(V + E) | O(degree) |
| Adjacency matrix | O(V²) | O(1) |

Trees are graphs with no cycles where every node has one parent.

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

### Keeping BFS fast on big graphs

`queue.shift()` is **O(n)** in JavaScript: it moves every remaining item down one place. On a huge graph that makes BFS slow down towards O(V²) instead of O(V + E). Keep an index of the next item to take instead (or use a real queue class, like `collections.deque` in Python or `Queue<T>` in C#):

```js
const queue = [start]
let head = 0                     // index of the next item to take
while (head < queue.length) {
  const node = queue[head++]     // O(1), unlike queue.shift()
  // …visit node and push its unvisited neighbours, as above
}
```

## Other graph algorithms

| Algorithm | Solves | Complexity |
|---|---|---|
| **Dijkstra** | Shortest path with **non-negative** weights | O((V + E) log V) with a heap |
| **Bellman-Ford** | Shortest path with negative weights; detects negative cycles | O(V × E) |
| **A\*** | Shortest path using a heuristic (maps, games) | Depends on heuristic |
| **Topological sort** | Order tasks with dependencies (DAGs only) — build systems, course prerequisites | O(V + E) |
| **Kruskal / Prim** | Minimum spanning tree (cheapest way to connect all nodes) | O(E log E) |
| **Union-Find** | Are two nodes connected? Merge groups | ~O(1) amortised |

## Spotting a graph problem

Many problems are graphs in disguise: friends of friends, course prerequisites, routes between cities, islands in a grid (each cell is a node, neighbours are edges), word ladders.

## Quick recap

- Vertices + edges; directed or undirected; weighted or not.
- Adjacency list (O(V + E) space) is the default representation.
- BFS: queue, level by level, shortest unweighted path. DFS: stack/recursion, explores deep.
- Dijkstra for weighted shortest paths; topological sort for dependencies; union-find for connectivity.
