---
difficulty: Easy
pattern: 1-D DP (Fibonacci-style)
leetcode: 70
summary: Count the different ways to climb a staircase of n steps when you can take 1 or 2 steps at a time.
---
# Climbing Stairs

## The task

A staircase has `n` steps. Each move, you climb either **1 step** or **2 steps**. Write a function `climbStairs(n)` that returns how many **different ways** there are to reach the top.

Two ways are different if the sequence of moves is different: `1 + 2` and `2 + 1` count as two ways.

- **Input:** `n`, a whole number, 1 or more
- **Output:** the number of different ways to reach step `n`

## Examples

**Example 1**

```text
Input:  n = 2
Output: 2
```

`1 + 1` or `2`.

**Example 2**

```text
Input:  n = 3
Output: 3
```

`1 + 1 + 1`, `1 + 2` or `2 + 1`.

**Example 3**

```text
Input:  n = 5
Output: 8
```

## Solving it step by step

### Step 1: Understand

*"Count the different sequences of 1s and 2s that add up to n."*

### Step 2: Clarify

- Is `n` at least 1? *(Yes.)*
- Does the order of moves matter? *(Yes: `1 + 2` and `2 + 1` are different.)*

### Step 3: Brute force

Recursively try both moves from every step: `ways(n) = ways(n − 1) + ways(n − 2)`. It's correct but **O(2ⁿ)**, because the same steps are worked out again and again (`ways(3)` is calculated twice when n is 5, `ways(2)` three times…).

### Step 4: Spot the pattern

Think about the **last move**. To stand on step `n`, you either came from step `n − 1` (a 1-step) or from step `n − 2` (a 2-step). So:

```text
ways(n) = ways(n − 1) + ways(n − 2)
```

That's the Fibonacci rule. Using the DP recipe:

1. **State:** `ways(i)` = the number of ways to reach step `i`.
2. **Recurrence:** `ways(i) = ways(i − 1) + ways(i − 2)`.
3. **Starting values:** `ways(1) = 1`, `ways(2) = 2`.
4. **Save space:** each answer only needs the previous two, so keep two variables instead of a table.

### Step 5: Pseudocode

```text
1. if n <= 2: return n
2. twoBack = 1      (ways to reach step 1)
   oneBack = 2      (ways to reach step 2)
3. for each step from 3 to n:
4.     current = oneBack + twoBack
5.     twoBack = oneBack, oneBack = current       (slide forward one step)
6. return oneBack
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function climbStairs(n) {
  if (n <= 2) return n                       // 1.
  let twoBack = 1                            // 2.
  let oneBack = 2
  for (let step = 3; step <= n; step++) {    // 3.
    const current = oneBack + twoBack        // 4.
    twoBack = oneBack                        // 5.
    oneBack = current
  }
  return oneBack                             // 6.
}
```

```python
def climb_stairs(n: int) -> int:
    if n <= 2:                                   # 1.
        return n
    two_back, one_back = 1, 2                    # 2.
    for _ in range(3, n + 1):                    # 3.
        current = one_back + two_back            # 4.
        two_back, one_back = one_back, current   # 5.
    return one_back                              # 6.
```

```swift
func climbStairs(_ n: Int) -> Int {
    if n <= 2 { return n }                   // 1.
    var twoBack = 1, oneBack = 2             // 2.
    for _ in 3...n {                         // 3.
        let current = oneBack + twoBack      // 4.
        twoBack = oneBack                    // 5.
        oneBack = current
    }
    return oneBack                           // 6.
}
```

```csharp
public int ClimbStairs(int n)
{
    if (n <= 2) return n;                    // 1.
    int twoBack = 1, oneBack = 2;            // 2.
    for (int step = 3; step <= n; step++)    // 3.
    {
        int current = oneBack + twoBack;     // 4.
        twoBack = oneBack;                   // 5.
        oneBack = current;
    }
    return oneBack;                          // 6.
}
```

### Step 7: Walk through

`n = 5`

| step | twoBack | oneBack | current = oneBack + twoBack |
|---|---|---|---|
| start | 1 | 2 | |
| 3 | 1 | 2 | 3 |
| 4 | 2 | 3 | 5 |
| 5 | 3 | 5 | **8** |

Return `8` ✅.

### Step 8: Complexity & pitfalls

- **Time O(n)**, **space O(1)**.
- **Show the progression** in an interview: plain recursion O(2ⁿ) → recursion with a memo O(n) time and space → two variables O(n) time, O(1) space.
- **Pitfall:** wrong starting values. Check `n = 1` and `n = 2` by hand.

## Quick recap

- Look at the last move: you came from `n − 1` or `n − 2`.
- `ways(n) = ways(n − 1) + ways(n − 2)`, like Fibonacci.
- Only the last two answers are needed: O(1) space.
