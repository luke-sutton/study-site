---
difficulty: Medium
pattern: Two pointers, greedy move
leetcode: 11
summary: Pick two vertical lines that, together with the ground, hold the most water.
---
# Container With Most Water

## The task

You're given a list `height`. Each number is a **vertical line** standing at that position: line `i` is `height[i]` tall. Choose **two lines**; together with the ground they form a container. Write a function `maxArea(height)` that returns the **most water** any container can hold.

The water level can only reach the **shorter** of the two lines, so for lines at positions `left` and `right`:

```text
water = min(height[left], height[right]) × (right − left)
           ↑ how high it can fill          ↑ how wide it is
```

- **Input:** `height`, a list of at least 2 non-negative integers
- **Output:** the largest amount of water, as an integer

## Examples

**Example 1**

```text
Input:  height = [1, 8, 6, 2, 5, 4, 8, 3, 7]
Output: 49
```

Use the lines at positions 1 (height 8) and 8 (height 7). The water reaches the shorter line, 7, and the width is `8 − 1 = 7`, so `7 × 7 = 49`.

```text
8     █              █
7     █  ~  ~  ~  ~  █  ~  █
6     █  █  ~  ~  ~  █  ~  █
5     █  █  ~  █  ~  █  ~  █
4     █  █  ~  █  █  █  ~  █
3     █  █  ~  █  █  █  █  █
2     █  █  █  █  █  █  █  █
1  █  █  █  █  █  █  █  █  █
   0  1  2  3  4  5  6  7  8
```

The `~` shows the water held between lines 1 and 8. The lines in between don't block the water: only the two chosen lines matter.

**Example 2**

```text
Input:  height = [1, 1]
Output: 1
```

Height 1, width 1.

**Example 3**

```text
Input:  height = [4, 3, 2, 1, 4]
Output: 16
```

The two outer lines are both 4 tall and 4 apart: `4 × 4 = 16`.

## Solving it step by step

### Step 1: Understand

*"Pick two lines. The area is the shorter line's height times the distance between them. Find the biggest area."*

### Step 2: Clarify

- Are there always at least two lines? *(Yes.)*
- Can lines in between get in the way? *(No: only the two chosen lines matter.)*

### Step 3: Brute force

Try every pair of lines and keep the biggest area → **O(n²)**.

### Step 4: Spot the pattern

Start with the **widest** container: the first and last lines. To find anything bigger, you have to give up width, so you need a taller line. The area is limited by the **shorter** line, so moving the **taller** one inwards can never help (the height stays capped and the width shrinks). So always **move the shorter line inwards**.

### Step 5: Pseudocode

```text
1. left = 0, right = last index, best = 0
2. while left < right:
3.     area = min(height[left], height[right]) × (right − left)
4.     best = the larger of best and area
5.     if height[left] < height[right]: move left forward one
6.     else: move right back one
7. return best
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function maxArea(height) {
  let left = 0                                                          // 1.
  let right = height.length - 1
  let best = 0
  while (left < right) {                                                // 2.
    const area = Math.min(height[left], height[right]) * (right - left) // 3.
    best = Math.max(best, area)                                         // 4.
    if (height[left] < height[right]) left++                            // 5. move the shorter line
    else right--                                                        // 6.
  }
  return best                                                           // 7.
}
```

```python
def max_area(height: list[int]) -> int:
    left, right, best = 0, len(height) - 1, 0                     # 1.
    while left < right:                                           # 2.
        area = min(height[left], height[right]) * (right - left)  # 3.
        best = max(best, area)                                    # 4.
        if height[left] < height[right]:                          # 5. move the shorter line
            left += 1
        else:                                                     # 6.
            right -= 1
    return best                                                   # 7.
```

```swift
func maxArea(_ height: [Int]) -> Int {
    var left = 0, right = height.count - 1, best = 0                 // 1.
    while left < right {                                             // 2.
        let area = min(height[left], height[right]) * (right - left) // 3.
        best = max(best, area)                                       // 4.
        if height[left] < height[right] { left += 1 }                // 5. move the shorter line
        else { right -= 1 }                                          // 6.
    }
    return best                                                      // 7.
}
```

```csharp
public int MaxArea(int[] height)
{
    int left = 0, right = height.Length - 1, best = 0;                   // 1.
    while (left < right)                                                 // 2.
    {
        int area = Math.Min(height[left], height[right]) * (right - left);   // 3.
        best = Math.Max(best, area);                                     // 4.
        if (height[left] < height[right]) left++;                        // 5. move the shorter line
        else right--;                                                    // 6.
    }
    return best;                                                         // 7.
}
```

### Step 7: Walk through

`height = [1, 8, 6, 2, 5, 4, 8, 3, 7]`

| left (h) | right (h) | area | best | Move |
|---|---|---|---|---|
| 0 (1) | 8 (7) | 1 × 8 = 8 | 8 | left is shorter → left → |
| 1 (8) | 8 (7) | 7 × 7 = 49 | **49** | right is shorter → right ← |
| 1 (8) | 7 (3) | 3 × 6 = 18 | 49 | right ← |
| 1 (8) | 6 (8) | 8 × 5 = 40 | 49 | equal → right ← |
| … | … | smaller | 49 | |

Return `49` ✅.

### Step 8: Complexity & pitfalls

- **Time O(n)**, **space O(1)**.
- **Pitfall:** using the taller line's height in the area. Water spills over the shorter side.
- **Be ready to explain** why moving the shorter line is safe: every container that keeps the shorter line and a closer partner is narrower and no taller, so none of them can beat the one you just measured.

## Quick recap

- Area = shorter height × width.
- Start wide; always move the shorter line inwards.
- O(n) instead of checking every pair.
