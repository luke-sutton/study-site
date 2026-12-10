---
difficulty: Easy
pattern: Hash map counting
summary: Find the character that appears most often in a string, returning the first one to reach the top count if there's a tie.
---
# Character Frequency

## The task

Write a function `mostCommonChar(s)` that returns the character that appears **most often** in the string `s`.

- **Input:** `s`, a string (it may be empty)
- **Output:** the most common character, or `null` / `None` / `nil` if `s` is empty
- **Rules:** if two characters tie, return the one that **reached the top count first** while reading left to right. Spaces and case are counted as they are (`"A"` and `"a"` are different).

## Examples

**Example 1**

```text
Input:  s = "banana"
Output: "a"
```

`a` appears 3 times, `n` twice and `b` once.

**Example 2**

```text
Input:  s = "programming"
Output: "r"
```

`r`, `g` and `m` each appear twice. Reading left to right, `r` gets its second appearance first (at index 4), so `r` wins the tie.

**Example 3**

```text
Input:  s = ""
Output: null
```

## Solving it step by step

### Step 1: Understand

*"Count how many times each character appears, and return the one with the biggest count. Ties go to whichever got there first."*

### Step 2: Clarify

- How should ties be broken? *(First to reach the highest count. Always ask: there's no single right answer.)*
- Should uppercase and lowercase count as the same letter? Ignore spaces? *(No and no, for this version.)*
- What if the string is empty? *(Return null.)*

### Step 3: Brute force

For each character, count how many times it appears by scanning the whole string again → **O(n²)**.

### Step 4: Spot the pattern

"How many times have I seen this?" is a **lookup**, so use a **hash map** from character to count. Keep track of the best character **as you go**, so one pass is enough. Updating the best only when a count goes **strictly higher** gives the "first to reach it" tie rule for free.

### Step 5: Pseudocode

```text
1. counts = empty map (character → count)
2. best = none, bestCount = 0
3. for each character c in s:
4.     add 1 to counts[c]
5.     if counts[c] > bestCount:
6.         best = c, bestCount = counts[c]
7. return best
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function mostCommonChar(s) {
  const counts = new Map()                     // 1.
  let best = null                              // 2.
  let bestCount = 0
  for (const c of s) {                         // 3.
    const count = (counts.get(c) ?? 0) + 1     // 4.
    counts.set(c, count)
    if (count > bestCount) {                   // 5. strictly greater keeps the earlier winner on a tie
      best = c                                 // 6.
      bestCount = count
    }
  }
  return best                                  // 7.
}
```

```python
def most_common_char(s: str) -> str | None:
    counts: dict[str, int] = {}                # 1.
    best, best_count = None, 0                 # 2.
    for c in s:                                # 3.
        counts[c] = counts.get(c, 0) + 1       # 4.
        if counts[c] > best_count:             # 5.
            best, best_count = c, counts[c]    # 6.
    return best                                # 7.
```

```swift
func mostCommonChar(_ s: String) -> Character? {
    var counts: [Character: Int] = [:]         // 1.
    var best: Character? = nil                 // 2.
    var bestCount = 0
    for c in s {                               // 3.
        let count = counts[c, default: 0] + 1  // 4.
        counts[c] = count
        if count > bestCount {                 // 5.
            best = c                           // 6.
            bestCount = count
        }
    }
    return best                                // 7.
}
```

```csharp
public char? MostCommonChar(string s)
{
    var counts = new Dictionary<char, int>();      // 1.
    char? best = null;                             // 2.
    int bestCount = 0;
    foreach (var c in s)                           // 3.
    {
        int count = counts.GetValueOrDefault(c) + 1;   // 4.
        counts[c] = count;
        if (count > bestCount)                     // 5.
        {
            best = c;                              // 6.
            bestCount = count;
        }
    }
    return best;                                   // 7.
}
```

### Step 7: Walk through

`s = "banana"`

| c | counts after | count > bestCount? | best (count) |
|---|---|---|---|
| b | b:1 | 1 > 0 yes | b (1) |
| a | b:1 a:1 | 1 > 1 no | b (1) |
| n | b:1 a:1 n:1 | no | b (1) |
| a | a:2 | 2 > 1 yes | a (2) |
| n | n:2 | 2 > 2 no | a (2) |
| a | a:3 | 3 > 2 yes | **a (3)** |

Return `"a"` ✅.

### Step 8: Complexity & pitfalls

- **Time O(n)**: one pass. **Space O(k)**, where k is the number of different characters.
- **Pitfall:** using `>=` instead of `>` changes the tie rule to "last to reach it".
- **Pitfall:** forgetting the empty string.
- **Built-in (mention it after):** Python's `Counter(s).most_common(1)`. Note that it breaks ties differently (by first appearance in the string).

## Quick recap

- Counting things → hash map from item to count.
- Track the best while counting, so one pass is enough.
- Always agree the tie rule before you code.
