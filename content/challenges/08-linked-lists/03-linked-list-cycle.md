---
difficulty: Easy
pattern: Fast and slow pointers
leetcode: 141
summary: Decide whether a linked list loops back on itself instead of ending, using O(1) memory.
---
# Linked List Cycle

## The task

Normally the last node of a linked list points to `null`. In a list with a **cycle**, some node's `next` points **back** to an earlier node, so following `next` goes round forever.

Write a function `hasCycle(head)` that returns `true` if the list has a cycle and `false` if it ends.

The list is made of these nodes (see [Linked Lists](/challenges/linked-lists) for all four languages):

```text
class ListNode { val, next }      next is the following node, or null at the end
```

- **Input:** `head`, the first node of a list, or `null`
- **Output:** `true` or `false`
- **Rules:** don't change the nodes. Aim for O(1) extra space.

## Examples

**Example 1**

```text
Input:  3 → 2 → 0 → -4
            ↑         │
            └─────────┘      (-4 points back to the 2)
Output: true
```

**Example 2**

```text
Input:  1 → 2
        ↑   │
        └───┘                (2 points back to the 1)
Output: true
```

**Example 3**

```text
Input:  1 → 2 → 3 → null
Output: false
```

The list reaches `null`, so it ends.

## Solving it step by step

### Step 1: Understand

*"If I keep following `next`, do I ever reach the end?"* I can't just walk and count, because in a cycle the walk never stops.

### Step 2: Clarify

- Can I mark or change the nodes? *(No.)*
- Can two different nodes have the same value? *(Yes, so I must compare the nodes themselves, not their values.)*

### Step 3: Brute force

Walk the list, storing every node in a **set**. If you meet a node that's already in the set, there's a cycle; if you reach `null`, there isn't. That's O(n) time but **O(n) space**.

### Step 4: Spot the pattern

Use two pointers: `slow` moves **one** step at a time and `fast` moves **two**. Think of two runners on a track:

- if the track has an end, the fast runner reaches it, so there's **no cycle**
- if the track is a loop, the fast runner gains one step on each turn and eventually **laps** the slow one, so they land on the same node

This is called **Floyd's cycle detection** (or "tortoise and hare").

### Step 5: Pseudocode

```text
1. slow = head, fast = head
2. while fast and fast.next are not null:
3.     slow = slow.next             (one step)
4.     fast = fast.next.next        (two steps)
5.     if slow and fast are the same node: return true
6. return false                     (fast reached the end)
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function hasCycle(head) {
  let slow = head                    // 1.
  let fast = head
  while (fast && fast.next) {        // 2.
    slow = slow.next                 // 3.
    fast = fast.next.next            // 4.
    if (slow === fast) return true   // 5. the same object, not just the same value
  }
  return false                       // 6.
}
```

```python
def has_cycle(head: ListNode | None) -> bool:
    slow = fast = head                   # 1.
    while fast and fast.next:            # 2.
        slow = slow.next                 # 3.
        fast = fast.next.next            # 4.
        if slow is fast:                 # 5. "is" checks it's the same object
            return True
    return False                         # 6.
```

```swift
func hasCycle(_ head: ListNode?) -> Bool {
    var slow = head, fast = head             // 1.
    while let next = fast?.next {            // 2.
        slow = slow?.next                    // 3.
        fast = next.next                     // 4.
        if slow === fast { return true }     // 5. === compares identity
    }
    return false                             // 6.
}
```

```csharp
public bool HasCycle(ListNode? head)
{
    ListNode? slow = head, fast = head;              // 1.
    while (fast?.Next != null)                       // 2.
    {
        slow = slow!.Next;                           // 3.
        fast = fast.Next.Next;                       // 4.
        if (ReferenceEquals(slow, fast)) return true;   // 5. the same object
    }
    return false;                                    // 6.
}
```

### Step 7: Walk through

Example 1: `3 → 2 → 0 → -4`, with -4 pointing back to 2.

| Loop | slow | fast |
|---|---|---|
| start | 3 | 3 |
| 1 | 2 | 0 |
| 2 | 0 | 2 (0 → -4 → back to 2) |
| 3 | -4 | -4 (2 → 0 → -4) |

`slow` and `fast` are the same node → `true` ✅.

### Step 8: Complexity & pitfalls

- **Time O(n)**: once both pointers are in the loop, fast catches up within one lap. **Space O(1)**.
- **Pitfall:** comparing **values** (`slow.val == fast.val`) instead of nodes. Different nodes can hold the same value.
- **Pitfall:** checking `fast.next.next` without first checking `fast.next` exists, which crashes at the end of a normal list.
- **Follow-up:** the same idea finds the **middle** of a list: when `fast` reaches the end, `slow` is halfway.

## Quick recap

- Slow moves 1, fast moves 2.
- Fast reaches the end → no cycle; they meet → cycle.
- Compare node identity, not values. O(1) space.
