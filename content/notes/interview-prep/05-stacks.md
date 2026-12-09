# Stacks

> **Remember:** A stack is **Last In, First Out**. Reach for one when the **most recent** unmatched thing matters: brackets, undo, "previous smaller element", evaluating expressions. Push and pop are O(1).

## Valid Parentheses

**Difficulty:** Easy · **Pattern:** Stack · **LeetCode 20**

#### 1. Understand

A string contains only `()[]{}`. Is every bracket **closed by the same type** in the **correct order**?

```text
"()[]{}" → true     "(]" → false     "([)]" → false     "{[]}" → true
```

#### 2. Clarify

- Empty string → `true`.

#### 3. Brute force

Repeatedly delete `()`, `[]`, `{}` pairs until nothing changes → O(n²).

#### 4. Spot the pattern

Each closing bracket must match the **most recent unmatched** opening bracket → **stack**.

#### 5. Pseudocode

```text
pairs = { ')': '(', ']': '[', '}': '{' }
stack = empty
for each char c:
    if c is an opening bracket: push c
    else:
        if stack is empty or pop() != pairs[c]: return false
return stack is empty
```

#### 6. Code

```js
function isValid(s) {
  const pairs = { ')': '(', ']': '[', '}': '{' }
  const stack = []
  for (const c of s) {
    if (c === '(' || c === '[' || c === '{') {
      stack.push(c)
    } else if (stack.pop() !== pairs[c]) {
      return false                 // pop() on empty gives undefined → mismatch
    }
  }
  return stack.length === 0
}
```

```python
def is_valid(s: str) -> bool:
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for c in s:
        if c in "([{":
            stack.append(c)
        elif not stack or stack.pop() != pairs[c]:
            return False
    return not stack
```

```swift
func isValid(_ s: String) -> Bool {
    let pairs: [Character: Character] = [")": "(", "]": "[", "}": "{"]
    var stack: [Character] = []
    for c in s {
        if let opening = pairs[c] {
            if stack.popLast() != opening { return false }
        } else {
            stack.append(c)
        }
    }
    return stack.isEmpty
}
```

```csharp
public bool IsValid(string s)
{
    var pairs = new Dictionary<char, char> { [')'] = '(', [']'] = '[', ['}'] = '{' };
    var stack = new Stack<char>();
    foreach (var c in s)
    {
        if (pairs.TryGetValue(c, out char opening))
        {
            if (stack.Count == 0 || stack.Pop() != opening) return false;
        }
        else
        {
            stack.Push(c);
        }
    }
    return stack.Count == 0;
}
```

#### 7. Walk through

`"([)]"`: push `(`, push `[`, see `)` → pop gives `[` ≠ `(` → `false`.

#### 8. Complexity & pitfalls

- **Time O(n), space O(n).**
- Two classic bugs: popping an **empty** stack, and forgetting to check the stack is **empty at the end** (`"(("` must be `false`).

---

## Min Stack

**Difficulty:** Medium · **Pattern:** Stack with extra state · **LeetCode 155**

#### 1. Understand

Design a stack supporting `push`, `pop`, `top` and `getMin` — **all in O(1)**.

#### 2. Clarify

- Will `pop`/`top`/`getMin` be called on an empty stack? *(No.)*

#### 3. Brute force

Scan the whole stack for the minimum on every `getMin` → O(n).

#### 4. Spot the pattern

Store, **alongside each value**, the minimum **at that point** in the stack. When you pop, the previous minimum is right underneath.

#### 5. Pseudocode

```text
stack of pairs (value, minSoFar)
push(x):  min = x if stack empty else min(x, top.minSoFar); push (x, min)
pop():    remove top
top():    return top.value
getMin(): return top.minSoFar
```

#### 6. Code

```js
class MinStack {
  #items = []                         // [value, minSoFar]
  push(x) {
    const min = this.#items.length ? Math.min(x, this.getMin()) : x
    this.#items.push([x, min])
  }
  pop() { this.#items.pop() }
  top() { return this.#items.at(-1)[0] }
  getMin() { return this.#items.at(-1)[1] }
}
```

```python
class MinStack:
    def __init__(self):
        self.items: list[tuple[int, int]] = []   # (value, min_so_far)

    def push(self, x: int) -> None:
        current_min = min(x, self.items[-1][1]) if self.items else x
        self.items.append((x, current_min))

    def pop(self) -> None:
        self.items.pop()

    def top(self) -> int:
        return self.items[-1][0]

    def get_min(self) -> int:
        return self.items[-1][1]
```

```swift
struct MinStack {
    private var items: [(value: Int, min: Int)] = []

    mutating func push(_ x: Int) {
        let currentMin = items.last.map { Swift.min(x, $0.min) } ?? x
        items.append((x, currentMin))
    }
    mutating func pop() { items.removeLast() }
    func top() -> Int { items.last!.value }
    func getMin() -> Int { items.last!.min }
}
```

```csharp
public class MinStack
{
    private readonly Stack<(int Value, int Min)> _items = new();

    public void Push(int x)
    {
        int min = _items.Count == 0 ? x : Math.Min(x, _items.Peek().Min);
        _items.Push((x, min));
    }
    public void Pop() => _items.Pop();
    public int Top() => _items.Peek().Value;
    public int GetMin() => _items.Peek().Min;
}
```

#### 7. Walk through

push 5 → `[(5,5)]`; push 3 → `[(5,5),(3,3)]`; push 7 → `[…,(7,3)]`; getMin → 3; pop; pop → `[(5,5)]`; getMin → 5.

#### 8. Complexity & pitfalls

- **All operations O(1)**; space O(n).
- Alternative: a second stack that only stores new minimums (push when `x <= currentMin`).

## Quick recap

- Most-recent-first matching → stack.
- Check for empty before popping, and empty at the end.
- Store extra info with each element to answer queries in O(1).
