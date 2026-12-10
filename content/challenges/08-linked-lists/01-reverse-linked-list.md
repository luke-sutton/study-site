---
difficulty: Easy
pattern: Pointer reversal
leetcode: 206
summary: Reverse a linked list so that the last node becomes the first, and return the new head.
---
# Reverse Linked List

## The task

Write a function `reverseList(head)` that **reverses** a singly linked list and returns the **new head** (the node that used to be last). Change the `next` references; don't create new nodes.

The list is made of these nodes (see [Linked Lists](/challenges/linked-lists) for all four languages):

```text
class ListNode { val, next }      next is the following node, or null at the end
```

- **Input:** `head`, the first node of a list, or `null` for an empty list
- **Output:** the first node of the reversed list

## Examples

**Example 1**

```text
Input:  1 → 2 → 3 → 4 → 5 → null
Output: 5 → 4 → 3 → 2 → 1 → null
```

**Example 2**

```text
Input:  1 → 2 → null
Output: 2 → 1 → null
```

**Example 3**

```text
Input:  null       (an empty list)
Output: null
```

## Solving it step by step

### Step 1: Understand

*"Make every arrow point the other way, then return the node at the far end, because it's now the start."*

### Step 2: Clarify

- Empty list, or a single node? *(Return it as it is.)*
- Should I change the existing nodes or build new ones? *(Change the existing ones, using O(1) extra space.)*

### Step 3: Brute force

Copy every value into an array, then build a new list from the array backwards → O(n) time but **O(n) extra space**.

### Step 4: Spot the pattern

Walk along the list once, turning each node's `next` arrow round to point at the **previous** node. You need three references:

- `prev`: the node behind you (starts as `null`, which becomes the new end)
- `current`: the node you're flipping
- `next`: saved **before** you flip, so you can carry on along the list

### Step 5: Pseudocode

```text
1. prev = null, current = head
2. while current is not null:
3.     next = current.next          (save the rest of the list)
4.     current.next = prev          (flip the arrow)
5.     prev = current               (step forward…)
6.     current = next               (…both pointers)
7. return prev                      (the old last node, now the head)
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function reverseList(head) {
  let prev = null                  // 1.
  let current = head
  while (current) {                // 2.
    const next = current.next      // 3.
    current.next = prev            // 4.
    prev = current                 // 5.
    current = next                 // 6.
  }
  return prev                      // 7.
}
```

```python
def reverse_list(head: ListNode | None) -> ListNode | None:
    prev, current = None, head       # 1.
    while current:                   # 2.
        nxt = current.next           # 3. "next" is a built-in name in Python
        current.next = prev          # 4.
        prev = current               # 5.
        current = nxt                # 6.
    return prev                      # 7.
```

```swift
func reverseList(_ head: ListNode?) -> ListNode? {
    var prev: ListNode? = nil            // 1.
    var current = head
    while let node = current {           // 2.
        let next = node.next             // 3.
        node.next = prev                 // 4.
        prev = node                      // 5.
        current = next                   // 6.
    }
    return prev                          // 7.
}
```

```csharp
public ListNode? ReverseList(ListNode? head)
{
    ListNode? prev = null, current = head;   // 1.
    while (current != null)                  // 2.
    {
        var next = current.Next;             // 3.
        current.Next = prev;                 // 4.
        prev = current;                      // 5.
        current = next;                      // 6.
    }
    return prev;                             // 7.
}
```

### Step 7: Walk through

`1 → 2 → 3 → null`

| After loop | prev | current | Reversed part | Still to do |
|---|---|---|---|---|
| start | null | 1 | (none) | 1 → 2 → 3 |
| 1 | 1 | 2 | 1 → null | 2 → 3 |
| 2 | 2 | 3 | 2 → 1 → null | 3 |
| 3 | 3 | null | 3 → 2 → 1 → null | (none) |

`current` is null, so return `prev` (node 3) ✅.

### Step 8: Complexity & pitfalls

- **Time O(n)**: each node is visited once. **Space O(1)**.
- **Pitfall:** flipping `current.next` **before** saving it loses the rest of the list.
- **Pitfall:** returning `head` instead of `prev`. The old head is now the **last** node.
- **Follow-up:** do it recursively. It's shorter, but uses O(n) space for the call stack.

## Quick recap

- Keep `prev`, `current` and a saved `next`.
- Save, flip, step: in that order.
- Return `prev`, the new head.
