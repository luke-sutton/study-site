# Stacks & Queues

> **Remember:** A **stack** is Last In, First Out (LIFO): push and pop at the top. A **queue** is First In, First Out (FIFO): add at the back, remove from the front. Both do their main operations in O(1).

## Using them

```js
const stack = []
stack.push(1); stack.push(2); stack.pop()   // 2 — Last In, First Out

const queue = []
queue.push(1); queue.push(2); queue.shift() // 1 — First In, First Out
```

- **Stack uses:** function call stack, undo, matching brackets, DFS.
- **Queue uses:** job processing, BFS, print queues.

> **Note:** `array.shift()` in JS is O(n). For big queues use a real queue/deque (or two pointers).

## A stack in action: matching brackets

```js
function isBalanced(s) {
  const pairs = { ')': '(', ']': '[', '}': '{' }
  const stack = []
  for (const ch of s) {
    if ('([{'.includes(ch)) stack.push(ch)
    else if (ch in pairs && stack.pop() !== pairs[ch]) return false
  }
  return stack.length === 0
}

isBalanced('{[()]}')  // true
isBalanced('([)]')    // false
```

## Variations

| Structure | What it adds |
|---|---|
| **Deque** (double-ended queue) | Add/remove at both ends in O(1) |
| **Priority queue** | Always removes the smallest (or largest) item first; built on a heap (see [Trees & Heaps](/notes/algorithms/trees-and-heaps)) |
| **Monotonic stack** | A stack kept in sorted order, for "next greater element" problems |

## Quick recap

- Stack = LIFO (`push`/`pop`): undo, call stack, brackets, DFS.
- Queue = FIFO (enqueue/dequeue): jobs, BFS.
- `shift()` on a JS array is O(n); use a deque or a head index for big queues.
- Priority queues remove the min or max first.
