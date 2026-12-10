# Trees

> **Remember:** Most tree problems are **recursion**: solve it for the left subtree, solve it for the right subtree, combine the answers, and handle the **empty (null) tree** as the base case. Use a **queue (BFS)** when the problem talks about **levels**.

## The node type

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
    def __init__(self, val=0, left=None, right=None):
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

## Maximum Depth of Binary Tree

**Difficulty:** Easy · **Pattern:** Recursive DFS · **LeetCode 104**

#### 1. Understand

Return the number of nodes on the **longest path** from the root down to a leaf.

```text
    3
   / \
  9  20        → 3
     / \
    15  7
```

#### 2. Clarify

- Empty tree → 0.

#### 3. Brute force

This *is* the simple solution — visit every node once.

#### 4. Spot the pattern

Depth of a tree = **1 + the deeper of its two subtrees**. That definition is recursive.

#### 5. Pseudocode

```text
function maxDepth(node):
    if node is null: return 0
    return 1 + max(maxDepth(node.left), maxDepth(node.right))
```

#### 6. Code

```js
function maxDepth(root) {
  if (!root) return 0
  return 1 + Math.max(maxDepth(root.left), maxDepth(root.right))
}
```

```python
def max_depth(root: TreeNode | None) -> int:
    if root is None:
        return 0
    return 1 + max(max_depth(root.left), max_depth(root.right))
```

```swift
func maxDepth(_ root: TreeNode?) -> Int {
    guard let root else { return 0 }
    return 1 + max(maxDepth(root.left), maxDepth(root.right))
}
```

```csharp
public int MaxDepth(TreeNode? root)
{
    if (root == null) return 0;
    return 1 + Math.Max(MaxDepth(root.Left), MaxDepth(root.Right));
}
```

#### 7. Walk through

`maxDepth(9) = 1`, `maxDepth(15) = maxDepth(7) = 1`, `maxDepth(20) = 2`, `maxDepth(3) = 1 + max(1, 2) = 3`.

#### 8. Complexity & pitfalls

- **Time O(n)**; **space O(h)** for the call stack (h = height; O(n) worst case for a skewed tree).

---

## Invert Binary Tree

**Difficulty:** Easy · **Pattern:** Recursive DFS · **LeetCode 226**

#### 1. Understand

Mirror the tree: swap every node's left and right children.

```text
     4                 4
   /   \             /   \
  2     7    →      7     2
 / \   / \         / \   / \
1   3 6   9       9   6 3   1
```

#### 4. Spot the pattern

Inverting a tree = swap the two children, then invert each child's subtree.

#### 5. Pseudocode

```text
function invert(node):
    if node is null: return null
    swap node.left and node.right
    invert(node.left)
    invert(node.right)
    return node
```

#### 6. Code

```js
function invertTree(root) {
  if (!root) return null
  ;[root.left, root.right] = [root.right, root.left]
  invertTree(root.left)
  invertTree(root.right)
  return root
}
```

```python
def invert_tree(root: TreeNode | None) -> TreeNode | None:
    if root is None:
        return None
    root.left, root.right = root.right, root.left
    invert_tree(root.left)
    invert_tree(root.right)
    return root
```

```swift
func invertTree(_ root: TreeNode?) -> TreeNode? {
    guard let root else { return nil }
    (root.left, root.right) = (root.right, root.left)
    _ = invertTree(root.left)
    _ = invertTree(root.right)
    return root
}
```

```csharp
public TreeNode? InvertTree(TreeNode? root)
{
    if (root == null) return null;
    (root.Left, root.Right) = (root.Right, root.Left);
    InvertTree(root.Left);
    InvertTree(root.Right);
    return root;
}
```

#### 8. Complexity & pitfalls

- **Time O(n), space O(h).**
- Swap **before** or **after** recursing — both work — but don't recurse into the same child twice by accident.

---

## Binary Tree Level Order Traversal

**Difficulty:** Medium · **Pattern:** BFS with a queue · **LeetCode 102**

#### 1. Understand

Return node values **level by level**, left to right.

```text
    3
   / \
  9  20        → [[3], [9, 20], [15, 7]]
     / \
    15  7
```

#### 2. Clarify

- Empty tree → `[]`.

#### 4. Spot the pattern

"Level by level" → **breadth-first search** with a **queue**. Process exactly `queue.length` nodes per round — that's one level.

#### 5. Pseudocode

```text
if root is null: return []
result = [], queue = [root]
while queue is not empty:
    level = []
    repeat size-of-queue times:
        node = dequeue
        add node.val to level
        enqueue node.left and node.right if they exist
    add level to result
return result
```

#### 6. Code

```js
function levelOrder(root) {
  if (!root) return []
  const result = []
  let queue = [root]
  while (queue.length) {
    const level = []
    const next = []
    for (const node of queue) {          // process this level
      level.push(node.val)
      if (node.left) next.push(node.left)
      if (node.right) next.push(node.right)
    }
    result.push(level)
    queue = next                          // avoids O(n) array.shift()
  }
  return result
}
```

```python
from collections import deque

def level_order(root: TreeNode | None) -> list[list[int]]:
    if root is None:
        return []
    result, queue = [], deque([root])
    while queue:
        level = []
        for _ in range(len(queue)):
            node = queue.popleft()
            level.append(node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        result.append(level)
    return result
```

```swift
func levelOrder(_ root: TreeNode?) -> [[Int]] {
    guard let root else { return [] }
    var result: [[Int]] = []
    var queue = [root]
    while !queue.isEmpty {
        result.append(queue.map(\.val))
        queue = queue.flatMap { node in [node.left, node.right].compactMap { $0 } }   // next level
    }
    return result
}
```

```csharp
public IList<IList<int>> LevelOrder(TreeNode? root)
{
    var result = new List<IList<int>>();
    if (root == null) return result;
    var queue = new Queue<TreeNode>();
    queue.Enqueue(root);
    while (queue.Count > 0)
    {
        int size = queue.Count;
        var level = new List<int>();
        for (int i = 0; i < size; i++)
        {
            var node = queue.Dequeue();
            level.Add(node.Val);
            if (node.Left != null) queue.Enqueue(node.Left);
            if (node.Right != null) queue.Enqueue(node.Right);
        }
        result.Add(level);
    }
    return result;
}
```

#### 7. Walk through

Queue `[3]` → level `[3]`, queue `[9, 20]` → level `[9, 20]`, queue `[15, 7]` → level `[15, 7]`, queue empty.

#### 8. Complexity & pitfalls

- **Time O(n), space O(n)** (the widest level).
- Capture the queue **size before** the inner loop — the queue grows while you process it.

## Quick recap

- Base case: `null` tree. Combine left and right answers.
- DFS (recursion) for depth, paths, mirroring; BFS (queue) for levels.
- Space is O(height) for recursion, O(width) for BFS.
