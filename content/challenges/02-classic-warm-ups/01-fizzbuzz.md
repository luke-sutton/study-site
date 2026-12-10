---
difficulty: Easy
pattern: Loops and conditionals
summary: List the numbers from 1 to n, replacing multiples of 3 with "Fizz", multiples of 5 with "Buzz" and multiples of both with "FizzBuzz".
---
# FizzBuzz

## The task

Write a function `fizzBuzz(n)` that returns a list with one string for every number from **1 to `n`**:

- a multiple of **both 3 and 5** becomes `"FizzBuzz"`
- otherwise, a multiple of **3** becomes `"Fizz"`
- otherwise, a multiple of **5** becomes `"Buzz"`
- any other number stays as itself, written as a string (`"7"`)

- **Input:** `n`, a whole number, 1 or more
- **Output:** a list of `n` strings, in order from 1 to `n`

## Examples

**Example 1**

```text
Input:  n = 5
Output: ["1", "2", "Fizz", "4", "Buzz"]
```

3 is a multiple of 3, so it becomes `"Fizz"`. 5 is a multiple of 5, so it becomes `"Buzz"`.

**Example 2**

```text
Input:  n = 15
Output: ["1", "2", "Fizz", "4", "Buzz", "Fizz", "7", "8", "Fizz", "Buzz", "11", "Fizz", "13", "14", "FizzBuzz"]
```

15 is a multiple of both 3 and 5, so it becomes `"FizzBuzz"`, not `"Fizz"`.

**Example 3**

```text
Input:  n = 1
Output: ["1"]
```

## Solving it step by step

### Step 1: Understand

In my own words: *"Go through the numbers 1 to n. For each one, pick one of four labels, and collect the labels in order."*

### Step 2: Clarify

- Should I **return** a list or **print** each line? *(Return a list: it's easier to test. Printing is a one-line change.)*
- Do I start at 1, not 0? *(Yes, 1 to n inclusive.)*

### Step 3: Brute force

A single loop is already the best solution. The challenge is getting the **order of the checks** right.

### Step 4: Spot the pattern

- "Is `i` a multiple of 3?" is the same as "does `i` divide by 3 with **no remainder**?", which is `i % 3 == 0`.
- A multiple of both 3 and 5 is a multiple of **15**.
- Check the **combined case first**. If you check 3 first, 15 matches "Fizz" and never reaches "FizzBuzz".

### Step 5: Pseudocode

```text
1. result = empty list
2. for each number i from 1 to n:
3.     if i divides by 15: add "FizzBuzz"
4.     else if i divides by 3: add "Fizz"
5.     else if i divides by 5: add "Buzz"
6.     else: add i as text
7. return result
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function fizzBuzz(n) {
  const result = []                              // 1.
  for (let i = 1; i <= n; i++) {                 // 2. <= so that n is included
    if (i % 15 === 0) result.push('FizzBuzz')    // 3. check "both" first
    else if (i % 3 === 0) result.push('Fizz')    // 4.
    else if (i % 5 === 0) result.push('Buzz')    // 5.
    else result.push(String(i))                  // 6.
  }
  return result                                  // 7.
}
```

```python
def fizz_buzz(n: int) -> list[str]:
    result = []                          # 1.
    for i in range(1, n + 1):            # 2. range stops before n + 1
        if i % 15 == 0:                  # 3. check "both" first
            result.append("FizzBuzz")
        elif i % 3 == 0:                 # 4.
            result.append("Fizz")
        elif i % 5 == 0:                 # 5.
            result.append("Buzz")
        else:                            # 6.
            result.append(str(i))
    return result                        # 7.
```

```swift
func fizzBuzz(_ n: Int) -> [String] {
    var result: [String] = []                        // 1.
    for i in 1...n {                                 // 2.
        if i % 15 == 0 { result.append("FizzBuzz") } // 3. check "both" first
        else if i % 3 == 0 { result.append("Fizz") } // 4.
        else if i % 5 == 0 { result.append("Buzz") } // 5.
        else { result.append(String(i)) }            // 6.
    }
    return result                                    // 7.
}
```

```csharp
public IList<string> FizzBuzz(int n)
{
    var result = new List<string>();                 // 1.
    for (int i = 1; i <= n; i++)                     // 2.
    {
        if (i % 15 == 0) result.Add("FizzBuzz");     // 3. check "both" first
        else if (i % 3 == 0) result.Add("Fizz");     // 4.
        else if (i % 5 == 0) result.Add("Buzz");     // 5.
        else result.Add(i.ToString());               // 6.
    }
    return result;                                   // 7.
}
```

### Step 7: Walk through

| i | ÷ 15? | ÷ 3? | ÷ 5? | Added |
|---|---|---|---|---|
| 1 | no | no | no | `"1"` |
| 3 | no | **yes** | | `"Fizz"` |
| 5 | no | no | **yes** | `"Buzz"` |
| 15 | **yes** | | | `"FizzBuzz"` |

### Step 8: Complexity & pitfalls

- **Time O(n)**: one pass. **Space O(n)** for the result list.
- **Pitfall:** checking 3 or 5 before 15.
- **Pitfall:** stopping one number early (`i < n` instead of `i <= n`).
- **Talking point:** to add a new rule (say 7 → "Bazz"), keep a list of `(divisor, word)` pairs and build each label by joining the words that match. Interviewers like hearing how you'd make code easy to extend.

## Quick recap

- `i % d == 0` means "i is a multiple of d".
- Check the most specific case (15) first.
- Even easy problems: clarify, test an edge case (`n = 1`), state the Big O.
