# Trees & Heaps

> **Remember:** A tree is nodes connected parent → child with no cycles. In a **binary search tree** every left child is smaller and every right child is bigger, so a balanced one searches in O(log n). A **heap** keeps the smallest (or largest) item on top for O(1) peeks and O(log n) inserts.

## Tree basics

```text
        8
       / \
      3   10
     / \    \
    1   6    14
```

- **Root** — the top node (8). A **leaf** is a node with **no children** (1, 6 and 14). Every other node has a parent and at least one child.
- **Binary tree** — each node has ≤ 2 children.
- **Binary search tree (BST)** — left < node < right. In-order traversal gives sorted output.
- **Balanced** trees (AVL, Red-Black) keep height O(log n). Database indexes use **B-trees** (many children per node).

## Traversals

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

## Searching a binary search tree

```js
function contains(node, target) {
  while (node) {
    if (target === node.value) return true
    node = target < node.value ? node.left : node.right   // discard half each step
  }
  return false
}
```

## Heaps

A **min-heap** keeps the smallest item at the top (each parent ≤ its children). Stored in an array: children of index `i` are at `2i + 1` and `2i + 2`. Used for **priority queues**, "top K" problems, Dijkstra.

### Building a heap with heapify

Inserting n items one at a time costs O(n log n). **Heapify** builds a heap from an existing array in **O(n)**: it works backwards from the last parent to the root, moving each item down until it's no bigger than its children. Most items sit near the bottom and only move a step or two, so the total work adds up to O(n), not O(n log n). Python's `heapq.heapify(list)` does exactly this.

## Tries

A **trie** (prefix tree) stores words letter by letter, so all words sharing a prefix share a path. Looking up a word or prefix takes O(length of the word), which makes tries ideal for autocomplete and spell checking.

## Quick recap

- Binary tree: up to two children; BST: left < node < right.
- Balanced trees keep height O(log n); unbalanced ones can degrade to O(n).
- Traversals: in-order (sorted for a BST), pre-order, post-order, level-order (BFS).
- Heaps give O(1) min/max and O(log n) insert/remove; used for priority queues and "top K". Heapify builds one in O(n).
- Tries for prefix search.
