---
difficulty: Easy
pattern: Hash map
leetcode: 1
summary: Find the two numbers in a list that add up to a target, and return their positions.
---
# Two Sum

## The task

You're given a list of whole numbers, `nums`, and a number `target`. Exactly **two** of the numbers add up to `target`. Write a function `twoSum(nums, target)` that returns their **indexes** (their positions in the list, counting from 0).

- **Input:** `nums`, a list of at least 2 integers (they can be negative). `target`, an integer.
- **Output:** a list of two indexes `[i, j]`, with `i < j`, where `nums[i] + nums[j] == target`
- **Rules:** there is always exactly one answer. You can't use the same element twice.

## Examples

**Example 1**

```text
Input:  nums = [2, 7, 11, 15], target = 9
Output: [0, 1]
```

`nums[0] + nums[1]` is `2 + 7 = 9`.

**Example 2**

```text
Input:  nums = [3, 2, 4], target = 6
Output: [1, 2]
```

`2 + 4 = 6`. Note that `[0, 0]` (3 + 3) isn't allowed: you can't use the same element twice.

**Example 3**

```text
Input:  nums = [3, 3], target = 6
Output: [0, 1]
```

Two different elements can have the same value.

## Solving it step by step

### Step 1: Understand

*"Find two different positions whose numbers add up to the target, and return the positions, not the numbers."*

### Step 2: Clarify

- Is there always exactly one answer? *(Yes.)*
- Can I use the same element twice? *(No.)*
- Can numbers be negative? *(Yes, and that's fine for this approach.)*

### Step 3: Brute force

Try every pair with two nested loops: for each `i`, check every `j` after it. That's **O(n²)** time and O(1) space. It works, so say it out loud, then look for something faster.

### Step 4: Spot the pattern

For each number `n`, the question is: *"have I already seen `target - n`?"* That's a **lookup**, and a hash map does lookups in O(1). Store each number's index in a map as you go, so when the partner turns up you can find its index straight away.

### Step 5: Pseudocode

```text
1. seen = empty map (number → index)
2. for each index i and number n in nums:
3.     need = target - n
4.     if need is in seen: return [seen[need], i]
5.     store seen[n] = i
6. return an empty list (no answer)
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function twoSum(nums, target) {
  const seen = new Map()                           // 1. number → index
  for (let i = 0; i < nums.length; i++) {          // 2.
    const need = target - nums[i]                  // 3.
    if (seen.has(need)) return [seen.get(need), i] // 4.
    seen.set(nums[i], i)                           // 5.
  }
  return []                                        // 6.
}
```

```python
def two_sum(nums: list[int], target: int) -> list[int]:
    seen: dict[int, int] = {}            # 1. number → index
    for i, n in enumerate(nums):         # 2.
        need = target - n                # 3.
        if need in seen:                 # 4.
            return [seen[need], i]
        seen[n] = i                      # 5.
    return []                            # 6.
```

```swift
func twoSum(_ nums: [Int], _ target: Int) -> [Int] {
    var seen: [Int: Int] = [:]               // 1. number → index
    for (i, n) in nums.enumerated() {        // 2.
        let need = target - n                // 3.
        if let j = seen[need] {              // 4.
            return [j, i]
        }
        seen[n] = i                          // 5.
    }
    return []                                // 6.
}
```

```csharp
public int[] TwoSum(int[] nums, int target)
{
    var seen = new Dictionary<int, int>();           // 1. number → index
    for (int i = 0; i < nums.Length; i++)            // 2.
    {
        int need = target - nums[i];                 // 3.
        if (seen.TryGetValue(need, out int j))       // 4.
            return new[] { j, i };
        seen[nums[i]] = i;                           // 5.
    }
    return Array.Empty<int>();                       // 6.
}
```

### Step 7: Walk through

`nums = [2, 7, 11, 15]`, `target = 9`

| i | n | need | seen (before) | What happens |
|---|---|---|---|---|
| 0 | 2 | 7 | `{}` | 7 not seen → store `2 → 0` |
| 1 | 7 | 2 | `{2: 0}` | 2 found at index 0 → return `[0, 1]` ✅ |

### Step 8: Complexity & pitfalls

- **Time O(n)**: one pass, with O(1) lookups. **Space O(n)** for the map.
- **Pitfall:** check the map **before** storing the current number. If you store first, `nums = [3, 2, 4], target = 6` would pair the 3 with itself.
- **Follow-up:** if the list is **sorted**, two pointers solve it in O(1) space. See [Two Sum II](/challenges/two-pointers/two-sum-ii-sorted-input).

## Quick recap

- "Have I seen the partner?" → hash map from value to index.
- Check first, then store.
- O(n²) brute force → O(n) with a map.
