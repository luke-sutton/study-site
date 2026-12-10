---
difficulty: Easy
pattern: Frequency count
leetcode: 242
summary: Decide whether two words use exactly the same letters the same number of times.
---
# Valid Anagram

## The task

Two words are **anagrams** if they contain exactly the same letters, the same number of times, in any order. `"listen"` and `"silent"` are anagrams.

Write a function `isAnagram(s, t)` that returns `true` if `t` is an anagram of `s`.

- **Input:** `s` and `t`, two strings of lowercase letters `a`–`z`
- **Output:** `true` or `false`

## Examples

**Example 1**

```text
Input:  s = "anagram", t = "nagaram"
Output: true
```

Both have three `a`s, one `n`, one `g`, one `r` and one `m`.

**Example 2**

```text
Input:  s = "rat", t = "car"
Output: false
```

`t` has a `c`, which `s` doesn't have (and no `t`).

**Example 3**

```text
Input:  s = "a", t = "ab"
Output: false
```

Different lengths can never be anagrams.

## Solving it step by step

### Step 1: Understand

*"Do both strings have the same count of every letter?"*

### Step 2: Clarify

- Only lowercase `a`–`z`? Is it case-sensitive? *(Lowercase only, for this version.)*
- What about spaces, as in `"dormitory"` / `"dirty room"`? *(Not in this version.)*

### Step 3: Brute force

**Sort** both strings and compare them: anagrams sort to the same string. That's **O(n log n)**, which is a perfectly good first answer.

### Step 4: Spot the pattern

Anagrams have the **same letter counts**. Count the letters of `s` in a hash map, then go through `t` taking letters away. If a count ever drops below zero, `t` has a letter that `s` doesn't have enough of.

### Step 5: Pseudocode

```text
1. if the lengths differ: return false
2. counts = empty map (letter → count)
3. for each letter in s: add 1 to counts[letter]
4. for each letter in t:
5.     take 1 from counts[letter]
6.     if counts[letter] < 0: return false
7. return true
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function isAnagram(s, t) {
  if (s.length !== t.length) return false                     // 1.
  const counts = new Map()                                    // 2.
  for (const c of s) counts.set(c, (counts.get(c) ?? 0) + 1)  // 3.
  for (const c of t) {                                        // 4.
    const left = (counts.get(c) ?? 0) - 1                     // 5.
    if (left < 0) return false                                // 6.
    counts.set(c, left)
  }
  return true                                                 // 7.
}
```

```python
def is_anagram(s: str, t: str) -> bool:
    if len(s) != len(t):                     # 1.
        return False
    counts: dict[str, int] = {}              # 2.
    for c in s:                              # 3.
        counts[c] = counts.get(c, 0) + 1
    for c in t:                              # 4.
        counts[c] = counts.get(c, 0) - 1     # 5.
        if counts[c] < 0:                    # 6.
            return False
    return True                              # 7.
```

```swift
func isAnagram(_ s: String, _ t: String) -> Bool {
    guard s.count == t.count else { return false }   // 1.
    var counts: [Character: Int] = [:]               // 2.
    for c in s { counts[c, default: 0] += 1 }        // 3.
    for c in t {                                     // 4.
        let left = counts[c, default: 0] - 1         // 5.
        if left < 0 { return false }                 // 6.
        counts[c] = left
    }
    return true                                      // 7.
}
```

```csharp
public bool IsAnagram(string s, string t)
{
    if (s.Length != t.Length) return false;                       // 1.
    var counts = new Dictionary<char, int>();                     // 2.
    foreach (var c in s) counts[c] = counts.GetValueOrDefault(c) + 1;   // 3.
    foreach (var c in t)                                          // 4.
    {
        counts[c] = counts.GetValueOrDefault(c) - 1;              // 5.
        if (counts[c] < 0) return false;                          // 6.
    }
    return true;                                                  // 7.
}
```

### Step 7: Walk through

`s = "rat"`, `t = "car"`. The lengths match (3 and 3).

After counting `s`: `{r: 1, a: 1, t: 1}`.

| Letter of t | Count after taking 1 | Below zero? |
|---|---|---|
| c | `c: -1` | **yes** → return `false` ✅ |

### Step 8: Complexity & pitfalls

- **Time O(n)**. **Space O(1)** because there are at most 26 different letters (O(k) for k different characters in general).
- **Pitfall:** without the **length check**, `s = "ab"`, `t = "a"` would return `true`: every letter of `t` is found in `s`, and nothing notices the `b` left over.
- **Faster in practice:** a 26-slot array (`count[letter - 'a']`) instead of a map.
- **Built-in (mention it after):** Python `Counter(s) == Counter(t)`.

## Quick recap

- Anagram = same letter counts.
- Count up with `s`, count down with `t`; a negative count means "not an anagram".
- Check the lengths first.
