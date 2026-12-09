# Two Pointers

> **Remember:** Put one pointer at the **start** and one at the **end** (or two moving at different speeds) and move them towards each other based on a rule. On **sorted** data or palindromes this often replaces a nested loop: O(n²) → O(n) with O(1) extra space.

## Valid Palindrome

**Difficulty:** Easy · **Pattern:** Two pointers from both ends · **LeetCode 125**

#### 1. Understand

Is a string a palindrome after **lower-casing** and **ignoring non-alphanumeric characters**?

```text
"A man, a plan, a canal: Panama" → true
"race a car"                     → false
```

#### 2. Clarify

- Empty string? → `true`.
- Digits count as characters? *(Yes — alphanumeric.)*

#### 3. Brute force

Build a cleaned, lower-cased copy and compare it with its reverse → O(n) time but **O(n) extra space**.

#### 4. Spot the pattern

A palindrome compares the **first and last** characters, then moves inwards → two pointers, no copy needed.

#### 5. Pseudocode

```text
left = 0, right = last index
while left < right:
    move left forward while it points at a non-alphanumeric char
    move right backward while it points at a non-alphanumeric char
    if lowercase(s[left]) != lowercase(s[right]): return false
    left += 1, right -= 1
return true
```

#### 6. Code

```js
function isPalindrome(s) {
  const isAlnum = c => /[a-z0-9]/i.test(c)
  let left = 0
  let right = s.length - 1
  while (left < right) {
    while (left < right && !isAlnum(s[left])) left++
    while (left < right && !isAlnum(s[right])) right--
    if (s[left].toLowerCase() !== s[right].toLowerCase()) return false
    left++
    right--
  }
  return true
}
```

```python
def is_palindrome(s: str) -> bool:
    left, right = 0, len(s) - 1
    while left < right:
        while left < right and not s[left].isalnum():
            left += 1
        while left < right and not s[right].isalnum():
            right -= 1
        if s[left].lower() != s[right].lower():
            return False
        left += 1
        right -= 1
    return True
```

```swift
func isPalindrome(_ s: String) -> Bool {
    let chars = Array(s)                          // Array for O(1) integer indexing
    var left = 0, right = chars.count - 1
    while left < right {
        while left < right && !(chars[left].isLetter || chars[left].isNumber) { left += 1 }
        while left < right && !(chars[right].isLetter || chars[right].isNumber) { right -= 1 }
        if chars[left].lowercased() != chars[right].lowercased() { return false }
        left += 1
        right -= 1
    }
    return true
}
```

```csharp
public bool IsPalindrome(string s)
{
    int left = 0, right = s.Length - 1;
    while (left < right)
    {
        while (left < right && !char.IsLetterOrDigit(s[left])) left++;
        while (left < right && !char.IsLetterOrDigit(s[right])) right--;
        if (char.ToLower(s[left]) != char.ToLower(s[right])) return false;
        left++;
        right--;
    }
    return true;
}
```

#### 7. Walk through

`"race a car"` → compare `r`/`r` ✅, `a`/`a` ✅, `c`/`c` ✅, `e`/` `→skip→`a` ❌ → `false`.

#### 8. Complexity & pitfalls

- **Time O(n), space O(1)** (Swift's `Array(s)` uses O(n) because Swift strings can't be indexed by integer).
- Keep the `left < right` check **inside** the skipping loops, or a string of only punctuation runs off the end.

---

## Two Sum II (Sorted Input)

**Difficulty:** Medium · **Pattern:** Two pointers on sorted data · **LeetCode 167**

#### 1. Understand

The array is **sorted ascending**. Return the **1-based** indexes of two numbers that sum to `target`, using **O(1) extra space**.

```text
numbers = [2, 7, 11, 15], target = 9 → [1, 2]
```

#### 2. Clarify

- Exactly one solution? *(Yes.)* 1-based output? *(Yes — that's the LeetCode version.)*

#### 3. Brute force

Nested loops → O(n²). The hash-map Two Sum is O(n) but uses O(n) space.

#### 4. Spot the pattern

The array is **sorted**: if the current sum is too **small**, moving the left pointer right makes it bigger; too **big** → move the right pointer left.

#### 5. Pseudocode

```text
left = 0, right = last index
while left < right:
    sum = numbers[left] + numbers[right]
    if sum == target: return [left + 1, right + 1]
    if sum < target: left += 1
    else: right -= 1
```

#### 6. Code

```js
function twoSumSorted(numbers, target) {
  let left = 0
  let right = numbers.length - 1
  while (left < right) {
    const sum = numbers[left] + numbers[right]
    if (sum === target) return [left + 1, right + 1]
    if (sum < target) left++
    else right--
  }
  return []
}
```

```python
def two_sum_sorted(numbers: list[int], target: int) -> list[int]:
    left, right = 0, len(numbers) - 1
    while left < right:
        total = numbers[left] + numbers[right]
        if total == target:
            return [left + 1, right + 1]
        if total < target:
            left += 1
        else:
            right -= 1
    return []
```

```swift
func twoSumSorted(_ numbers: [Int], _ target: Int) -> [Int] {
    var left = 0, right = numbers.count - 1
    while left < right {
        let sum = numbers[left] + numbers[right]
        if sum == target { return [left + 1, right + 1] }
        if sum < target { left += 1 } else { right -= 1 }
    }
    return []
}
```

```csharp
public int[] TwoSumSorted(int[] numbers, int target)
{
    int left = 0, right = numbers.Length - 1;
    while (left < right)
    {
        int sum = numbers[left] + numbers[right];
        if (sum == target) return new[] { left + 1, right + 1 };
        if (sum < target) left++;
        else right--;
    }
    return Array.Empty<int>();
}
```

#### 7. Walk through

`[2, 7, 11, 15]`, target 9: `2 + 15 = 17` too big → right moves; `2 + 11 = 13` too big; `2 + 7 = 9` ✅ → `[1, 2]`.

#### 8. Complexity & pitfalls

- **Time O(n), space O(1).**
- Remember the **1-based** output if the problem asks for it.

---

## Container With Most Water

**Difficulty:** Medium · **Pattern:** Two pointers, greedy move · **LeetCode 11**

#### 1. Understand

`height[i]` is a vertical line at position `i`. Pick two lines that, with the x-axis, hold the **most water**. Area = `min(height[l], height[r]) × (r − l)`.

```text
[1, 8, 6, 2, 5, 4, 8, 3, 7] → 49   (lines at index 1 and 8: min(8, 7) × 7)
```

#### 2. Clarify

- At least two lines? *(Yes.)*

#### 3. Brute force

Try every pair → O(n²).

#### 4. Spot the pattern

Start with the **widest** container (both ends). The area is limited by the **shorter** line, so moving the taller one can never help — **move the shorter pointer** inwards.

#### 5. Pseudocode

```text
left = 0, right = last index, best = 0
while left < right:
    area = min(height[left], height[right]) * (right - left)
    best = max(best, area)
    if height[left] < height[right]: left += 1
    else: right -= 1
return best
```

#### 6. Code

```js
function maxArea(height) {
  let left = 0
  let right = height.length - 1
  let best = 0
  while (left < right) {
    const area = Math.min(height[left], height[right]) * (right - left)
    best = Math.max(best, area)
    if (height[left] < height[right]) left++
    else right--
  }
  return best
}
```

```python
def max_area(height: list[int]) -> int:
    left, right, best = 0, len(height) - 1, 0
    while left < right:
        area = min(height[left], height[right]) * (right - left)
        best = max(best, area)
        if height[left] < height[right]:
            left += 1
        else:
            right -= 1
    return best
```

```swift
func maxArea(_ height: [Int]) -> Int {
    var left = 0, right = height.count - 1, best = 0
    while left < right {
        let area = min(height[left], height[right]) * (right - left)
        best = max(best, area)
        if height[left] < height[right] { left += 1 } else { right -= 1 }
    }
    return best
}
```

```csharp
public int MaxArea(int[] height)
{
    int left = 0, right = height.Length - 1, best = 0;
    while (left < right)
    {
        int area = Math.Min(height[left], height[right]) * (right - left);
        best = Math.Max(best, area);
        if (height[left] < height[right]) left++;
        else right--;
    }
    return best;
}
```

#### 7. Walk through

`[1, 8, 6, 2, 5, 4, 8, 3, 7]`: `l=0 (1), r=8 (7)` → area 8; 1 is shorter → `l=1`. `l=1 (8), r=8 (7)` → `7 × 7 = 49` ✅; 7 is shorter → `r=7`… no later area beats 49.

#### 8. Complexity & pitfalls

- **Time O(n), space O(1).**
- Be ready to **explain why** moving the shorter line is safe — interviewers often ask.

## Quick recap

- Opposite-end pointers for palindromes and sorted pair sums.
- Move the pointer that can **improve** the answer.
- O(n) time, O(1) space is the usual win.
