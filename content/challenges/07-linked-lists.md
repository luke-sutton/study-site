# Linked Lists

> **Remember:** Linked-list problems are about **re-pointing `next` references** without losing track of nodes. Draw boxes and arrows, keep a `prev` / `current` / `next` trio, and use a **dummy head** node to avoid special cases. **Fast & slow pointers** find cycles and middles.

## The node type

```js
class ListNode {
  constructor(val, next = null) {
    this.val = val
    this.next = next
  }
}
```

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next
```

```swift
final class ListNode {
    var val: Int
    var next: ListNode?
    init(_ val: Int, _ next: ListNode? = nil) {
        self.val = val
        self.next = next
    }
}
```

```csharp
public class ListNode
{
    public int Val;
    public ListNode? Next;
    public ListNode(int val, ListNode? next = null) { Val = val; Next = next; }
}
```

## Reverse Linked List

**Difficulty:** Easy · **Pattern:** Pointer reversal · **LeetCode 206**

#### 1. Understand

Reverse a singly linked list and return the new head.

```text
1 → 2 → 3 → null   becomes   3 → 2 → 1 → null
```

#### 2. Clarify

- Empty list or one node → return as is.

#### 3. Brute force

Copy values into an array, then rebuild the list backwards → O(n) time **and O(n) space**.

#### 4. Spot the pattern

Walk the list once, flipping each `next` arrow to point **backwards**. You need to remember the **previous** node, and save the **next** node before you overwrite the arrow.

#### 5. Pseudocode

```text
prev = null, current = head
while current is not null:
    next = current.next        # save it
    current.next = prev        # flip the arrow
    prev = current             # step forward
    current = next
return prev                    # the new head
```

#### 6. Code

```js
function reverseList(head) {
  let prev = null
  let current = head
  while (current) {
    const next = current.next
    current.next = prev
    prev = current
    current = next
  }
  return prev
}
```

```python
def reverse_list(head: ListNode | None) -> ListNode | None:
    prev, current = None, head
    while current:
        nxt = current.next
        current.next = prev
        prev = current
        current = nxt
    return prev
```

```swift
func reverseList(_ head: ListNode?) -> ListNode? {
    var prev: ListNode? = nil
    var current = head
    while let node = current {
        let next = node.next
        node.next = prev
        prev = node
        current = next
    }
    return prev
}
```

```csharp
public ListNode? ReverseList(ListNode? head)
{
    ListNode? prev = null, current = head;
    while (current != null)
    {
        var next = current.Next;
        current.Next = prev;
        prev = current;
        current = next;
    }
    return prev;
}
```

#### 7. Walk through

| Step | prev | current | List so far |
|---|---|---|---|
| start | null | 1 | 1→2→3 |
| 1 | 1 | 2 | 1→null, 2→3 |
| 2 | 2 | 3 | 2→1→null, 3 |
| 3 | 3 | null | 3→2→1→null ✅ |

#### 8. Complexity & pitfalls

- **Time O(n), space O(1).**
- Forgetting to **save `next`** before flipping loses the rest of the list.
- **Follow-up:** do it recursively (O(n) stack space).

---

## Merge Two Sorted Lists

**Difficulty:** Easy · **Pattern:** Dummy head + two pointers · **LeetCode 21**

#### 1. Understand

Merge two **sorted** linked lists into one sorted list.

```text
1 → 2 → 4   and   1 → 3 → 4   →   1 → 1 → 2 → 3 → 4 → 4
```

#### 2. Clarify

- Either list may be empty.

#### 3. Brute force

Collect all values, sort, rebuild → O(n log n).

#### 4. Spot the pattern

Both lists are sorted: repeatedly take the **smaller head**. A **dummy** starting node means you never special-case "the first node".

#### 5. Pseudocode

```text
dummy = new node, tail = dummy
while a and b are both not null:
    if a.val <= b.val: tail.next = a; a = a.next
    else: tail.next = b; b = b.next
    tail = tail.next
tail.next = whichever of a / b is not null
return dummy.next
```

#### 6. Code

```js
function mergeTwoLists(a, b) {
  const dummy = new ListNode(0)
  let tail = dummy
  while (a && b) {
    if (a.val <= b.val) { tail.next = a; a = a.next }
    else { tail.next = b; b = b.next }
    tail = tail.next
  }
  tail.next = a ?? b
  return dummy.next
}
```

```python
def merge_two_lists(a: ListNode | None, b: ListNode | None) -> ListNode | None:
    dummy = tail = ListNode()
    while a and b:
        if a.val <= b.val:
            tail.next, a = a, a.next
        else:
            tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b
    return dummy.next
```

```swift
func mergeTwoLists(_ list1: ListNode?, _ list2: ListNode?) -> ListNode? {
    let dummy = ListNode(0)
    var tail = dummy
    var a = list1, b = list2
    while let x = a, let y = b {
        if x.val <= y.val { tail.next = x; a = x.next }
        else { tail.next = y; b = y.next }
        tail = tail.next!
    }
    tail.next = a ?? b
    return dummy.next
}
```

```csharp
public ListNode? MergeTwoLists(ListNode? a, ListNode? b)
{
    var dummy = new ListNode(0);
    var tail = dummy;
    while (a != null && b != null)
    {
        if (a.Val <= b.Val) { tail.Next = a; a = a.Next; }
        else { tail.Next = b; b = b.Next; }
        tail = tail.Next;
    }
    tail.Next = a ?? b;
    return dummy.Next;
}
```

#### 7. Walk through

Compare 1/1 → take a's 1; 2/1 → take b's 1; 2/3 → take 2; 4/3 → take 3; 4/4 → take a's 4; a is empty → attach b's 4.

#### 8. Complexity & pitfalls

- **Time O(n + m), space O(1)** (we re-link existing nodes).
- Don't forget to attach the **leftover** list at the end.

---

## Linked List Cycle

**Difficulty:** Easy · **Pattern:** Fast & slow pointers (Floyd's algorithm) · **LeetCode 141**

#### 1. Understand

Does the list loop back on itself?

#### 2. Clarify

- Can I modify the nodes? *(Assume no.)*

#### 3. Brute force

Store visited nodes in a **set**; if you see one again, there's a cycle → O(n) time, **O(n) space**.

#### 4. Spot the pattern

Move `slow` one step and `fast` two steps. If there's a loop, `fast` eventually **laps** `slow` and they meet. If `fast` hits the end, there's no loop. (Like two runners on a circular track.)

#### 5. Pseudocode

```text
slow = head, fast = head
while fast and fast.next are not null:
    slow = slow.next
    fast = fast.next.next
    if slow is the same node as fast: return true
return false
```

#### 6. Code

```js
function hasCycle(head) {
  let slow = head
  let fast = head
  while (fast && fast.next) {
    slow = slow.next
    fast = fast.next.next
    if (slow === fast) return true
  }
  return false
}
```

```python
def has_cycle(head: ListNode | None) -> bool:
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            return True
    return False
```

```swift
func hasCycle(_ head: ListNode?) -> Bool {
    var slow = head, fast = head
    while let next = fast?.next {
        slow = slow?.next
        fast = next.next
        if slow === fast { return true }     // === compares object identity
    }
    return false
}
```

```csharp
public bool HasCycle(ListNode? head)
{
    ListNode? slow = head, fast = head;
    while (fast?.Next != null)
    {
        slow = slow!.Next;
        fast = fast.Next.Next;
        if (ReferenceEquals(slow, fast)) return true;
    }
    return false;
}
```

#### 7. Walk through

`1 → 2 → 3 → 4 → back to 2`: slow 1,2,3,4… fast 1,3,2,4… they meet at 4 → `true`.

#### 8. Complexity & pitfalls

- **Time O(n), space O(1).**
- Compare **nodes** (identity), not values — two nodes can share a value.
- **Follow-up:** the same idea finds the **middle** of a list (when fast reaches the end, slow is in the middle).

## Quick recap

- Save `next` before re-pointing; track `prev` / `current`.
- Dummy head nodes remove "first node" special cases.
- Fast & slow pointers: cycles, middles, O(1) space.
