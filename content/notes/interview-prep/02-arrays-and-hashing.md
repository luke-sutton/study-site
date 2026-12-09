# Arrays & Hashing

> **Remember:** When you catch yourself writing a **nested loop to look something up**, a **hash map or set** usually turns O(n²) into O(n) by trading memory for speed.

## Two Sum

**Difficulty:** Easy · **Pattern:** Hash map · **LeetCode 1**

#### 1. Understand

Given an array of numbers and a `target`, return the **indexes** of the two numbers that add up to `target`.

```text
nums = [2, 7, 11, 15], target = 9   →  [0, 1]    (2 + 7 = 9)
nums = [3, 2, 4],      target = 6   →  [1, 2]
```

#### 2. Clarify

- Is there always exactly one answer? *(Yes.)*
- Can I use the same element twice? *(No.)*
- Can numbers be negative? *(Yes — that's fine for this approach.)*

#### 3. Brute force

Check every pair with two nested loops → **O(n²)** time, O(1) space.

#### 4. Spot the pattern

For each number `n`, the question is *"have I already seen `target - n`?"* — a lookup. Lookups in a hash map are O(1).

#### 5. Pseudocode

```text
create an empty map: number → index
for each index i, number n in nums:
    need = target - n
    if need is in the map:
        return [map[need], i]
    map[n] = i
return []   (no answer)
```

#### 6. Code

```js
function twoSum(nums, target) {
  const seen = new Map()                // number → index
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i]
    if (seen.has(need)) return [seen.get(need), i]
    seen.set(nums[i], i)
  }
  return []
}
```

```python
def two_sum(nums: list[int], target: int) -> list[int]:
    seen = {}                            # number → index
    for i, n in enumerate(nums):
        need = target - n
        if need in seen:
            return [seen[need], i]
        seen[n] = i
    return []
```

```swift
func twoSum(_ nums: [Int], _ target: Int) -> [Int] {
    var seen: [Int: Int] = [:]           // number → index
    for (i, n) in nums.enumerated() {
        if let j = seen[target - n] {
            return [j, i]
        }
        seen[n] = i
    }
    return []
}
```

```csharp
public int[] TwoSum(int[] nums, int target)
{
    var seen = new Dictionary<int, int>();   // number → index
    for (int i = 0; i < nums.Length; i++)
    {
        if (seen.TryGetValue(target - nums[i], out int j))
            return new[] { j, i };
        seen[nums[i]] = i;
    }
    return Array.Empty<int>();
}
```

#### 7. Walk through

`nums = [2, 7, 11, 15]`, `target = 9`

| i | n | need | seen before | Action |
|---|---|---|---|---|
| 0 | 2 | 7 | `{}` | 7 not seen → store `2 → 0` |
| 1 | 7 | 2 | `{2: 0}` | 2 found at 0 → return `[0, 1]` ✅ |

#### 8. Complexity & pitfalls

- **Time O(n)** — one pass. **Space O(n)** — the map.
- Check the map **before** inserting the current number, so you never pair an element with itself.
- **Follow-up:** if the array is **sorted**, two pointers solve it in O(1) space (see *Two Pointers*).

---

## Contains Duplicate

**Difficulty:** Easy · **Pattern:** Hash set · **LeetCode 217**

#### 1. Understand

Return `true` if any value appears **at least twice**.

```text
[1, 2, 3, 1] → true        [1, 2, 3, 4] → false
```

#### 2. Clarify

- Empty array? → `false`.

#### 3. Brute force

Compare every pair → O(n²). Or **sort** and compare neighbours → O(n log n).

#### 4. Spot the pattern

"Have I seen this before?" → a **set**.

#### 5. Pseudocode

```text
seen = empty set
for each n in nums:
    if n in seen: return true
    add n to seen
return false
```

#### 6. Code

```js
function containsDuplicate(nums) {
  const seen = new Set()
  for (const n of nums) {
    if (seen.has(n)) return true
    seen.add(n)
  }
  return false
}
// One-liner: new Set(nums).size !== nums.length
```

```python
def contains_duplicate(nums: list[int]) -> bool:
    seen = set()
    for n in nums:
        if n in seen:
            return True
        seen.add(n)
    return False
# One-liner: len(set(nums)) != len(nums)
```

```swift
func containsDuplicate(_ nums: [Int]) -> Bool {
    var seen = Set<Int>()
    for n in nums {
        if !seen.insert(n).inserted { return true }   // insert reports whether it was new
    }
    return false
}
```

```csharp
public bool ContainsDuplicate(int[] nums)
{
    var seen = new HashSet<int>();
    foreach (var n in nums)
    {
        if (!seen.Add(n)) return true;   // Add returns false if already present
    }
    return false;
}
```

#### 7. Walk through

`[1, 2, 3, 1]` → seen grows `{1}`, `{1,2}`, `{1,2,3}`, then `1` is already there → `true`.

#### 8. Complexity & pitfalls

- **Time O(n), space O(n).** The sorting approach is O(n log n) time but O(1) extra space — mention the trade-off.

---

## Valid Anagram

**Difficulty:** Easy · **Pattern:** Frequency count · **LeetCode 242**

#### 1. Understand

Are two strings **anagrams** — the same letters with the same counts, in any order?

```text
"anagram", "nagaram" → true        "rat", "car" → false
```

#### 2. Clarify

- Case-sensitive? Only lowercase a–z? *(Assume lowercase letters.)*
- Different lengths → immediately `false`.

#### 3. Brute force

Sort both strings and compare → **O(n log n)**.

#### 4. Spot the pattern

Anagram = **same character counts**. Count with a hash map (or a 26-slot array).

#### 5. Pseudocode

```text
if lengths differ: return false
counts = empty map
for each char in s: counts[char] += 1
for each char in t:
    counts[char] -= 1
    if counts[char] < 0: return false
return true
```

#### 6. Code

```js
function isAnagram(s, t) {
  if (s.length !== t.length) return false
  const counts = new Map()
  for (const c of s) counts.set(c, (counts.get(c) ?? 0) + 1)
  for (const c of t) {
    const left = (counts.get(c) ?? 0) - 1
    if (left < 0) return false
    counts.set(c, left)
  }
  return true
}
```

```python
from collections import Counter

def is_anagram(s: str, t: str) -> bool:
    if len(s) != len(t):
        return False
    counts = {}
    for c in s:
        counts[c] = counts.get(c, 0) + 1
    for c in t:
        counts[c] = counts.get(c, 0) - 1
        if counts[c] < 0:
            return False
    return True
    # Shortcut: return Counter(s) == Counter(t)
```

```swift
func isAnagram(_ s: String, _ t: String) -> Bool {
    guard s.count == t.count else { return false }
    var counts: [Character: Int] = [:]
    for c in s { counts[c, default: 0] += 1 }
    for c in t {
        counts[c, default: 0] -= 1
        if counts[c]! < 0 { return false }
    }
    return true
}
```

```csharp
public bool IsAnagram(string s, string t)
{
    if (s.Length != t.Length) return false;
    var counts = new Dictionary<char, int>();
    foreach (var c in s) counts[c] = counts.GetValueOrDefault(c) + 1;
    foreach (var c in t)
    {
        counts[c] = counts.GetValueOrDefault(c) - 1;
        if (counts[c] < 0) return false;
    }
    return true;
}
```

#### 7. Walk through

`s = "rat"`, `t = "car"` → counts `{r:1, a:1, t:1}`. Processing `t`: `c` → `-1` → return `false`.

#### 8. Complexity & pitfalls

- **Time O(n)**. **Space O(1)** if the alphabet is fixed (26 letters), otherwise O(k) for k distinct characters.
- Don't forget the **length check** — without it, `"a"` vs `"ab"` would pass the second loop.

---

## Group Anagrams

**Difficulty:** Medium · **Pattern:** Hash map with a computed key · **LeetCode 49**

#### 1. Understand

Group words that are anagrams of each other.

```text
["eat", "tea", "tan", "ate", "nat", "bat"]
→ [["eat", "tea", "ate"], ["tan", "nat"], ["bat"]]   (any order)
```

#### 2. Clarify

- Order of groups / words inside groups doesn't matter? *(Yes.)*

#### 3. Brute force

Compare every word with every other using *Valid Anagram* → O(n² · k).

#### 4. Spot the pattern

All anagrams **sort to the same string** (`"eat"`, `"tea"` → `"aet"`). Use that as a **map key**.

#### 5. Pseudocode

```text
groups = empty map: sortedWord → list of words
for each word:
    key = letters of word sorted
    append word to groups[key]
return all lists in groups
```

#### 6. Code

```js
function groupAnagrams(words) {
  const groups = new Map()
  for (const word of words) {
    const key = [...word].sort().join('')
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(word)
  }
  return [...groups.values()]
}
```

```python
from collections import defaultdict

def group_anagrams(words: list[str]) -> list[list[str]]:
    groups = defaultdict(list)
    for word in words:
        key = "".join(sorted(word))
        groups[key].append(word)
    return list(groups.values())
```

```swift
func groupAnagrams(_ words: [String]) -> [[String]] {
    var groups: [String: [String]] = [:]
    for word in words {
        let key = String(word.sorted())
        groups[key, default: []].append(word)
    }
    return Array(groups.values)
}
```

```csharp
public IList<IList<string>> GroupAnagrams(string[] words)
{
    var groups = new Dictionary<string, IList<string>>();
    foreach (var word in words)
    {
        var chars = word.ToCharArray();
        Array.Sort(chars);
        var key = new string(chars);
        if (!groups.ContainsKey(key)) groups[key] = new List<string>();
        groups[key].Add(word);
    }
    return groups.Values.ToList();
}
```

#### 7. Walk through

`"eat"` → key `"aet"` → `{aet: [eat]}`; `"tea"` → `"aet"` → `{aet: [eat, tea]}`; `"tan"` → `"ant"` → new group… and so on.

#### 8. Complexity & pitfalls

- **Time O(n · k log k)** for n words of length k (sorting each word). **Space O(n · k)**.
- **Faster key:** a 26-number count array as the key → O(n · k).

## Quick recap

- "Seen before?" → hash set. "Where did I see it?" → hash map.
- Counting characters → map or 26-slot array.
- Grouping → map from a **canonical key** (sorted word) to a list.
