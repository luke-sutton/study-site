# Linked Lists

> **Remember:** A linked list is a chain of **nodes**, each holding a value and a pointer to the **next** node. Inserting or removing at a node you already have is O(1), but reaching item *i* means walking from the head: O(n).

## How they work

```text
[head] → [10 | •] → [20 | •] → [30 | null]
```

Each node points to the next (and the previous, in a **doubly** linked list). Great for frequent inserts/removals in the middle when you already have the node; bad for indexing.

```js
class ListNode {
  constructor(value, next = null) {
    this.value = value
    this.next = next
  }
}

// 1 → 2 → 3
const head = new ListNode(1, new ListNode(2, new ListNode(3)))

// Walk the list: O(n)
for (let node = head; node; node = node.next) console.log(node.value)

// Insert 99 after the first node: O(1)
head.next = new ListNode(99, head.next)     // 1 → 99 → 2 → 3
```

## Arrays vs linked lists

| | Array | Linked list |
|---|---|---|
| Access by index | O(1) | O(n) |
| Insert/remove at the front | O(n) | O(1) |
| Insert/remove at a known node | O(n) | O(1) |
| Memory | Compact, cache-friendly | Extra pointer per node, scattered |

In everyday code, arrays/lists win almost always. Linked lists matter for interviews and inside other structures (queues, LRU caches, hash table buckets).

## Classic techniques

- **Dummy head node**: avoids special cases when the first node might change.
- **Fast and slow pointers**: one moves two steps, the other one. Finds the middle, and detects cycles (they meet if there's a loop).
- **Reversing**: walk the list, pointing each node back at the previous one.

```js
function reverse(head) {
  let prev = null
  while (head) {
    const next = head.next
    head.next = prev
    prev = head
    head = next
  }
  return prev
}
```

Practise these in the Linked Lists section of [Coding Challenges](/challenges).

## Quick recap

- Nodes with `value` and `next`; doubly linked lists also have `prev`.
- O(1) insert/remove at a known node; O(n) to find or index.
- Dummy heads, fast/slow pointers and in-place reversal solve most problems.
