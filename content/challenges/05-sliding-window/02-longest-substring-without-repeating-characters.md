---
difficulty: Medium
pattern: Sliding window + hash map
leetcode: 3
summary: Find the length of the longest run of characters in a string that contains no repeated character.
---
# Longest Substring Without Repeating Characters

## The task

Write a function `lengthOfLongestSubstring(s)` that returns the **length** of the longest **substring** of `s` in which **no character appears twice**.

A substring is a **contiguous** run of characters: in `"abcde"`, `"bcd"` is a substring but `"ace"` isn't (it skips characters).

- **Input:** `s`, a string (it may be empty, and may contain letters, digits, symbols and spaces)
- **Output:** the length of the longest substring with all-different characters

## Examples

**Example 1**

```text
Input:  s = "abcabcbb"
Output: 3
```

`"abc"` has no repeats and length 3. Any 4-character run, like `"abca"`, repeats a letter.

**Example 2**

```text
Input:  s = "bbbbb"
Output: 1
```

The best is a single `"b"`.

**Example 3**

```text
Input:  s = "pwwkew"
Output: 3
```

`"wke"` has length 3. `"pwke"` doesn't count: it isn't contiguous (it skips the second `w`).

**Example 4**

```text
Input:  s = ""
Output: 0
```

## Solving it step by step

### Step 1: Understand

*"Find the longest stretch of the string where every character is different, and return how long it is."*

### Step 2: Clarify

- Substring means contiguous, not "any letters in order"? *(Yes.)*
- Empty string? *(Return 0.)*
- Is it case-sensitive, so `"a"` and `"A"` are different? *(Yes.)*

### Step 3: Brute force

Check every start and end position, and test each substring for repeats → O(n³), or O(n²) if you grow each substring with a set.

### Step 4: Spot the pattern

"Longest **contiguous** run that follows a rule" → **sliding window**. Grow the window with `right`. When the new character is already inside the window, the window must start **after** its previous position, so move `left` there. A hash map from character to its **last position** tells you where to jump.

### Step 5: Pseudocode

```text
1. lastSeen = empty map (character → last index), left = 0, best = 0
2. for right from 0 to the last index:
3.     c = s[right]
4.     if c is in lastSeen and lastSeen[c] >= left:
5.         left = lastSeen[c] + 1           (jump past the earlier copy)
6.     lastSeen[c] = right
7.     best = the larger of best and the window length (right − left + 1)
8. return best
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function lengthOfLongestSubstring(s) {
  const lastSeen = new Map()                                   // 1.
  let left = 0
  let best = 0
  for (let right = 0; right < s.length; right++) {             // 2.
    const c = s[right]                                         // 3.
    if (lastSeen.has(c) && lastSeen.get(c) >= left) {          // 4. a repeat inside the window
      left = lastSeen.get(c) + 1                               // 5.
    }
    lastSeen.set(c, right)                                     // 6.
    best = Math.max(best, right - left + 1)                    // 7.
  }
  return best                                                  // 8.
}
```

```python
def length_of_longest_substring(s: str) -> int:
    last_seen: dict[str, int] = {}                       # 1.
    left = best = 0
    for right, c in enumerate(s):                        # 2. and 3.
        if c in last_seen and last_seen[c] >= left:      # 4. a repeat inside the window
            left = last_seen[c] + 1                      # 5.
        last_seen[c] = right                             # 6.
        best = max(best, right - left + 1)               # 7.
    return best                                          # 8.
```

```swift
func lengthOfLongestSubstring(_ s: String) -> Int {
    var lastSeen: [Character: Int] = [:]                     // 1.
    var left = 0, best = 0
    for (right, c) in s.enumerated() {                       // 2. and 3.
        if let previous = lastSeen[c], previous >= left {    // 4. a repeat inside the window
            left = previous + 1                              // 5.
        }
        lastSeen[c] = right                                  // 6.
        best = max(best, right - left + 1)                   // 7.
    }
    return best                                              // 8.
}
```

```csharp
public int LengthOfLongestSubstring(string s)
{
    var lastSeen = new Dictionary<char, int>();                          // 1.
    int left = 0, best = 0;
    for (int right = 0; right < s.Length; right++)                       // 2.
    {
        char c = s[right];                                               // 3.
        if (lastSeen.TryGetValue(c, out int previous) && previous >= left)   // 4.
            left = previous + 1;                                         // 5.
        lastSeen[c] = right;                                             // 6.
        best = Math.Max(best, right - left + 1);                         // 7.
    }
    return best;                                                         // 8.
}
```

### Step 7: Walk through

`s = "abcabcbb"`

| right | c | Repeat in window? | left | Window | best |
|---|---|---|---|---|---|
| 0 | a | no | 0 | `a` | 1 |
| 1 | b | no | 0 | `ab` | 2 |
| 2 | c | no | 0 | `abc` | **3** |
| 3 | a | yes, at 0 | 1 | `bca` | 3 |
| 4 | b | yes, at 1 | 2 | `cab` | 3 |
| 5 | c | yes, at 2 | 3 | `abc` | 3 |
| 6 | b | yes, at 4 | 5 | `cb` | 3 |
| 7 | b | yes, at 6 | 7 | `b` | 3 |

Return `3` ✅.

### Step 8: Complexity & pitfalls

- **Time O(n)**: `right` visits each character once and `left` only moves forwards. **Space O(k)** for k different characters.
- **Pitfall:** leaving out the `>= left` check. In `"abba"`, when `right` reaches the last `a`, its earlier copy (index 0) is **outside** the window (`left` is already 2). Without the check, `left` would jump **backwards** to 1 and the answer would be wrong.

## Quick recap

- Contiguous + longest + rule → sliding window.
- Remember each character's last index to know where `left` should jump.
- Only jump forwards: ignore copies that are already outside the window.
