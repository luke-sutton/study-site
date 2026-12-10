---
difficulty: Easy
pattern: Hash set
leetcode: 217
summary: Decide whether any number appears more than once in a list.
---
# Contains Duplicate

## The task

Write a function `containsDuplicate(nums)` that returns `true` if **any value appears at least twice** in the list, and `false` if every value is different.

- **Input:** `nums`, a list of integers (it may be empty)
- **Output:** `true` or `false`

## Examples

**Example 1**

```text
Input:  nums = [1, 2, 3, 1]
Output: true
```

`1` appears twice.

**Example 2**

```text
Input:  nums = [1, 2, 3, 4]
Output: false
```

Every value is different.

**Example 3**

```text
Input:  nums = []
Output: false
```

An empty list has no duplicates.

## Solving it step by step

### Step 1: Understand

*"Is there any number I see a second time?"*

### Step 2: Clarify

- Empty list? *(Return `false`.)*
- Can I change the list, for example by sorting it? *(Ask: it affects which solution you can use.)*

### Step 3: Brute force

Compare every pair → **O(n²)**. Or **sort** the list and compare neighbours, because duplicates end up next to each other → O(n log n) time.

### Step 4: Spot the pattern

"Have I seen this before?" is exactly what a **hash set** answers, in O(1). Walk through the list once, adding each number to a set; if it's already there, you've found a duplicate.

### Step 5: Pseudocode

```text
1. seen = empty set
2. for each number n in nums:
3.     if n is in seen: return true
4.     add n to seen
5. return false
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function containsDuplicate(nums) {
  const seen = new Set()           // 1.
  for (const n of nums) {          // 2.
    if (seen.has(n)) return true   // 3.
    seen.add(n)                    // 4.
  }
  return false                     // 5.
}
```

```python
def contains_duplicate(nums: list[int]) -> bool:
    seen: set[int] = set()           # 1.
    for n in nums:                   # 2.
        if n in seen:                # 3.
            return True
        seen.add(n)                  # 4.
    return False                     # 5.
```

```swift
func containsDuplicate(_ nums: [Int]) -> Bool {
    var seen = Set<Int>()                // 1.
    for n in nums {                      // 2.
        if seen.contains(n) { return true }  // 3.
        seen.insert(n)                   // 4.
    }
    return false                         // 5.
}
```

```csharp
public bool ContainsDuplicate(int[] nums)
{
    var seen = new HashSet<int>();       // 1.
    foreach (var n in nums)              // 2.
    {
        if (seen.Contains(n)) return true;   // 3.
        seen.Add(n);                     // 4.
    }
    return false;                        // 5.
}
```

### Step 7: Walk through

`nums = [1, 2, 3, 1]`

| n | In seen? | seen after |
|---|---|---|
| 1 | no | `{1}` |
| 2 | no | `{1, 2}` |
| 3 | no | `{1, 2, 3}` |
| 1 | **yes** → return `true` ✅ | |

### Step 8: Complexity & pitfalls

- **Time O(n), space O(n)** for the set.
- **Trade-off to mention:** sorting first uses O(n log n) time but no extra set. Which is better depends on whether memory or speed matters more.
- **Shortcuts:** in Swift and C#, `insert` / `Add` already tell you whether the value was new, so steps 3 and 4 can be one line. A one-line version is "is the set smaller than the list?": JS `new Set(nums).size !== nums.length`, Python `len(set(nums)) != len(nums)`. It's neat, but it can't stop early when it finds a duplicate.

## Quick recap

- "Seen it before?" → hash set.
- Return as soon as you find the first duplicate.
- Sorting is the low-memory alternative: O(n log n).
