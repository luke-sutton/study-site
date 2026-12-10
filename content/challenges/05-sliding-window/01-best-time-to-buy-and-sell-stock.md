---
difficulty: Easy
pattern: Sliding window / running minimum
leetcode: 121
summary: Given a list of daily share prices, find the most profit from buying on one day and selling on a later day.
---
# Best Time to Buy and Sell Stock

## The task

`prices[i]` is the price of a share on day `i`. You may **buy once** and then **sell once on a later day**. Write a function `maxProfit(prices)` that returns the **biggest profit** you can make. If no trade makes money, return `0`.

- **Input:** `prices`, a list of at least one non-negative integer
- **Output:** the largest possible `sell price − buy price`, or `0`
- **Rules:** you must buy **before** you sell. You don't have to trade at all.

## Examples

**Example 1**

```text
Input:  prices = [7, 1, 5, 3, 6, 4]
Output: 5
```

Buy on day 1 (price 1), sell on day 4 (price 6): `6 − 1 = 5`. Buying at 1 and selling at 7 isn't allowed, because the 7 comes first.

**Example 2**

```text
Input:  prices = [7, 6, 4, 3, 1]
Output: 0
```

Prices only fall, so the best plan is not to trade.

**Example 3**

```text
Input:  prices = [2, 4, 1]
Output: 2
```

Buy at 2, sell at 4. The 1 comes too late to sell after it.

## Solving it step by step

### Step 1: Understand

*"Find the biggest difference `later price − earlier price`. If every later price is lower, the answer is 0."*

### Step 2: Clarify

- Must I sell after I buy? *(Yes.)*
- Return 0 if no profit is possible? *(Yes, rather than a negative number.)*

### Step 3: Brute force

Try every buy day with every later sell day → **O(n²)**.

### Step 4: Spot the pattern

If you sell **today**, the best day to have bought was the **cheapest day so far**. So walk through the days once, keeping the lowest price seen up to now, and work out today's profit from it. The window runs from the cheapest day to today.

### Step 5: Pseudocode

```text
1. lowest = a very large number, best = 0
2. for each price:
3.     if price < lowest: lowest = price            (a new cheapest day to buy)
4.     else: best = the larger of best and price − lowest
5. return best
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function maxProfit(prices) {
  let lowest = Infinity                                // 1.
  let best = 0
  for (const price of prices) {                        // 2.
    if (price < lowest) lowest = price                 // 3.
    else best = Math.max(best, price - lowest)         // 4.
  }
  return best                                          // 5.
}
```

```python
def max_profit(prices: list[int]) -> int:
    lowest = float("inf")                        # 1.
    best = 0
    for price in prices:                         # 2.
        if price < lowest:                       # 3.
            lowest = price
        else:                                    # 4.
            best = max(best, price - lowest)
    return best                                  # 5.
```

```swift
func maxProfit(_ prices: [Int]) -> Int {
    var lowest = Int.max, best = 0                   // 1.
    for price in prices {                            // 2.
        if price < lowest { lowest = price }         // 3.
        else { best = max(best, price - lowest) }    // 4.
    }
    return best                                      // 5.
}
```

```csharp
public int MaxProfit(int[] prices)
{
    int lowest = int.MaxValue, best = 0;             // 1.
    foreach (var price in prices)                    // 2.
    {
        if (price < lowest) lowest = price;          // 3.
        else best = Math.Max(best, price - lowest);  // 4.
    }
    return best;                                     // 5.
}
```

### Step 7: Walk through

`prices = [7, 1, 5, 3, 6, 4]`

| Day | price | lowest | Profit if sold today | best |
|---|---|---|---|---|
| 0 | 7 | 7 | — | 0 |
| 1 | 1 | 1 | — | 0 |
| 2 | 5 | 1 | 4 | 4 |
| 3 | 3 | 1 | 2 | 4 |
| 4 | 6 | 1 | 5 | **5** |
| 5 | 4 | 1 | 3 | 5 |

Return `5` ✅.

### Step 8: Complexity & pitfalls

- **Time O(n)**: one pass. **Space O(1)**.
- **Pitfall:** returning `max(prices) − min(prices)`. The highest price might come **before** the lowest (Example 3 would give `4 − 1 = 3`, which is wrong).
- **Pitfall:** starting `lowest` at 0 instead of a very large number.

## Quick recap

- The best buy for today's sale is the cheapest day so far.
- Keep a running minimum and a running best.
- O(n) time, O(1) space.
