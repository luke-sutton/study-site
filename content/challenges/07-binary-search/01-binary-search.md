---
difficulty: Easy
pattern: Classic binary search
leetcode: 704
summary: Find a number's position in a sorted list in O(log n) time, or return -1 if it isn't there.
---
# Binary Search

## The task

You're given a list `nums`, **sorted from smallest to largest** with no duplicates, and a number `target`. Write a function `search(nums, target)` that returns the **index** of `target`, or `-1` if it isn't in the list.

Your solution must run in **O(log n)** time, so checking every item isn't allowed.

- **Input:** `nums`, a sorted list of different integers (it may be empty). `target`, an integer.
- **Output:** the index of `target`, or `-1`

## Examples

**Example 1**

```text
Input:  nums = [-1, 0, 3, 5, 9, 12], target = 9
Output: 4
```

`nums[4]` is 9.

**Example 2**

```text
Input:  nums = [-1, 0, 3, 5, 9, 12], target = 2
Output: -1
```

2 isn't in the list.

**Example 3**

```text
Input:  nums = [5], target = 5
Output: 0
```

## Solving it step by step

### Step 1: Understand

*"Find where the target is in a sorted list, quickly, or report that it isn't there."*

### Step 2: Clarify

- Sorted ascending? Any duplicates? *(Ascending, no duplicates.)*
- What do I return if it's missing? *(`-1`.)*

### Step 3: Brute force

Check each item in turn → **O(n)**. It works, but it doesn't meet the O(log n) requirement.

### Step 4: Spot the pattern

The list is **sorted**, so one comparison with the **middle** item tells you which half the target must be in. Throw the other half away and repeat. The range halves every step → O(log n).

### Step 5: Pseudocode

```text
1. low = 0, high = last index
2. while low <= high:
3.     mid = low + (high − low) / 2       (whole-number division)
4.     if nums[mid] == target: return mid
5.     if nums[mid] < target: low = mid + 1      (the target is to the right)
6.     else: high = mid − 1                      (the target is to the left)
7. return −1
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function search(nums, target) {
  let low = 0                                          // 1.
  let high = nums.length - 1
  while (low <= high) {                                // 2.
    const mid = low + Math.floor((high - low) / 2)     // 3.
    if (nums[mid] === target) return mid               // 4.
    if (nums[mid] < target) low = mid + 1              // 5.
    else high = mid - 1                                // 6.
  }
  return -1                                            // 7.
}
```

```python
def search(nums: list[int], target: int) -> int:
    low, high = 0, len(nums) - 1               # 1.
    while low <= high:                         # 2.
        mid = (low + high) // 2                # 3. Python ints can't overflow
        if nums[mid] == target:                # 4.
            return mid
        if nums[mid] < target:                 # 5.
            low = mid + 1
        else:                                  # 6.
            high = mid - 1
    return -1                                  # 7.
```

```swift
func search(_ nums: [Int], _ target: Int) -> Int {
    var low = 0, high = nums.count - 1                 // 1.
    while low <= high {                                // 2.
        let mid = low + (high - low) / 2               // 3.
        if nums[mid] == target { return mid }          // 4.
        if nums[mid] < target { low = mid + 1 }        // 5.
        else { high = mid - 1 }                        // 6.
    }
    return -1                                          // 7.
}
```

```csharp
public int Search(int[] nums, int target)
{
    int low = 0, high = nums.Length - 1;               // 1.
    while (low <= high)                                // 2.
    {
        int mid = low + (high - low) / 2;              // 3.
        if (nums[mid] == target) return mid;           // 4.
        if (nums[mid] < target) low = mid + 1;         // 5.
        else high = mid - 1;                           // 6.
    }
    return -1;                                         // 7.
}
```

### Step 7: Walk through

`nums = [-1, 0, 3, 5, 9, 12]`, `target = 9`

| low | high | mid | nums[mid] | Compared with 9 | Next |
|---|---|---|---|---|---|
| 0 | 5 | 2 | 3 | smaller | low = 3 |
| 3 | 5 | 4 | 9 | equal | return `4` ✅ |

`target = 2`: mid 2 (3) is bigger → high = 1; mid 0 (−1) is smaller → low = 1; mid 1 (0) is smaller → low = 2. Now `low > high`, so return `-1` ✅.

### Step 8: Complexity & pitfalls

- **Time O(log n)**, **space O(1)**.
- **Pitfall:** `while low < high` skips the last remaining item. Use `<=`.
- **Pitfall:** `low = mid` or `high = mid` (without `± 1`) can loop forever.
- **Pitfall:** `(low + high) / 2` can **overflow** in languages with fixed-size integers (C#, Swift, Java) when the indexes are huge; `low + (high − low) / 2` can't.

## Quick recap

- Sorted → compare with the middle, keep the half that could hold the target.
- `while low <= high`, and always move with `mid ± 1`.
- O(log n): a million items need about 20 checks.
