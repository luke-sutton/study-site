---
difficulty: Medium
pattern: Unbounded knapsack DP
leetcode: 322
summary: Find the fewest coins needed to make an exact amount, using as many of each coin as you like.
---
# Coin Change

## The task

You have coins of the values listed in `coins`, with an **unlimited supply** of each. Write a function `coinChange(coins, amount)` that returns the **fewest coins** that add up to exactly `amount`. If the amount can't be made, return `-1`.

- **Input:** `coins`, a list of different positive integers. `amount`, a whole number, 0 or more.
- **Output:** the smallest number of coins, or `-1` if it's impossible

## Examples

**Example 1**

```text
Input:  coins = [1, 2, 5], amount = 11
Output: 3
```

`5 + 5 + 1 = 11`, using 3 coins. No way uses fewer.

**Example 2**

```text
Input:  coins = [2], amount = 3
Output: -1
```

Only even amounts can be made from 2s.

**Example 3**

```text
Input:  coins = [1, 3, 4], amount = 6
Output: 2
```

`3 + 3`. Taking the biggest coin first (`4 + 1 + 1`) uses 3 coins, so a greedy approach gives the wrong answer.

**Example 4**

```text
Input:  coins = [1], amount = 0
Output: 0
```

No coins are needed to make 0.

## Solving it step by step

### Step 1: Understand

*"Using each coin value as often as I like, what's the smallest number of coins that adds up to the amount exactly?"*

### Step 2: Clarify

- Unlimited coins of each value? *(Yes.)*
- `amount = 0`? *(Return 0.)*
- Impossible amounts? *(Return −1.)*

### Step 3: Brute force

Recursively try every coin at every point: "use a 1, then solve for amount − 1; use a 2, then solve for amount − 2…". That's **exponential**, because the same smaller amounts are solved over and over.

### Step 4: Spot the pattern

**Greedy fails** (Example 3), so think in smaller amounts. If the **last coin** you add is `coin`, the rest must make `a − coin` in as few coins as possible. Try every coin as the last one and keep the best:

```text
dp[a] = 1 + the smallest dp[a − coin], over every coin that fits (coin <= a)
```

Using the DP recipe:

1. **State:** `dp[a]` = the fewest coins that make amount `a`.
2. **Recurrence:** as above.
3. **Starting values:** `dp[0] = 0`. Every other entry starts as "impossible" (a number bigger than any real answer).
4. **Order:** fill `a = 1, 2, 3… amount`, so the smaller amounts are always ready.
5. **Answer:** `dp[amount]`, or −1 if it's still "impossible".

### Step 5: Pseudocode

```text
1. impossible = amount + 1                 (more coins than any real answer could need)
2. dp = a list of amount + 1 entries, all set to impossible
3. dp[0] = 0
4. for each a from 1 to amount:
5.     for each coin:
6.         if coin <= a: dp[a] = the smaller of dp[a] and dp[a − coin] + 1
7. return −1 if dp[amount] is still impossible, else dp[amount]
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function coinChange(coins, amount) {
  const impossible = amount + 1                             // 1.
  const dp = new Array(amount + 1).fill(impossible)         // 2.
  dp[0] = 0                                                 // 3.
  for (let a = 1; a <= amount; a++) {                       // 4.
    for (const coin of coins) {                             // 5.
      if (coin <= a) dp[a] = Math.min(dp[a], dp[a - coin] + 1)   // 6.
    }
  }
  return dp[amount] === impossible ? -1 : dp[amount]        // 7.
}
```

```python
def coin_change(coins: list[int], amount: int) -> int:
    impossible = amount + 1                               # 1.
    dp = [impossible] * (amount + 1)                      # 2.
    dp[0] = 0                                             # 3.
    for a in range(1, amount + 1):                        # 4.
        for coin in coins:                                # 5.
            if coin <= a:                                 # 6.
                dp[a] = min(dp[a], dp[a - coin] + 1)
    return -1 if dp[amount] == impossible else dp[amount] # 7.
```

```swift
func coinChange(_ coins: [Int], _ amount: Int) -> Int {
    let impossible = amount + 1                                   // 1.
    var dp = [Int](repeating: impossible, count: amount + 1)      // 2.
    dp[0] = 0                                                     // 3.
    for a in stride(from: 1, through: amount, by: 1) {            // 4. stride is safe when amount is 0
        for coin in coins where coin <= a {                       // 5. and 6.
            dp[a] = min(dp[a], dp[a - coin] + 1)
        }
    }
    return dp[amount] == impossible ? -1 : dp[amount]             // 7.
}
```

```csharp
public int CoinChange(int[] coins, int amount)
{
    int impossible = amount + 1;                                  // 1.
    var dp = new int[amount + 1];                                 // 2.
    Array.Fill(dp, impossible);
    dp[0] = 0;                                                    // 3.
    for (int a = 1; a <= amount; a++)                             // 4.
        foreach (var coin in coins)                               // 5.
            if (coin <= a) dp[a] = Math.Min(dp[a], dp[a - coin] + 1);   // 6.
    return dp[amount] == impossible ? -1 : dp[amount];            // 7.
}
```

### Step 7: Walk through

`coins = [1, 2, 5]`, `amount = 11`

| a | Options (dp[a − coin] + 1) | dp[a] |
|---|---|---|
| 0 | (starting value) | 0 |
| 1 | coin 1: dp[0] + 1 = 1 | 1 |
| 2 | coin 1: dp[1] + 1 = 2, coin 2: dp[0] + 1 = 1 | 1 |
| 3 | coin 1: dp[2] + 1 = 2, coin 2: dp[1] + 1 = 2 | 2 |
| 4 | coin 1: 3, coin 2: dp[2] + 1 = 2 | 2 |
| 5 | coin 1: 3, coin 2: 3, coin 5: dp[0] + 1 = 1 | 1 |
| … | | |
| 10 | coin 5: dp[5] + 1 = 2 | 2 |
| 11 | coin 1: dp[10] + 1 = 3, coin 2: dp[9] + 1 = 4, coin 5: dp[6] + 1 = 3 | **3** |

Return `3` ✅.

### Step 8: Complexity & pitfalls

- **Time O(amount × number of coins)**, **space O(amount)**.
- **Pitfall:** using the biggest coin first (greedy). Example 3 shows it fails.
- **Pitfall:** using `Int.max` / `int.MaxValue` as "impossible" in Swift or C#. Adding 1 to it overflows. `amount + 1` is safe, because no real answer can need more coins than the amount itself (that would be all 1s).
- **Pitfall:** in Swift, `1...amount` crashes when `amount` is 0; `stride(from:through:by:)` doesn't.

## Quick recap

- Greedy doesn't work; build the answer up from smaller amounts.
- `dp[a] = 1 + min(dp[a − coin])` over the coins that fit.
- Start from `dp[0] = 0`, use `amount + 1` as "impossible".
