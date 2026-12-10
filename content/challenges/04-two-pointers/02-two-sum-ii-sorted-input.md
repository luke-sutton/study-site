---
difficulty: Medium
pattern: Two pointers on sorted data
leetcode: 167
summary: In a sorted list, find the two numbers that add up to a target using no extra memory.
---
# Two Sum II (Sorted Input)

## The task

This is [Two Sum](/challenges/arrays-and-hashing/two-sum), but the list is already **sorted from smallest to largest**, and you must use only **O(1) extra space** (so no hash map).

Write a function `twoSumSorted(numbers, target)` that returns the positions of the two numbers that add up to `target`. **Positions count from 1**, not 0.

- **Input:** `numbers`, a list of at least 2 integers, sorted ascending. `target`, an integer.
- **Output:** `[i, j]`: the 1-based positions of the two numbers, with `i < j`
- **Rules:** there is exactly one answer. You can't use the same element twice. Use O(1) extra space.

## Examples

**Example 1**

```text
Input:  numbers = [2, 7, 11, 15], target = 9
Output: [1, 2]
```

`2 + 7 = 9`. They're at indexes 0 and 1, which are positions **1 and 2** when counting from 1.

**Example 2**

```text
Input:  numbers = [2, 3, 4], target = 6
Output: [1, 3]
```

`2 + 4 = 6`.

**Example 3**

```text
Input:  numbers = [-1, 0], target = -1
Output: [1, 2]
```

## Solving it step by step

### Step 1: Understand

*"The list is sorted. Find the pair that adds up to the target without an extra data structure, and return 1-based positions."*

### Step 2: Clarify

- Are the positions 1-based? *(Yes. Easy to miss, so confirm it.)*
- Is there always exactly one answer? *(Yes.)*

### Step 3: Brute force

Check every pair → **O(n²)**. The hash map from Two Sum is O(n), but it uses O(n) space, which the rules don't allow.

### Step 4: Spot the pattern

Because the list is sorted, start with the **smallest** number (left end) and the **largest** (right end), and add them:

- sum **too small** → move `left` right to pick a bigger number
- sum **too big** → move `right` left to pick a smaller number
- sum **equal** → done

Each move rules out one number for good, so you never miss the answer.

### Step 5: Pseudocode

```text
1. left = 0, right = last index
2. while left < right:
3.     sum = numbers[left] + numbers[right]
4.     if sum == target: return [left + 1, right + 1]
5.     if sum < target: move left forward one
6.     else: move right back one
7. return an empty list (no answer)
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function twoSumSorted(numbers, target) {
  let left = 0                                          // 1.
  let right = numbers.length - 1
  while (left < right) {                                // 2.
    const sum = numbers[left] + numbers[right]          // 3.
    if (sum === target) return [left + 1, right + 1]    // 4. 1-based
    if (sum < target) left++                            // 5.
    else right--                                        // 6.
  }
  return []                                             // 7.
}
```

```python
def two_sum_sorted(numbers: list[int], target: int) -> list[int]:
    left, right = 0, len(numbers) - 1             # 1.
    while left < right:                           # 2.
        total = numbers[left] + numbers[right]    # 3. "sum" is a built-in name in Python
        if total == target:                       # 4. 1-based
            return [left + 1, right + 1]
        if total < target:                        # 5.
            left += 1
        else:                                     # 6.
            right -= 1
    return []                                     # 7.
```

```swift
func twoSumSorted(_ numbers: [Int], _ target: Int) -> [Int] {
    var left = 0, right = numbers.count - 1                  // 1.
    while left < right {                                     // 2.
        let sum = numbers[left] + numbers[right]             // 3.
        if sum == target { return [left + 1, right + 1] }    // 4. 1-based
        if sum < target { left += 1 }                        // 5.
        else { right -= 1 }                                  // 6.
    }
    return []                                                // 7.
}
```

```csharp
public int[] TwoSumSorted(int[] numbers, int target)
{
    int left = 0, right = numbers.Length - 1;                    // 1.
    while (left < right)                                         // 2.
    {
        int sum = numbers[left] + numbers[right];                // 3.
        if (sum == target) return new[] { left + 1, right + 1 }; // 4. 1-based
        if (sum < target) left++;                                // 5.
        else right--;                                            // 6.
    }
    return Array.Empty<int>();                                   // 7.
}
```

### Step 7: Walk through

`numbers = [2, 7, 11, 15]`, `target = 9`

| left | right | sum | Compared with 9 | Move |
|---|---|---|---|---|
| 0 (2) | 3 (15) | 17 | too big | right ← |
| 0 (2) | 2 (11) | 13 | too big | right ← |
| 0 (2) | 1 (7) | 9 | equal | return `[1, 2]` ✅ |

### Step 8: Complexity & pitfalls

- **Time O(n)**, **space O(1)**.
- **Pitfall:** returning 0-based indexes when the problem asks for 1-based.
- **Why it's safe (interviewers ask):** if the sum is too big with the current `right`, it would be even bigger with any larger `left`, so the number at `right` can't be in the answer. The same logic works the other way for `left`.

## Quick recap

- Sorted + pair → pointers at both ends.
- Too small → left moves right; too big → right moves left.
- O(n) time, O(1) space.
