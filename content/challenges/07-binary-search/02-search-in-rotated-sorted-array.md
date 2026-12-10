---
difficulty: Medium
pattern: Modified binary search
leetcode: 33
summary: Find a number in a sorted list that has been rotated (shifted round) at an unknown point, in O(log n) time.
---
# Search in Rotated Sorted Array

## The task

A list that was sorted from smallest to largest has been **rotated**: some of the items from the front were moved to the back, keeping their order. For example:

```text
sorted:   [0, 1, 2, 4, 5, 6, 7]
rotated:  [4, 5, 6, 7, 0, 1, 2]     (the first four items moved to the end)
```

You don't know where the rotation happened. Write a function `searchRotated(nums, target)` that returns the **index** of `target`, or `-1` if it isn't there, in **O(log n)** time.

- **Input:** `nums`, a rotated sorted list of **different** integers (at least one item). `target`, an integer.
- **Output:** the index of `target`, or `-1`

## Examples

**Example 1**

```text
Input:  nums = [4, 5, 6, 7, 0, 1, 2], target = 0
Output: 4
```

**Example 2**

```text
Input:  nums = [4, 5, 6, 7, 0, 1, 2], target = 3
Output: -1
```

**Example 3**

```text
Input:  nums = [1, 3], target = 3
Output: 1
```

A list rotated by zero places is just sorted, and the method still has to work.

## Solving it step by step

### Step 1: Understand

*"It's a sorted list with a break in it somewhere. Find the target in O(log n), without knowing where the break is."*

### Step 2: Clarify

- Are all the values different? *(Yes. Duplicates make this much harder.)*
- Could it not be rotated at all? *(Yes, so handle a plain sorted list too.)*

### Step 3: Brute force

Check each item → **O(n)**. Or find the break point first with one binary search, then binary search the correct side. That's O(log n) but two searches.

### Step 4: Spot the pattern

Cut the list at `mid`. The break can only be on **one side**, so **at least one half is properly sorted**. You can tell which by comparing the ends: if `nums[low] <= nums[mid]`, the left half is sorted.

Then ask: *is the target within the sorted half's range?* If yes, search there. If not, it must be in the other half.

```text
index:   0  1  2  3  4  5  6
nums:    4  5  6  7  0  1  2        target = 0
         low      mid      high
         └─sorted─┘                 is 4 ≤ 0 < 7? No → search the right half
```

### Step 5: Pseudocode

```text
1. low = 0, high = last index
2. while low <= high:
3.     mid = the middle index
4.     if nums[mid] == target: return mid
5.     if nums[low] <= nums[mid]:                       (the left half is sorted)
6.         if nums[low] <= target < nums[mid]: high = mid − 1
           else: low = mid + 1
7.     else:                                            (the right half is sorted)
8.         if nums[mid] < target <= nums[high]: low = mid + 1
           else: high = mid − 1
9. return −1
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function searchRotated(nums, target) {
  let low = 0                                                  // 1.
  let high = nums.length - 1
  while (low <= high) {                                        // 2.
    const mid = low + Math.floor((high - low) / 2)             // 3.
    if (nums[mid] === target) return mid                       // 4.
    if (nums[low] <= nums[mid]) {                              // 5. left half sorted
      if (nums[low] <= target && target < nums[mid]) high = mid - 1   // 6.
      else low = mid + 1
    } else {                                                   // 7. right half sorted
      if (nums[mid] < target && target <= nums[high]) low = mid + 1   // 8.
      else high = mid - 1
    }
  }
  return -1                                                    // 9.
}
```

```python
def search_rotated(nums: list[int], target: int) -> int:
    low, high = 0, len(nums) - 1                       # 1.
    while low <= high:                                 # 2.
        mid = (low + high) // 2                        # 3.
        if nums[mid] == target:                        # 4.
            return mid
        if nums[low] <= nums[mid]:                     # 5. left half sorted
            if nums[low] <= target < nums[mid]:        # 6.
                high = mid - 1
            else:
                low = mid + 1
        else:                                          # 7. right half sorted
            if nums[mid] < target <= nums[high]:       # 8.
                low = mid + 1
            else:
                high = mid - 1
    return -1                                          # 9.
```

```swift
func searchRotated(_ nums: [Int], _ target: Int) -> Int {
    var low = 0, high = nums.count - 1                             // 1.
    while low <= high {                                            // 2.
        let mid = low + (high - low) / 2                           // 3.
        if nums[mid] == target { return mid }                      // 4.
        if nums[low] <= nums[mid] {                                // 5. left half sorted
            if nums[low] <= target && target < nums[mid] { high = mid - 1 }   // 6.
            else { low = mid + 1 }
        } else {                                                   // 7. right half sorted
            if nums[mid] < target && target <= nums[high] { low = mid + 1 }   // 8.
            else { high = mid - 1 }
        }
    }
    return -1                                                      // 9.
}
```

```csharp
public int SearchRotated(int[] nums, int target)
{
    int low = 0, high = nums.Length - 1;                           // 1.
    while (low <= high)                                            // 2.
    {
        int mid = low + (high - low) / 2;                          // 3.
        if (nums[mid] == target) return mid;                       // 4.
        if (nums[low] <= nums[mid])                                // 5. left half sorted
        {
            if (nums[low] <= target && target < nums[mid]) high = mid - 1;   // 6.
            else low = mid + 1;
        }
        else                                                       // 7. right half sorted
        {
            if (nums[mid] < target && target <= nums[high]) low = mid + 1;   // 8.
            else high = mid - 1;
        }
    }
    return -1;                                                     // 9.
}
```

### Step 7: Walk through

`nums = [4, 5, 6, 7, 0, 1, 2]`, `target = 0`

| low | high | mid (value) | Sorted half | Target in it? | Next |
|---|---|---|---|---|---|
| 0 | 6 | 3 (7) | left: 4…7 | 0 isn't in 4–7 | low = 4 |
| 4 | 6 | 5 (1) | left: 0…1 | 0 is in 0–1 | high = 4 |
| 4 | 4 | 4 (0) | | found | return `4` ✅ |

### Step 8: Complexity & pitfalls

- **Time O(log n)**, **space O(1)**.
- **Pitfall:** use `<=` in `nums[low] <= nums[mid]`. When `low == mid`, the "left half" is one item, which counts as sorted (Example 3 needs this).
- **Pitfall:** mixing up `<` and `<=` in the range checks. `nums[mid]` has already been checked, so it's excluded; the outer end (`nums[low]` or `nums[high]`) is included.

## Quick recap

- One half is always sorted; find out which by comparing its ends.
- If the target is inside the sorted half's range, go there; otherwise go the other way.
- Still O(log n), with the usual `low <= high` template.
