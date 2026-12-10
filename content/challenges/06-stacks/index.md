# Stacks

> **Remember:** A stack is **Last In, First Out**: like a pile of plates, you add and remove at the top. Reach for one when the **most recent** unfinished thing matters: matching brackets, undo, "the previous smaller item". Push and pop are both O(1).

## Spot it when…

- things must be **matched in reverse order** (brackets, tags, function calls)
- you need to **undo** or go **back** to the previous state
- each new item needs to be compared with the **most recent** items that are still waiting

## How it works

```text
after:  push 1        push 2        push 3        pop() → 3

                                    [3] ← top
                      [2] ← top     [2]           [2] ← top
        [1] ← top     [1]           [1]           [1]
```

| | JavaScript | Python | Swift | C# |
|---|---|---|---|---|
| Stack | array | list | array | `Stack<T>` |
| Push | `push(x)` | `append(x)` | `append(x)` | `Push(x)` |
| Pop | `pop()` | `pop()` | `popLast()` | `Pop()` |
| Look at the top | `at(-1)` | `[-1]` | `last` | `Peek()` |

Always check the stack **isn't empty** before you pop.
