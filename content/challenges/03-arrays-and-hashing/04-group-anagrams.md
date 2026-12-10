---
difficulty: Medium
pattern: Hash map with a computed key
leetcode: 49
summary: Sort a list of words into groups, where every word in a group is an anagram of the others.
---
# Group Anagrams

## The task

Write a function `groupAnagrams(words)` that puts words that are **anagrams of each other** (same letters, same counts, any order) into the same group.

- **Input:** `words`, a list of lowercase words
- **Output:** a list of groups, where each group is a list of words
- **Rules:** the groups can come in any order, and so can the words inside each group

## Examples

**Example 1**

```text
Input:  words = ["eat", "tea", "tan", "ate", "nat", "bat"]
Output: [["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]
```

`eat`, `tea` and `ate` all use the letters a, e, t. `tan` and `nat` use a, n, t. `bat` is on its own.

**Example 2**

```text
Input:  words = ["abc"]
Output: [["abc"]]
```

**Example 3**

```text
Input:  words = ["", ""]
Output: [["", ""]]
```

Two empty strings are anagrams of each other.

## Solving it step by step

### Step 1: Understand

*"Put words with the same letters in the same bucket, and return the buckets."*

### Step 2: Clarify

- Does the order of groups, or of words inside a group, matter? *(No.)*
- Only lowercase letters? *(Yes.)*

### Step 3: Brute force

Compare every word with every other word using [Valid Anagram](/challenges/arrays-and-hashing/valid-anagram), building groups as you go → O(n² · k) for n words of length k.

### Step 4: Spot the pattern

All anagrams **sort to the same string**: `"eat"`, `"tea"` and `"ate"` all become `"aet"`. So the sorted word works as a **key**: words with the same key belong in the same group. A hash map from key to list of words does the grouping in one pass.

### Step 5: Pseudocode

```text
1. groups = empty map (sorted word → list of words)
2. for each word:
3.     key = the word's letters, sorted
4.     add the word to groups[key] (start a new list if needed)
5. return all the lists in groups
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function groupAnagrams(words) {
  const groups = new Map()                       // 1.
  for (const word of words) {                    // 2.
    const key = [...word].sort().join('')        // 3.
    if (!groups.has(key)) groups.set(key, [])    // 4.
    groups.get(key).push(word)
  }
  return [...groups.values()]                    // 5.
}
```

```python
from collections import defaultdict

def group_anagrams(words: list[str]) -> list[list[str]]:
    groups: defaultdict[str, list[str]] = defaultdict(list)   # 1. missing keys start as []
    for word in words:                                       # 2.
        key = "".join(sorted(word))                          # 3.
        groups[key].append(word)                             # 4.
    return list(groups.values())                             # 5.
```

```swift
func groupAnagrams(_ words: [String]) -> [[String]] {
    var groups: [String: [String]] = [:]         // 1.
    for word in words {                          // 2.
        let key = String(word.sorted())          // 3.
        groups[key, default: []].append(word)    // 4.
    }
    return Array(groups.values)                  // 5.
}
```

```csharp
public IList<IList<string>> GroupAnagrams(string[] words)
{
    var groups = new Dictionary<string, IList<string>>();    // 1.
    foreach (var word in words)                              // 2.
    {
        var letters = word.ToCharArray();                    // 3.
        Array.Sort(letters);
        var key = new string(letters);
        if (!groups.ContainsKey(key)) groups[key] = new List<string>();   // 4.
        groups[key].Add(word);
    }
    return groups.Values.ToList();                           // 5.
}
```

### Step 7: Walk through

`words = ["eat", "tea", "tan", "ate", "nat", "bat"]`

| word | key | groups after |
|---|---|---|
| eat | aet | `aet: [eat]` |
| tea | aet | `aet: [eat, tea]` |
| tan | ant | `aet: [eat, tea]`, `ant: [tan]` |
| ate | aet | `aet: [eat, tea, ate]`, `ant: [tan]` |
| nat | ant | `aet: […]`, `ant: [tan, nat]` |
| bat | abt | `aet: […]`, `ant: […]`, `abt: [bat]` |

Return the three lists ✅.

### Step 8: Complexity & pitfalls

- **Time O(n · k log k)** for n words of length k, because each word is sorted. **Space O(n · k)** to store every word in the map.
- **Faster key:** count the 26 letters and use the counts as the key (for example `"1,0,0,…"`). That makes it O(n · k).
- **Pitfall:** in JavaScript, `[...word].sort()` sorts letters correctly, but `nums.sort()` on numbers sorts them as text. Fine here, but worth knowing.

## Quick recap

- Grouping → hash map from a **shared key** to a list.
- For anagrams, the key is the sorted word (or its letter counts).
- One pass over the words.
