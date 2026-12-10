---
difficulty: Easy
pattern: Stack
leetcode: 20
summary: Check that every bracket in a string is closed by the same kind of bracket, in the right order.
---
# Valid Parentheses

## The task

The string `s` contains only the bracket characters `(`, `)`, `[`, `]`, `{` and `}`. Write a function `isValid(s)` that returns `true` if the brackets are **balanced**:

- every opening bracket is closed by the **same type** of bracket, and
- brackets close in the **right order**: the most recently opened one closes first.

- **Input:** `s`, a string of bracket characters (it may be empty)
- **Output:** `true` or `false`

## Examples

**Example 1**

```text
Input:  s = "()[]{}"
Output: true
```

Three pairs, each closed straight away.

**Example 2**

```text
Input:  s = "{[]}"
Output: true
```

The `[` opened last, so it closes first, then the `{`.

**Example 3**

```text
Input:  s = "([)]"
Output: false
```

The `[` opened most recently, but `)` tries to close the `(` first.

**Example 4**

```text
Input:  s = "(("
Output: false
```

Nothing closes the two opening brackets.

## Solving it step by step

### Step 1: Understand

*"Each closing bracket must match the most recent opening bracket that hasn't been closed yet. At the end, nothing can be left open."*

### Step 2: Clarify

- Only bracket characters? *(Yes.)*
- Empty string? *(`true`: there's nothing unbalanced.)*

### Step 3: Brute force

Keep deleting `()`, `[]` and `{}` pairs from the string until nothing changes. If the string ends up empty, it was valid. Each pass is O(n) and you might need n passes → **O(n²)**.

### Step 4: Spot the pattern

"Match the **most recent** unclosed one" is exactly what a **stack** does. Push each opening bracket. When a closing bracket arrives, pop the top: it must be the matching opening bracket.

### Step 5: Pseudocode

```text
1. pairs = { ")": "(", "]": "[", "}": "{" }     (closing → its opening bracket)
2. stack = empty
3. for each character c in s:
4.     if c is an opening bracket: push c
5.     else if the stack is empty or pop() isn't pairs[c]: return false
6. return true if the stack is empty, else false
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function isValid(s) {
  const pairs = { ')': '(', ']': '[', '}': '{' }       // 1.
  const stack = []                                     // 2.
  for (const c of s) {                                 // 3.
    if (c === '(' || c === '[' || c === '{') {         // 4.
      stack.push(c)
    } else if (stack.length === 0 || stack.pop() !== pairs[c]) {   // 5.
      return false
    }
  }
  return stack.length === 0                            // 6.
}
```

```python
def is_valid(s: str) -> bool:
    pairs = {")": "(", "]": "[", "}": "{"}           # 1.
    stack: list[str] = []                           # 2.
    for c in s:                                     # 3.
        if c in "([{":                              # 4.
            stack.append(c)
        elif not stack or stack.pop() != pairs[c]:  # 5.
            return False
    return not stack                                # 6. an empty list is "falsy"
```

```swift
func isValid(_ s: String) -> Bool {
    let pairs: [Character: Character] = [")": "(", "]": "[", "}": "{"]   // 1.
    var stack: [Character] = []                                         // 2.
    for c in s {                                                        // 3.
        if let opening = pairs[c] {
            if stack.popLast() != opening { return false }   // 5. popLast() is nil when empty
        } else {
            stack.append(c)                                  // 4. not a closing bracket, so it opens
        }
    }
    return stack.isEmpty                                                // 6.
}
```

```csharp
public bool IsValid(string s)
{
    var pairs = new Dictionary<char, char> { [')'] = '(', [']'] = '[', ['}'] = '{' };   // 1.
    var stack = new Stack<char>();                                      // 2.
    foreach (var c in s)                                                // 3.
    {
        if (pairs.TryGetValue(c, out char opening))
        {
            if (stack.Count == 0 || stack.Pop() != opening) return false;   // 5.
        }
        else
        {
            stack.Push(c);                                              // 4.
        }
    }
    return stack.Count == 0;                                            // 6.
}
```

### Step 7: Walk through

`s = "{[]}"`

| c | Action | Stack after |
|---|---|---|
| `{` | opening → push | `{` |
| `[` | opening → push | `{ [` |
| `]` | pop `[`, matches ✅ | `{` |
| `}` | pop `{`, matches ✅ | empty |

The stack is empty at the end → `true` ✅.

`s = "([)]"`: push `(`, push `[`, then `)` pops `[`, which isn't `(` → `false` ✅.

### Step 8: Complexity & pitfalls

- **Time O(n)**, **space O(n)** for the stack (a string of only opening brackets fills it).
- **Pitfall:** popping an **empty** stack, as in `")"`. Check first.
- **Pitfall:** forgetting the final check: `"(("` never fails inside the loop, but it isn't valid.

## Quick recap

- Most recent unclosed bracket → stack.
- Push openers; on a closer, pop and compare.
- Check for an empty stack when popping **and** at the end.
