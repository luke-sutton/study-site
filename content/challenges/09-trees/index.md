# Trees

> **Remember:** Most tree problems are **recursion**: solve the problem for the left subtree, solve it for the right subtree, combine the two answers, and treat the **empty (null) tree** as the base case. Use a **queue (breadth-first search)** when the problem talks about **levels**.

## Spot it when…

- the input is a `TreeNode` (a "root" node)
- the problem asks about **depth**, **height**, **paths**, **mirroring** or **levels**
- the data is hierarchical: folders, menus, an organisation chart

## How it works

A **binary tree** is made of nodes. Each node has a value and up to two children, `left` and `right`. The top node is the **root**; nodes with no children are **leaves**.

```text
        3          ← root
       / \
      9   20
         /  \
        15   7     ← leaves (9 is a leaf too)
```

Every challenge in this section uses this node type:

```js
class TreeNode {
  constructor(val, left = null, right = null) {
    this.val = val
    this.left = left
    this.right = right
  }
}
```

```python
class TreeNode:
    def __init__(self, val: int = 0, left: "TreeNode | None" = None, right: "TreeNode | None" = None):
        self.val = val
        self.left = left
        self.right = right
```

```swift
final class TreeNode {
    var val: Int
    var left: TreeNode?
    var right: TreeNode?
    init(_ val: Int, _ left: TreeNode? = nil, _ right: TreeNode? = nil) {
        self.val = val
        self.left = left
        self.right = right
    }
}
```

```csharp
public class TreeNode
{
    public int Val;
    public TreeNode? Left, Right;
    public TreeNode(int val, TreeNode? left = null, TreeNode? right = null)
    {
        Val = val; Left = left; Right = right;
    }
}
```

## Two ways to visit every node

| | Depth-first (DFS) | Breadth-first (BFS) |
|---|---|---|
| Order | go all the way down one branch, then back up | level by level, top to bottom |
| Tool | recursion (or a stack) | a queue |
| Good for | depth, paths, mirroring, comparing trees | levels, "closest", shortest path |
| Extra space | O(h), the tree's height | O(w), the widest level |

## Writing trees as lists

LeetCode writes trees as a list, level by level, with `null` for a missing child. The tree above is `[3, 9, 20, null, null, 15, 7]`: 9 has no children, so it gets two `null`s.
