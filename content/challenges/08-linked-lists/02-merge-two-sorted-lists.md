---
difficulty: Easy
pattern: Dummy head + two pointers
leetcode: 21
summary: Join two sorted linked lists into one sorted list by re-linking their nodes.
---
# Merge Two Sorted Lists

## The task

You're given the heads of two linked lists, `a` and `b`. Each list is **sorted from smallest to largest**. Write a function `mergeTwoLists(a, b)` that joins them into **one sorted list** by re-linking the existing nodes, and returns its head.

The lists are made of these nodes (see [Linked Lists](/challenges/linked-lists) for all four languages):

```text
class ListNode { val, next }      next is the following node, or null at the end
```

- **Input:** `a` and `b`, the heads of two sorted lists (either may be `null`)
- **Output:** the head of the merged, sorted list

## Examples

**Example 1**

```text
Input:  a = 1 → 2 → 4,  b = 1 → 3 → 4
Output: 1 → 1 → 2 → 3 → 4 → 4
```

**Example 2**

```text
Input:  a = null,  b = 0
Output: 0
```

If one list is empty, the answer is the other list.

**Example 3**

```text
Input:  a = null,  b = null
Output: null
```

## Solving it step by step

### Step 1: Understand

*"Zip two sorted lists together, always taking whichever front node is smaller."*

### Step 2: Clarify

- Can either list be empty? *(Yes.)*
- Should I create new nodes or reuse these? *(Reuse them.)*

### Step 3: Brute force

Put every value in an array, sort it, and build a new list → **O((n + m) log(n + m))**, plus extra space.

### Step 4: Spot the pattern

Both lists are already sorted, so the smallest remaining value is always at the **front of one of them**. Compare the two fronts, attach the smaller one to the result, and move along that list. When one list runs out, attach the rest of the other.

A **dummy** starting node means you don't need a special case for "which node is the very first one?": just build after the dummy and return `dummy.next`.

### Step 5: Pseudocode

```text
1. dummy = a new node, tail = dummy           (tail is the end of the merged list)
2. while a and b both still have nodes:
3.     if a.val <= b.val: attach a to tail, move a along
4.     else: attach b to tail, move b along
5.     tail = tail.next
6. attach whichever of a or b still has nodes
7. return dummy.next
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function mergeTwoLists(a, b) {
  const dummy = new ListNode(0)                       // 1.
  let tail = dummy
  while (a && b) {                                    // 2.
    if (a.val <= b.val) { tail.next = a; a = a.next } // 3.
    else { tail.next = b; b = b.next }                // 4.
    tail = tail.next                                  // 5.
  }
  tail.next = a ?? b                                  // 6.
  return dummy.next                                   // 7.
}
```

```python
def merge_two_lists(a: ListNode | None, b: ListNode | None) -> ListNode | None:
    dummy = tail = ListNode()               # 1.
    while a and b:                          # 2.
        if a.val <= b.val:                  # 3.
            tail.next, a = a, a.next
        else:                               # 4.
            tail.next, b = b, b.next
        tail = tail.next                    # 5.
    tail.next = a or b                      # 6.
    return dummy.next                       # 7.
```

```swift
func mergeTwoLists(_ list1: ListNode?, _ list2: ListNode?) -> ListNode? {
    let dummy = ListNode(0)                               // 1.
    var tail = dummy
    var a = list1, b = list2
    while let x = a, let y = b {                          // 2.
        if x.val <= y.val { tail.next = x; a = x.next }   // 3.
        else { tail.next = y; b = y.next }                // 4.
        tail = tail.next!                                 // 5.
    }
    tail.next = a ?? b                                    // 6.
    return dummy.next                                     // 7.
}
```

```csharp
public ListNode? MergeTwoLists(ListNode? a, ListNode? b)
{
    var dummy = new ListNode(0);                          // 1.
    var tail = dummy;
    while (a != null && b != null)                        // 2.
    {
        if (a.Val <= b.Val) { tail.Next = a; a = a.Next; }    // 3.
        else { tail.Next = b; b = b.Next; }               // 4.
        tail = tail.Next;                                 // 5.
    }
    tail.Next = a ?? b;                                   // 6.
    return dummy.Next;                                    // 7.
}
```

### Step 7: Walk through

`a = 1 → 2 → 4`, `b = 1 → 3 → 4`

| Front of a | Front of b | Take | Merged so far |
|---|---|---|---|
| 1 | 1 | a's 1 (`<=` prefers a) | 1 |
| 2 | 1 | b's 1 | 1 → 1 |
| 2 | 3 | 2 | 1 → 1 → 2 |
| 4 | 3 | 3 | 1 → 1 → 2 → 3 |
| 4 | 4 | a's 4 | 1 → 1 → 2 → 3 → 4 |
| (empty) | 4 | attach the rest of b | 1 → 1 → 2 → 3 → 4 → 4 ✅ |

### Step 8: Complexity & pitfalls

- **Time O(n + m)** for lists of length n and m. **Space O(1)**: the existing nodes are re-linked.
- **Pitfall:** forgetting step 6, which drops the leftover nodes.
- **Pitfall:** returning `dummy` instead of `dummy.next`, which adds a stray 0 at the front.

## Quick recap

- Compare the two fronts; attach the smaller one.
- A dummy head removes the "first node" special case.
- Attach the leftovers at the end.
