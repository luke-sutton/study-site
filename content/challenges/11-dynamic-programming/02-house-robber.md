---
difficulty: Medium
pattern: 1-D DP with a choice
leetcode: 198
summary: Choose which houses on a street to rob for the most money, without ever robbing two next-door houses.
---
# House Robber

## The task

Houses stand in a row, and `nums[i]` is the amount of money in house `i`. You can rob any houses you like, **except** that you can never rob **two houses next to each other** (the alarms are linked).

Write a function `rob(nums)` that returns the **most money** you can take.

- **Input:** `nums`, a list of non-negative integers (it may be empty)
- **Output:** the largest total you can rob

## Examples

**Example 1**

```text
Input:  nums = [1, 2, 3, 1]
Output: 4
```

Rob house 0 (1) and house 2 (3): `1 + 3 = 4`.

**Example 2**

```text
Input:  nums = [2, 7, 9, 3, 1]
Output: 12
```

Rob houses 0, 2 and 4: `2 + 9 + 1 = 12`.

**Example 3**

```text
Input:  nums = [2, 1, 1, 2]
Output: 4
```

Rob the two end houses: `2 + 2 = 4`. Just taking every other house (`2 + 1`) isn't always best.

## Solving it step by step

### Step 1: Understand

*"Pick houses with no two neighbours, to get the biggest total."*

### Step 2: Clarify

- Empty street? *(Return 0.)*
- Can amounts be negative? *(No.)*

### Step 3: Brute force

Try every allowed set of houses → **O(2ⁿ)**. Greedy ideas such as "every other house" or "always take the richest" fail (Example 3).

### Step 4: Spot the pattern

Walk along the street. At each house there are two choices:

- **Rob it:** add its money to the best total from **two houses back** (the house next door must be skipped).
- **Skip it:** keep the best total from **one house back**.

Take whichever is bigger:

```text
best(i) = max(best(i − 1), best(i − 2) + nums[i])
            skip this one    rob this one
```

Each answer only needs the previous two, so two variables are enough.

### Step 5: Pseudocode

```text
1. twoBack = 0      (best total up to two houses ago)
   oneBack = 0      (best total up to the previous house)
2. for each amount in nums:
3.     current = the larger of oneBack (skip) and twoBack + amount (rob)
4.     twoBack = oneBack, oneBack = current       (slide forward one house)
5. return oneBack
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function rob(nums) {
  let twoBack = 0                                      // 1.
  let oneBack = 0
  for (const amount of nums) {                         // 2.
    const current = Math.max(oneBack, twoBack + amount)   // 3.
    twoBack = oneBack                                  // 4.
    oneBack = current
  }
  return oneBack                                       // 5.
}
```

```python
def rob(nums: list[int]) -> int:
    two_back = one_back = 0                            # 1.
    for amount in nums:                                # 2.
        current = max(one_back, two_back + amount)     # 3.
        two_back, one_back = one_back, current         # 4.
    return one_back                                    # 5.
```

```swift
func rob(_ nums: [Int]) -> Int {
    var twoBack = 0, oneBack = 0                       // 1.
    for amount in nums {                               // 2.
        let current = max(oneBack, twoBack + amount)   // 3.
        twoBack = oneBack                              // 4.
        oneBack = current
    }
    return oneBack                                     // 5.
}
```

```csharp
public int Rob(int[] nums)
{
    int twoBack = 0, oneBack = 0;                          // 1.
    foreach (var amount in nums)                           // 2.
    {
        int current = Math.Max(oneBack, twoBack + amount); // 3.
        twoBack = oneBack;                                 // 4.
        oneBack = current;
    }
    return oneBack;                                        // 5.
}
```

### Step 7: Walk through

`nums = [2, 7, 9, 3, 1]`

| House | amount | Rob it: twoBack + amount | Skip it: oneBack | best so far |
|---|---|---|---|---|
| 0 | 2 | 0 + 2 = 2 | 0 | 2 |
| 1 | 7 | 0 + 7 = 7 | 2 | 7 |
| 2 | 9 | 2 + 9 = 11 | 7 | 11 |
| 3 | 3 | 7 + 3 = 10 | 11 | 11 |
| 4 | 1 | 11 + 1 = 12 | 11 | **12** |

Return `12` ✅.

### Step 8: Complexity & pitfalls

- **Time O(n)**, **space O(1)**.
- **Pitfall:** greedy shortcuts. Example 3 breaks "every other house".
- **Pitfall:** off-by-one errors with an array `dp`. Two variables starting at 0 avoid special cases for the first two houses.
- **Follow-up:** houses in a **circle**, so the first and last are neighbours (LeetCode 213). Run the same thing twice, once without the first house and once without the last, and take the bigger answer.

## Quick recap

- At each house: rob it (two back + this) or skip it (one back).
- `best(i) = max(best(i − 1), best(i − 2) + nums[i])`.
- Two variables, O(1) space.
