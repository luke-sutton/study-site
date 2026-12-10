---
difficulty: Easy
pattern: Recursion → iteration
summary: Return the nth number in the Fibonacci sequence 0, 1, 1, 2, 3, 5, 8… where each number is the sum of the two before it.
---
# Fibonacci

## The task

The Fibonacci sequence starts `0, 1`, and every number after that is the **sum of the two before it**:

```text
position:  0  1  2  3  4  5  6   7   8
value:     0  1  1  2  3  5  8  13  21
```

Write a function `fib(n)` that returns the number at position `n`.

- **Input:** `n`, a whole number, 0 or more
- **Output:** the Fibonacci number at position `n`
- **Rules:** `fib(0) = 0`, `fib(1) = 1`, and `fib(n) = fib(n - 1) + fib(n - 2)`

## Examples

**Example 1**

```text
Input:  n = 6
Output: 8
```

The sequence is 0, 1, 1, 2, 3, 5, **8**: position 6 holds 8.

**Example 2**

```text
Input:  n = 10
Output: 55
```

**Example 3**

```text
Input:  n = 0
Output: 0
```

## Solving it step by step

### Step 1: Understand

*"Start with 0 and 1, keep adding the last two numbers, and return the one at position n."*

### Step 2: Clarify

- Does the sequence start at `fib(0) = 0`? *(Yes. Some versions start at 1, so it's worth asking.)*
- How large can `n` get? *(The numbers grow fast: `fib(93)` doesn't fit in a 64-bit integer.)*

### Step 3: Brute force

Copy the rule straight into code: `fib(n) = fib(n - 1) + fib(n - 2)`. It's correct but **O(2ⁿ)**, because the same values are worked out again and again: `fib(5)` calls `fib(3)` twice, `fib(2)` three times, and so on. `fib(40)` takes seconds.

### Step 4: Spot the pattern

Each number only needs the **previous two**. Build up from the start, keeping just two variables, and each number is worked out once.

### Step 5: Pseudocode

```text
1. if n is 0 or 1: return n
2. previous = 0, current = 1          (positions 0 and 1)
3. repeat for positions 2 up to n:
4.     next = previous + current
5.     previous = current, current = next
6. return current
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function fib(n) {
  if (n < 2) return n                    // 1.
  let previous = 0                       // 2.
  let current = 1
  for (let i = 2; i <= n; i++) {         // 3.
    const next = previous + current      // 4.
    previous = current                   // 5.
    current = next
  }
  return current                         // 6.
}
```

```python
def fib(n: int) -> int:
    if n < 2:                                  # 1.
        return n
    previous, current = 0, 1                   # 2.
    for _ in range(2, n + 1):                  # 3.
        previous, current = current, previous + current   # 4. and 5. together
    return current                             # 6.
```

```swift
func fib(_ n: Int) -> Int {
    if n < 2 { return n }                      // 1.
    var previous = 0, current = 1              // 2.
    for _ in 2...n {                           // 3.
        let next = previous + current          // 4.
        previous = current                     // 5.
        current = next
    }
    return current                             // 6.
}
```

```csharp
public long Fib(int n)
{
    if (n < 2) return n;                       // 1.
    long previous = 0, current = 1;            // 2. long: the numbers grow fast
    for (int i = 2; i <= n; i++)               // 3.
    {
        long next = previous + current;        // 4.
        previous = current;                    // 5.
        current = next;
    }
    return current;                            // 6.
}
```

### Step 7: Walk through

`n = 6`

| position | previous | current |
|---|---|---|
| start | 0 | 1 |
| 2 | 1 | 1 |
| 3 | 1 | 2 |
| 4 | 2 | 3 |
| 5 | 3 | 5 |
| 6 | 5 | **8** |

Return `8` ✅.

### Step 8: Complexity & pitfalls

| Version | Time | Space |
|---|---|---|
| Plain recursion | O(2ⁿ) | O(n) call stack |
| Recursion + memo (remember each answer) | O(n) | O(n) |
| Two variables (above) | O(n) | O(1) |

- **Pitfall:** off-by-one errors in the loop. Check `fib(2) = 1` by hand.
- **Pitfall:** overflow. Mention `BigInt` (JS), Python's unlimited ints, or `BigInteger` (C#) for large `n`.
- This is the simplest example of **dynamic programming**; see [Climbing Stairs](/challenges/dynamic-programming/climbing-stairs).

## Quick recap

- The plain recursive version repeats work: O(2ⁿ).
- Keep only the last two values: O(n) time, O(1) space.
- Talk through the progression: recursion → memo → two variables.
