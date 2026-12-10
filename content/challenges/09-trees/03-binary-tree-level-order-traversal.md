---
difficulty: Medium
pattern: BFS with a queue
leetcode: 102
summary: List a binary tree's values level by level, from top to bottom and left to right within each level.
---
# Binary Tree Level Order Traversal

## The task

Write a function `levelOrder(root)` that returns the tree's values **level by level**: first the root, then its children, then their children, and so on. Within each level, list the values **left to right**. Each level is its own list.

The tree is made of these nodes (see [Trees](/challenges/trees) for all four languages):

```text
class TreeNode { val, left, right }      left and right are child nodes, or null
```

- **Input:** `root`, the top node of a binary tree, or `null`
- **Output:** a list of levels, where each level is a list of values

## Examples

**Example 1**

```text
Input:      3
           / \
          9   20
             /  \
            15   7
Output: [[3], [9, 20], [15, 7]]
```

Level 1 is just `3`, level 2 is `9, 20` and level 3 is `15, 7`.

**Example 2**

```text
Input:  1
Output: [[1]]
```

**Example 3**

```text
Input:  null
Output: []
```

## Solving it step by step

### Step 1: Understand

*"Read the tree like a page of text: top row first, left to right, and keep each row separate."*

### Step 2: Clarify

- Empty tree? *(Return an empty list.)*
- Should each level be its own list, or one flat list? *(Its own list.)*

### Step 3: Brute force

Do a recursive DFS that also passes down the current depth, and add each value to `result[depth]`. That works (O(n)), but the natural tool for "level by level" is BFS.

### Step 4: Spot the pattern

"Level by level" → **breadth-first search** with a **queue** (first in, first out). Children join the **back** of the queue, so a whole level is processed before the next one starts.

The key trick: at the start of each round, the queue holds **exactly one level**. Note its size, take that many nodes off, and you've got that level.

### Step 5: Pseudocode

```text
1. if root is null: return []
2. result = [], queue = [root]
3. while the queue isn't empty:
4.     size = the number of nodes in the queue       (this whole level)
5.     level = []
6.     repeat size times:
7.         node = take from the front of the queue
8.         add node.val to level
9.         add node.left and node.right to the back of the queue, if they exist
10.    add level to result
11. return result
```

### Step 6: Code

The numbered comments match the pseudocode lines. JavaScript and Swift don't have a fast built-in queue, so they build the **next level in a new list** instead of taking items off the front. It's the same idea.

```js
function levelOrder(root) {
  if (!root) return []                         // 1.
  const result = []                            // 2.
  let queue = [root]
  while (queue.length > 0) {                   // 3.
    const level = []                           // 5.
    const next = []
    for (const node of queue) {                // 4. and 6. every node in this level
      level.push(node.val)                     // 8.
      if (node.left) next.push(node.left)      // 9.
      if (node.right) next.push(node.right)
    }
    result.push(level)                         // 10.
    queue = next                               // next round processes the next level
  }
  return result                                // 11.
}
```

```python
from collections import deque

def level_order(root: TreeNode | None) -> list[list[int]]:
    if root is None:                             # 1.
        return []
    result, queue = [], deque([root])            # 2. deque: fast removal from the front
    while queue:                                 # 3.
        size = len(queue)                        # 4.
        level = []                               # 5.
        for _ in range(size):                    # 6.
            node = queue.popleft()               # 7.
            level.append(node.val)               # 8.
            if node.left:                        # 9.
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        result.append(level)                     # 10.
    return result                                # 11.
```

```swift
func levelOrder(_ root: TreeNode?) -> [[Int]] {
    guard let root else { return [] }            // 1.
    var result: [[Int]] = []                     // 2.
    var queue = [root]
    while !queue.isEmpty {                       // 3.
        var level: [Int] = []                    // 5.
        var next: [TreeNode] = []
        for node in queue {                      // 4. and 6. every node in this level
            level.append(node.val)               // 8.
            if let left = node.left { next.append(left) }     // 9.
            if let right = node.right { next.append(right) }
        }
        result.append(level)                     // 10.
        queue = next
    }
    return result                                // 11.
}
```

```csharp
public IList<IList<int>> LevelOrder(TreeNode? root)
{
    var result = new List<IList<int>>();
    if (root == null) return result;             // 1.
    var queue = new Queue<TreeNode>();           // 2.
    queue.Enqueue(root);
    while (queue.Count > 0)                      // 3.
    {
        int size = queue.Count;                  // 4.
        var level = new List<int>();             // 5.
        for (int i = 0; i < size; i++)           // 6.
        {
            var node = queue.Dequeue();          // 7.
            level.Add(node.Val);                 // 8.
            if (node.Left != null) queue.Enqueue(node.Left);      // 9.
            if (node.Right != null) queue.Enqueue(node.Right);
        }
        result.Add(level);                       // 10.
    }
    return result;                               // 11.
}
```

### Step 7: Walk through

Example 1:

| Round | Queue at start | size | level | Children added | result |
|---|---|---|---|---|---|
| 1 | 3 | 1 | [3] | 9, 20 | [[3]] |
| 2 | 9, 20 | 2 | [9, 20] | 15, 7 | [[3], [9, 20]] |
| 3 | 15, 7 | 2 | [15, 7] | (none) | [[3], [9, 20], [15, 7]] ✅ |

### Step 8: Complexity & pitfalls

- **Time O(n)**: each node joins and leaves the queue once. **Space O(n)**: the widest level can hold about half the nodes.
- **Pitfall:** reading the queue's size **inside** the loop. The queue grows as you add children, so the level boundaries get mixed up. Save the size first.
- **Pitfall:** in JavaScript, `array.shift()` is O(n), which makes the whole thing O(n²) on big trees. Building a `next` list (as above) avoids it.

## Quick recap

- Levels → BFS with a queue.
- Each round, the queue holds exactly one level: save its size first.
- O(n) time, O(width) space.
