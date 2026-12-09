# Data Structures

> **Remember:** Choose the structure by **which operations you need to be fast**.

## Cheat sheet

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

## Arrays

Fixed-size block of memory. Dynamic arrays (`List<T>`, JS arrays) double their capacity when full.

## Linked lists

```text
[head] → [10 | •] → [20 | •] → [30 | null]
```

Each node points to the next (and the previous, in a **doubly** linked list). Great for frequent inserts/removals in the middle when you already have the node; bad for indexing.

## Stacks and queues

```js
const stack = []
stack.push(1); stack.push(2); stack.pop()   // 2 — Last In, First Out

const queue = []
queue.push(1); queue.push(2); queue.shift() // 1 — First In, First Out
```

- **Stack uses:** function call stack, undo, matching brackets, DFS.
- **Queue uses:** job processing, BFS, print queues.

> **Note:** `array.shift()` in JS is O(n). For big queues use a real queue/deque (or two pointers).

## Hash tables

Keys are passed through a **hash function** to choose a bucket. **Collisions** (two keys, same bucket) are handled by chaining (lists in buckets) or open addressing (probe the next slot).

```js
const counts = new Map()
for (const word of words) counts.set(word, (counts.get(word) ?? 0) + 1)
```

## Trees

```text
        8
       / \
      3   10
     / \    \
    1   6    14
```

- **Binary tree** — each node has ≤ 2 children.
- **Binary search tree (BST)** — left < node < right. In-order traversal gives sorted output.
- **Balanced** trees (AVL, Red-Black) keep height O(log n). Database indexes use **B-trees** (many children per node).

### Traversals

| Traversal | Order | Result for tree above |
|---|---|---|
| In-order | Left, Node, Right | 1, 3, 6, 8, 10, 14 (sorted) |
| Pre-order | Node, Left, Right | 8, 3, 1, 6, 10, 14 (copying trees) |
| Post-order | Left, Right, Node | 1, 6, 3, 14, 10, 8 (deleting trees) |
| Level-order (BFS) | Level by level | 8, 3, 10, 1, 6, 14 |

```js
function inOrder(node, out = []) {
  if (!node) return out
  inOrder(node.left, out)
  out.push(node.value)
  inOrder(node.right, out)
  return out
}
```

## Heaps

A **min-heap** keeps the smallest item at the top (each parent ≤ its children). Stored in an array: children of index `i` are at `2i + 1` and `2i + 2`. Used for **priority queues**, "top K" problems, Dijkstra.

## Graphs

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

## Quick recap

- Arrays: fast access. Linked lists: fast insert at a node.
- Hash maps: O(1) average lookups.
- Stack = LIFO, Queue = FIFO.
- BST: O(log n) if balanced; in-order = sorted.
- Heap: fast min/max. Graph: adjacency list.
