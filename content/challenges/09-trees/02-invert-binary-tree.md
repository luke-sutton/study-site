---
difficulty: Easy
pattern: Recursive DFS
leetcode: 226
summary: Turn a binary tree into its mirror image by swapping every node's left and right children.
---
# Invert Binary Tree

## The task

Write a function `invertTree(root)` that turns a binary tree into its **mirror image**: at **every** node, the left and right children swap places. Return the root.

The tree is made of these nodes (see [Trees](/challenges/trees) for all four languages):

```text
class TreeNode { val, left, right }      left and right are child nodes, or null
```

- **Input:** `root`, the top node of a binary tree, or `null`
- **Output:** the same root, with the whole tree mirrored

## Examples

**Example 1**

```text
Input:       4                Output:       4
           /   \                          /   \
          2     7                        7     2
         / \   / \                      / \   / \
        1   3 6   9                    9   6 3   1
```

It's as if you held the tree up to a mirror.

**Example 2**

```text
Input:    2         Output:    2
         / \                  / \
        1   3                3   1
```

**Example 3**

```text
Input:  null
Output: null
```

## Solving it step by step

### Step 1: Understand

*"Swap the two children of every node, not just the root's."*

### Step 2: Clarify

- Change the tree in place, or build a new one? *(In place, and return the root.)*
- Empty tree? *(Return `null`.)*

### Step 3: Brute force

As with most tree problems, every node must be visited once anyway, so the simple recursive solution is already the best.

### Step 4: Spot the pattern

Inverting a tree means: **swap the root's two children**, then **invert each child's subtree** the same way. That's recursion again, with the empty tree as the base case (there's nothing to swap).

### Step 5: Pseudocode

```text
1. function invertTree(node):
2.     if node is null: return null                (base case)
3.     swap node.left and node.right
4.     invertTree(node.left)
5.     invertTree(node.right)
6.     return node
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function invertTree(root) {                              // 1.
  if (!root) return null                                 // 2.
  ;[root.left, root.right] = [root.right, root.left]     // 3. swap in one line
  invertTree(root.left)                                  // 4.
  invertTree(root.right)                                 // 5.
  return root                                            // 6.
}
```

```python
def invert_tree(root: TreeNode | None) -> TreeNode | None:   # 1.
    if root is None:                                          # 2.
        return None
    root.left, root.right = root.right, root.left             # 3.
    invert_tree(root.left)                                    # 4.
    invert_tree(root.right)                                   # 5.
    return root                                               # 6.
```

```swift
func invertTree(_ root: TreeNode?) -> TreeNode? {        // 1.
    guard let root else { return nil }                   // 2.
    (root.left, root.right) = (root.right, root.left)    // 3.
    _ = invertTree(root.left)                            // 4. "_ =" ignores the returned value
    _ = invertTree(root.right)                           // 5.
    return root                                          // 6.
}
```

```csharp
public TreeNode? InvertTree(TreeNode? root)              // 1.
{
    if (root == null) return null;                       // 2.
    (root.Left, root.Right) = (root.Right, root.Left);   // 3.
    InvertTree(root.Left);                               // 4.
    InvertTree(root.Right);                              // 5.
    return root;                                         // 6.
}
```

### Step 7: Walk through

Example 2 (`2` with children `1` and `3`):

| Call | Action | Tree after |
|---|---|---|
| invertTree(2) | swap 1 and 3 | 2 → left 3, right 1 |
| invertTree(3) | no children: swapping two nulls changes nothing | same |
| invertTree(1) | no children | same |

Return node 2, now with 3 on the left and 1 on the right ✅.

### Step 8: Complexity & pitfalls

- **Time O(n)**, **space O(h)** for the call stack.
- **Pitfall:** only swapping the root's children. Every level has to be swapped.
- **Pitfall:** writing `root.left = root.right` then `root.right = root.left` on separate lines without a temporary variable, which loses one child. Swap both at once (as above) or use a `temp`.
- It works the same if you swap **after** the two recursive calls.

## Quick recap

- Swap the children, then invert both subtrees.
- Base case: `null` → return `null`.
- Swap with a tuple / destructuring, or a temporary variable.
