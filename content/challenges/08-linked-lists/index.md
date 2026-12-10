# Linked Lists

> **Remember:** Linked-list problems are about **re-pointing `next` references** without losing track of any nodes. Draw boxes and arrows, keep `prev` / `current` / `next` variables, and use a **dummy head** node to avoid special cases. **Fast and slow pointers** find cycles and middles.

## Spot it when…

- the input is a `ListNode` (a "head" node)
- you're asked to **reverse**, **merge**, **split** or **reorder** a list
- you need to find a **cycle**, the **middle**, or the **k-th node from the end**

## How it works

A linked list is a chain of nodes. Each node holds a value and a reference to the **next** node; the last one points to `null`.

```text
head
 ↓
[1] → [2] → [3] → null
```

Every challenge in this section uses this node type:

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
    def __init__(self, val: int = 0, next: "ListNode | None" = None):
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

## Three techniques to know

1. **Save `next` before you change it.** Once you overwrite `node.next`, the rest of the list is gone unless you kept a reference.
2. **Dummy head.** Start the result with a fake node, build after it, and return `dummy.next`. Then the first real node isn't a special case.
3. **Fast and slow pointers.** Move one pointer two steps and another one step. When the fast one reaches the end, the slow one is in the middle; if there's a loop, they meet.
