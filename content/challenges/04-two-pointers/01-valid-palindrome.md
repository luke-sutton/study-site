---
difficulty: Easy
pattern: Two pointers from both ends
leetcode: 125
summary: Decide whether a sentence reads the same forwards and backwards, ignoring case, spaces and punctuation.
---
# Valid Palindrome

## The task

A **palindrome** reads the same forwards and backwards, like `"racecar"`. Write a function `isPalindrome(s)` that returns `true` if `s` is a palindrome once you:

- treat uppercase and lowercase as the same (`A` = `a`), and
- **ignore** everything that isn't a letter or a digit (spaces, commas, colons…).

- **Input:** `s`, a string (it may be empty)
- **Output:** `true` or `false`

## Examples

**Example 1**

```text
Input:  s = "A man, a plan, a canal: Panama"
Output: true
```

Keeping only letters and digits, in lowercase, gives `"amanaplanacanalpanama"`, which is the same backwards.

**Example 2**

```text
Input:  s = "race a car"
Output: false
```

Cleaned up, it's `"raceacar"`. Backwards that's `"racaecar"`: different.

**Example 3**

```text
Input:  s = " "
Output: true
```

With the space ignored, nothing is left, and an empty string counts as a palindrome.

## Solving it step by step

### Step 1: Understand

*"Skipping anything that isn't a letter or digit, and ignoring case, does the first character match the last, the second match the second-to-last, and so on?"*

### Step 2: Clarify

- Do digits count? *(Yes: letters and digits both count.)*
- Empty string, or only punctuation? *(`true`.)*

### Step 3: Brute force

Build a cleaned, lowercase copy of the string, then compare it with its reverse. That's O(n) time but uses **O(n) extra space** for the copies.

### Step 4: Spot the pattern

A palindrome check compares **the two ends** and moves inwards, so use **two pointers**, one at each end. Skip over characters that don't count as you go, and you never need a cleaned copy.

### Step 5: Pseudocode

```text
1. left = 0, right = last index
2. while left < right:
3.     move left forward past anything that isn't a letter or digit
4.     move right backward past anything that isn't a letter or digit
5.     if lowercase(s[left]) != lowercase(s[right]): return false
6.     move left forward one, right back one
7. return true
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function isPalindrome(s) {
  const isAlnum = (c) => /[a-z0-9]/i.test(c)
  let left = 0                                                   // 1.
  let right = s.length - 1
  while (left < right) {                                         // 2.
    while (left < right && !isAlnum(s[left])) left++             // 3.
    while (left < right && !isAlnum(s[right])) right--           // 4.
    if (s[left].toLowerCase() !== s[right].toLowerCase()) return false   // 5.
    left++                                                       // 6.
    right--
  }
  return true                                                    // 7.
}
```

```python
def is_palindrome(s: str) -> bool:
    left, right = 0, len(s) - 1                              # 1.
    while left < right:                                      # 2.
        while left < right and not s[left].isalnum():        # 3.
            left += 1
        while left < right and not s[right].isalnum():       # 4.
            right -= 1
        if s[left].lower() != s[right].lower():              # 5.
            return False
        left += 1                                            # 6.
        right -= 1
    return True                                              # 7.
```

```swift
func isPalindrome(_ s: String) -> Bool {
    let chars = Array(s)                     // an Array lets us use whole-number indexes
    let isAlnum = { (c: Character) in c.isLetter || c.isNumber }
    var left = 0, right = chars.count - 1                                    // 1.
    while left < right {                                                     // 2.
        while left < right && !isAlnum(chars[left]) { left += 1 }            // 3.
        while left < right && !isAlnum(chars[right]) { right -= 1 }          // 4.
        if chars[left].lowercased() != chars[right].lowercased() { return false }   // 5.
        left += 1                                                            // 6.
        right -= 1
    }
    return true                                                              // 7.
}
```

```csharp
public bool IsPalindrome(string s)
{
    int left = 0, right = s.Length - 1;                                  // 1.
    while (left < right)                                                 // 2.
    {
        while (left < right && !char.IsLetterOrDigit(s[left])) left++;   // 3.
        while (left < right && !char.IsLetterOrDigit(s[right])) right--; // 4.
        if (char.ToLower(s[left]) != char.ToLower(s[right])) return false;   // 5.
        left++;                                                          // 6.
        right--;
    }
    return true;                                                         // 7.
}
```

### Step 7: Walk through

`s = "race a car"` (indexes 0–9; index 4 and 6 are spaces)

| left | right | Compare | Result |
|---|---|---|---|
| 0 `r` | 9 `r` | r = r | ✅ move in |
| 1 `a` | 8 `a` | a = a | ✅ move in |
| 2 `c` | 7 `c` | c = c | ✅ move in |
| 3 `e` | 6 is a space → skip to 5 `a` | e ≠ a | ❌ return `false` |

### Step 8: Complexity & pitfalls

- **Time O(n)**: each pointer moves across the string at most once. **Space O(1)** (Swift's `Array(s)` uses O(n), because Swift strings can't be indexed by whole numbers).
- **Pitfall:** keep `left < right` **inside** the skipping loops too. Without it, a string of only punctuation runs off the end.
- **Pitfall:** forgetting digits count, so `"1a1"` must be `true`.

## Quick recap

- Compare from both ends, moving inwards.
- Skip characters that don't count, inside the same loop.
- O(n) time with no cleaned-up copy.
