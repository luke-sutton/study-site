---
difficulty: Easy
pattern: Recursive DFS
leetcode: 104
summary: Count how many nodes are on the longest path from the top of a binary tree down to a leaf.
---
# Maximum Depth of Binary Tree

## The task

Write a function `maxDepth(root)` that returns the **maximum depth** of a binary tree: the number of nodes on the **longest path from the root down to a leaf** (a node with no children).

The tree is made of these nodes (see [Trees](/challenges/trees) for all four languages):

```text
class TreeNode { val, left, right }      left and right are child nodes, or null
```

- **Input:** `root`, the top node of a binary tree, or `null` for an empty tree
- **Output:** the depth, as a whole number

## Examples

**Example 1**

```text
Input:      3
           / \
          9   20
             /  \
            15   7
Output: 3
```

The longest path is 3 → 20 → 15 (or 3 → 20 → 7): three nodes.

**Example 2**

```text
Input:   1
          \
           2
Output: 2
```

**Example 3**

```text
Input:  null       (an empty tree)
Output: 0
```

## Solving it step by step

### Step 1: Understand

*"How many levels does the tree have, counting the root as level 1?"*

### Step 2: Clarify

- Empty tree? *(Depth 0.)*
- Do I count nodes or edges? *(Nodes: a single node has depth 1.)*

### Step 3: Brute force

There's no slow version to improve on here: every node has to be visited once. The question is how to write it cleanly.

### Step 4: Spot the pattern

Define the answer in terms of smaller trees: the depth of a tree is **1** (for the root) **plus the deeper of its two subtrees**. That definition is **recursive**, and the base case is the empty tree, with depth 0.

```text
depth(3) = 1 + max(depth(9), depth(20))
         = 1 + max(1, 2)
         = 3
```

### Step 5: Pseudocode

```text
1. function maxDepth(node):
2.     if node is null: return 0                         (base case)
3.     left = maxDepth(node.left)
4.     right = maxDepth(node.right)
5.     return 1 + the larger of left and right
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function maxDepth(root) {                     // 1.
  if (!root) return 0                         // 2.
  const left = maxDepth(root.left)            // 3.
  const right = maxDepth(root.right)          // 4.
  return 1 + Math.max(left, right)            // 5.
}
```

```python
def max_depth(root: TreeNode | None) -> int:      # 1.
    if root is None:                              # 2.
        return 0
    left = max_depth(root.left)                   # 3.
    right = max_depth(root.right)                 # 4.
    return 1 + max(left, right)                   # 5.
```

```swift
func maxDepth(_ root: TreeNode?) -> Int {         // 1.
    guard let root else { return 0 }              // 2.
    let left = maxDepth(root.left)                // 3.
    let right = maxDepth(root.right)              // 4.
    return 1 + max(left, right)                   // 5.
}
```

```csharp
public int MaxDepth(TreeNode? root)               // 1.
{
    if (root == null) return 0;                   // 2.
    int left = MaxDepth(root.Left);               // 3.
    int right = MaxDepth(root.Right);             // 4.
    return 1 + Math.Max(left, right);             // 5.
}
```

### Step 7: Walk through

Example 1, working up from the leaves:

| Node | left depth | right depth | Returns |
|---|---|---|---|
| 9 | 0 (null) | 0 (null) | 1 |
| 15 | 0 | 0 | 1 |
| 7 | 0 | 0 | 1 |
| 20 | 1 (15) | 1 (7) | 2 |
| 3 | 1 (9) | 2 (20) | **3** ✅ |

### Step 8: Complexity & pitfalls

- **Time O(n)**: each node is visited once. **Space O(h)** for the call stack, where h is the height: O(log n) for a balanced tree, O(n) for one long chain.
- **Pitfall:** forgetting the `null` base case, which crashes on the first leaf's missing child.
- **Alternative:** BFS, counting the levels as in [Level Order Traversal](/challenges/trees/binary-tree-level-order-traversal).

## Quick recap

- Depth = 1 + the deeper subtree.
- Base case: an empty tree has depth 0.
- O(n) time, O(h) space.
