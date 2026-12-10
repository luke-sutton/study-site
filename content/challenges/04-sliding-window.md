# Sliding Window

> **Remember:** For "longest / shortest / best **contiguous** subarray or substring", keep a **window** `[left, right]`. Expand `right` one step at a time; shrink `left` when the window breaks a rule. Each element enters and leaves at most once → **O(n)**.

## Best Time to Buy and Sell Stock

**Difficulty:** Easy · **Pattern:** Sliding window / running minimum · **LeetCode 121**

#### 1. Understand

`prices[i]` is a stock price on day `i`. Buy once, sell once **later**. Return the maximum profit (or 0).

```text
[7, 1, 5, 3, 6, 4] → 5   (buy at 1, sell at 6)
[7, 6, 4, 3, 1]    → 0   (prices only fall)
```

#### 2. Clarify

- Must I sell after buying? *(Yes.)* Return 0 if no profit? *(Yes.)*

#### 3. Brute force

Try every buy day with every later sell day → O(n²).

#### 4. Spot the pattern

For each day, the best buy is the **lowest price so far**. Track that minimum while walking forward — the window is "from the cheapest day to today".

#### 5. Pseudocode

```text
minPrice = infinity, best = 0
for each price:
    if price < minPrice: minPrice = price
    else best = max(best, price - minPrice)
return best
```

#### 6. Code

```js
function maxProfit(prices) {
  let minPrice = Infinity
  let best = 0
  for (const price of prices) {
    if (price < minPrice) minPrice = price
    else best = Math.max(best, price - minPrice)
  }
  return best
}
```

```python
def max_profit(prices: list[int]) -> int:
    min_price = float("inf")
    best = 0
    for price in prices:
        if price < min_price:
            min_price = price
        else:
            best = max(best, price - min_price)
    return best
```

```swift
func maxProfit(_ prices: [Int]) -> Int {
    var minPrice = Int.max
    var best = 0
    for price in prices {
        if price < minPrice {
            minPrice = price
        } else {
            best = max(best, price - minPrice)
        }
    }
    return best
}
```

```csharp
public int MaxProfit(int[] prices)
{
    int minPrice = int.MaxValue, best = 0;
    foreach (var price in prices)
    {
        if (price < minPrice) minPrice = price;
        else best = Math.Max(best, price - minPrice);
    }
    return best;
}
```

#### 7. Walk through

| price | minPrice | profit today | best |
|---|---|---|---|
| 7 | 7 | — | 0 |
| 1 | 1 | — | 0 |
| 5 | 1 | 4 | 4 |
| 3 | 1 | 2 | 4 |
| 6 | 1 | 5 | **5** |
| 4 | 1 | 3 | 5 |

#### 8. Complexity & pitfalls

- **Time O(n), space O(1).**
- Don't return `max - min` of the whole array — the max might come **before** the min.

---

## Longest Substring Without Repeating Characters

**Difficulty:** Medium · **Pattern:** Variable-size sliding window + hash map · **LeetCode 3**

#### 1. Understand

Return the **length** of the longest substring with no repeated characters.

```text
"abcabcbb" → 3   ("abc")
"bbbbb"    → 1   ("b")
"pwwkew"   → 3   ("wke")
```

#### 2. Clarify

- Substring = **contiguous** (not a subsequence). Empty string → 0.

#### 3. Brute force

Check every substring for duplicates → O(n³), or O(n²) with a set.

#### 4. Spot the pattern

"Longest **contiguous**… with a rule" → **sliding window**. Remember each character's **last index**; when a repeat appears inside the window, jump `left` past its previous position.

#### 5. Pseudocode

```text
lastSeen = empty map: char → index
left = 0, best = 0
for right from 0 to end:
    c = s[right]
    if c in lastSeen and lastSeen[c] >= left:
        left = lastSeen[c] + 1
    lastSeen[c] = right
    best = max(best, right - left + 1)
return best
```

#### 6. Code

```js
function lengthOfLongestSubstring(s) {
  const lastSeen = new Map()
  let left = 0
  let best = 0
  for (let right = 0; right < s.length; right++) {
    const c = s[right]
    if (lastSeen.has(c) && lastSeen.get(c) >= left) left = lastSeen.get(c) + 1
    lastSeen.set(c, right)
    best = Math.max(best, right - left + 1)
  }
  return best
}
```

```python
def length_of_longest_substring(s: str) -> int:
    last_seen = {}
    left = best = 0
    for right, c in enumerate(s):
        if c in last_seen and last_seen[c] >= left:
            left = last_seen[c] + 1
        last_seen[c] = right
        best = max(best, right - left + 1)
    return best
```

```swift
func lengthOfLongestSubstring(_ s: String) -> Int {
    var lastSeen: [Character: Int] = [:]
    var left = 0, best = 0
    for (right, c) in s.enumerated() {
        if let previous = lastSeen[c], previous >= left {
            left = previous + 1
        }
        lastSeen[c] = right
        best = max(best, right - left + 1)
    }
    return best
}
```

```csharp
public int LengthOfLongestSubstring(string s)
{
    var lastSeen = new Dictionary<char, int>();
    int left = 0, best = 0;
    for (int right = 0; right < s.Length; right++)
    {
        char c = s[right];
        if (lastSeen.TryGetValue(c, out int previous) && previous >= left)
            left = previous + 1;
        lastSeen[c] = right;
        best = Math.Max(best, right - left + 1);
    }
    return best;
}
```

#### 7. Walk through

`"abcabcbb"`:

| right | c | left | window | best |
|---|---|---|---|---|
| 0 | a | 0 | a | 1 |
| 1 | b | 0 | ab | 2 |
| 2 | c | 0 | abc | **3** |
| 3 | a | 1 (a was at 0) | bca | 3 |
| 4 | b | 2 | cab | 3 |
| … | | | | 3 |

#### 8. Complexity & pitfalls

- **Time O(n), space O(k)** for k distinct characters.
- The `>= left` check matters: a character seen **before** the window started isn't a repeat (e.g. `"abba"`).

## Quick recap

- Contiguous + longest/shortest/max → sliding window.
- Expand right every step; move left only when the rule breaks.
- Track what's inside the window with a map, set or running value.
