---
difficulty: Medium
pattern: Stack with extra state
leetcode: 155
summary: Build a stack that can also report its smallest value instantly, with every operation in O(1).
---
# Min Stack

## The task

Design a `MinStack` class with four methods. **Every method must run in O(1) time.**

| Method | What it does |
|---|---|
| `push(x)` | puts `x` on top of the stack |
| `pop()` | removes the top item |
| `top()` | returns the top item without removing it |
| `getMin()` | returns the **smallest** item currently in the stack |

- **Input:** a sequence of method calls
- **Output:** the values returned by `top()` and `getMin()` (shown after `→` below)
- **Rules:** `pop`, `top` and `getMin` are only called when the stack isn't empty

## Examples

**Example 1**

```text
push(5)
push(3)
push(7)
getMin()  → 3
pop()
getMin()  → 3
pop()
getMin()  → 5
top()     → 5
```

After pushing 5, 3, 7 the smallest is 3. Popping 7 leaves 5, 3: still 3. Popping 3 leaves just 5.

**Example 2**

```text
push(-2)
push(0)
push(-3)
getMin()  → -3
pop()
top()     → 0
getMin()  → -2
```

**Example 3**

```text
push(2)
push(2)
pop()
getMin()  → 2
```

Duplicates matter: after removing one 2, the other is still there.

## Solving it step by step

### Step 1: Understand

*"A normal stack, plus a `getMin()` that answers straight away, even after items are removed."*

### Step 2: Clarify

- Will `pop`, `top` or `getMin` ever be called on an empty stack? *(No.)*
- Can values repeat or be negative? *(Yes, both.)*

### Step 3: Brute force

Use a normal stack and **scan every item** in `getMin()` → O(n) per call. Keeping a single `min` variable doesn't work either: when you pop the smallest item, you don't know what the next smallest is.

### Step 4: Spot the pattern

Store **two things in each slot**: the value, and the **smallest value at that point** in the stack. The minimum below an item never changes while that item is on the stack, so when you pop, the slot underneath already knows the new minimum.

```text
push 5 → (5, min 5)
push 3 → (3, min 3)    ← min(3, 5)
push 7 → (7, min 3)    ← min(7, 3)
```

### Step 5: Pseudocode

```text
1. items = an empty stack of pairs (value, minSoFar)
2. push(x):
       min = x if the stack is empty, else the smaller of x and the top's minSoFar
       push (x, min)
3. pop():    remove the top pair
4. top():    return the top pair's value
5. getMin(): return the top pair's minSoFar
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
class MinStack {
  #items = []                                              // 1. [value, minSoFar] pairs

  push(x) {                                                // 2.
    const min = this.#items.length === 0 ? x : Math.min(x, this.getMin())
    this.#items.push([x, min])
  }
  pop() { this.#items.pop() }                              // 3.
  top() { return this.#items.at(-1)[0] }                   // 4.
  getMin() { return this.#items.at(-1)[1] }                // 5.
}
```

```python
class MinStack:
    def __init__(self) -> None:
        self.items: list[tuple[int, int]] = []           # 1. (value, min_so_far) pairs

    def push(self, x: int) -> None:                      # 2.
        current_min = min(x, self.items[-1][1]) if self.items else x
        self.items.append((x, current_min))

    def pop(self) -> None:                               # 3.
        self.items.pop()

    def top(self) -> int:                                # 4.
        return self.items[-1][0]

    def get_min(self) -> int:                            # 5.
        return self.items[-1][1]
```

```swift
struct MinStack {
    private var items: [(value: Int, min: Int)] = []      // 1.

    mutating func push(_ x: Int) {                        // 2.
        let currentMin = items.last.map { Swift.min(x, $0.min) } ?? x
        items.append((x, currentMin))
    }
    mutating func pop() { items.removeLast() }            // 3.
    func top() -> Int { items.last!.value }               // 4.
    func getMin() -> Int { items.last!.min }              // 5.
}
```

```csharp
public class MinStack
{
    private readonly Stack<(int Value, int Min)> _items = new();     // 1.

    public void Push(int x)                                          // 2.
    {
        int min = _items.Count == 0 ? x : Math.Min(x, _items.Peek().Min);
        _items.Push((x, min));
    }
    public void Pop() => _items.Pop();                               // 3.
    public int Top() => _items.Peek().Value;                         // 4.
    public int GetMin() => _items.Peek().Min;                        // 5.
}
```

### Step 7: Walk through

Example 1, with the stack written bottom → top:

| Call | Stack of (value, min) | Returns |
|---|---|---|
| push(5) | (5,5) | |
| push(3) | (5,5) (3,3) | |
| push(7) | (5,5) (3,3) (7,3) | |
| getMin() | | **3** |
| pop() | (5,5) (3,3) | |
| getMin() | | **3** |
| pop() | (5,5) | |
| getMin() | | **5** |
| top() | | **5** |

### Step 8: Complexity & pitfalls

- **Every operation is O(1)**. **Space O(n)**: each item stores one extra number.
- **Pitfall:** a single `min` variable can't be "un-done" after a pop.
- **Alternative:** keep a second stack that only holds minimums, pushing when `x <= currentMin` (note `<=`, so duplicate minimums such as Example 3 work) and popping when the popped value equals its top.

## Quick recap

- Store extra information alongside each stack item.
- Each slot remembers the minimum at that point, so pops "restore" the old minimum for free.
- Design questions still need examples and edge cases (duplicates, negatives).
