# Binary Search

> **Remember:** If the data is **sorted** (or the answer space is ordered), check the **middle** and throw away the half that can't contain the answer. Each step halves the work → **O(log n)**. Most bugs are in the loop condition and the `mid ± 1` updates.

## Binary Search

**Difficulty:** Easy · **Pattern:** Classic binary search · **LeetCode 704**

#### 1. Understand

Find `target` in a **sorted** array; return its index or `-1`.

```text
nums = [-1, 0, 3, 5, 9, 12], target = 9 → 4
nums = [-1, 0, 3, 5, 9, 12], target = 2 → -1
```

#### 2. Clarify

- Sorted ascending, no duplicates? *(Yes.)*

#### 3. Brute force

Linear scan → O(n).

#### 4. Spot the pattern

Sorted → compare with the middle and halve the range.

#### 5. Pseudocode

```text
low = 0, high = last index
while low <= high:
    mid = low + (high - low) / 2      (integer division)
    if nums[mid] == target: return mid
    if nums[mid] < target: low = mid + 1
    else: high = mid - 1
return -1
```

#### 6. Code

```js
function search(nums, target) {
  let low = 0
  let high = nums.length - 1
  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2)
    if (nums[mid] === target) return mid
    if (nums[mid] < target) low = mid + 1
    else high = mid - 1
  }
  return -1
}
```

```python
def search(nums: list[int], target: int) -> int:
    low, high = 0, len(nums) - 1
    while low <= high:
        mid = (low + high) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1
```

```swift
func search(_ nums: [Int], _ target: Int) -> Int {
    var low = 0, high = nums.count - 1
    while low <= high {
        let mid = low + (high - low) / 2
        if nums[mid] == target { return mid }
        if nums[mid] < target { low = mid + 1 } else { high = mid - 1 }
    }
    return -1
}
```

```csharp
public int Search(int[] nums, int target)
{
    int low = 0, high = nums.Length - 1;
    while (low <= high)
    {
        int mid = low + (high - low) / 2;
        if (nums[mid] == target) return mid;
        if (nums[mid] < target) low = mid + 1;
        else high = mid - 1;
    }
    return -1;
}
```

#### 7. Walk through

Target 9: `low=0, high=5` → mid 2 (3) < 9 → `low=3`; mid 4 (9) ✅ → return 4.

#### 8. Complexity & pitfalls

- **Time O(log n), space O(1).**
- `low + (high - low) / 2` avoids integer **overflow** from `low + high` in languages with fixed-size ints (C#, Swift, Java).
- `while low <= high` (not `<`) so a one-element range is still checked.

---

## Search in Rotated Sorted Array

**Difficulty:** Medium · **Pattern:** Modified binary search · **LeetCode 33**

#### 1. Understand

A sorted array (no duplicates) was **rotated** at an unknown pivot, e.g. `[0,1,2,4,5,6,7]` → `[4,5,6,7,0,1,2]`. Find `target` in **O(log n)**.

```text
nums = [4, 5, 6, 7, 0, 1, 2], target = 0 → 4
nums = [4, 5, 6, 7, 0, 1, 2], target = 3 → -1
```

#### 2. Clarify

- No duplicates? *(Yes — duplicates make it harder.)*

#### 3. Brute force

Linear scan → O(n).

#### 4. Spot the pattern

Split at `mid`: **at least one half is always properly sorted**. Check whether the target lies inside the sorted half's range; if so search there, otherwise search the other half.

#### 5. Pseudocode

```text
low = 0, high = last index
while low <= high:
    mid = middle
    if nums[mid] == target: return mid
    if nums[low] <= nums[mid]:                 # left half is sorted
        if nums[low] <= target < nums[mid]: high = mid - 1
        else: low = mid + 1
    else:                                      # right half is sorted
        if nums[mid] < target <= nums[high]: low = mid + 1
        else: high = mid - 1
return -1
```

#### 6. Code

```js
function searchRotated(nums, target) {
  let low = 0
  let high = nums.length - 1
  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2)
    if (nums[mid] === target) return mid
    if (nums[low] <= nums[mid]) {
      if (nums[low] <= target && target < nums[mid]) high = mid - 1
      else low = mid + 1
    } else {
      if (nums[mid] < target && target <= nums[high]) low = mid + 1
      else high = mid - 1
    }
  }
  return -1
}
```

```python
def search_rotated(nums: list[int], target: int) -> int:
    low, high = 0, len(nums) - 1
    while low <= high:
        mid = (low + high) // 2
        if nums[mid] == target:
            return mid
        if nums[low] <= nums[mid]:
            if nums[low] <= target < nums[mid]:
                high = mid - 1
            else:
                low = mid + 1
        else:
            if nums[mid] < target <= nums[high]:
                low = mid + 1
            else:
                high = mid - 1
    return -1
```

```swift
func searchRotated(_ nums: [Int], _ target: Int) -> Int {
    var low = 0, high = nums.count - 1
    while low <= high {
        let mid = low + (high - low) / 2
        if nums[mid] == target { return mid }
        if nums[low] <= nums[mid] {
            if nums[low] <= target && target < nums[mid] { high = mid - 1 } else { low = mid + 1 }
        } else {
            if nums[mid] < target && target <= nums[high] { low = mid + 1 } else { high = mid - 1 }
        }
    }
    return -1
}
```

```csharp
public int SearchRotated(int[] nums, int target)
{
    int low = 0, high = nums.Length - 1;
    while (low <= high)
    {
        int mid = low + (high - low) / 2;
        if (nums[mid] == target) return mid;
        if (nums[low] <= nums[mid])
        {
            if (nums[low] <= target && target < nums[mid]) high = mid - 1;
            else low = mid + 1;
        }
        else
        {
            if (nums[mid] < target && target <= nums[high]) low = mid + 1;
            else high = mid - 1;
        }
    }
    return -1;
}
```

#### 7. Walk through

`[4,5,6,7,0,1,2]`, target 0: mid 3 (7). Left `[4..7]` is sorted, 0 isn't in 4–7 → `low = 4`. Now `[0,1,2]`: mid 5 (1). Left `[0..1]` sorted, 0 is in range → `high = 4`. mid 4 (0) ✅.

#### 8. Complexity & pitfalls

- **Time O(log n), space O(1).**
- Use `<=` in `nums[low] <= nums[mid]` — when `low == mid` the "left half" is a single sorted element.

## Binary search on the answer

Binary search also works when the input isn't an array: "find the **smallest speed** that finishes in time", "**minimum capacity** to ship in D days". If "does value X work?" is **true for everything above some threshold**, binary search over X.

## Quick recap

- Sorted → binary search, O(log n).
- `while low <= high`, `mid = low + (high - low) / 2`, update with `mid ± 1`.
- Rotated arrays: one half is always sorted — decide which side the target is on.
