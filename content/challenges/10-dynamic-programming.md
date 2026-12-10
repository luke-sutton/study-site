# Dynamic Programming

> **Remember:** DP = **recursion + remembering answers**. If a problem asks for "the number of ways", "the minimum/maximum", and the same sub-problems keep repeating, define **what `dp[i]` means**, write the **recurrence**, set the **base cases**, then fill a table (bottom-up) or memoise (top-down).

## The DP recipe

1. **State:** what does `dp[i]` mean? ("the number of ways to reach step i")
2. **Recurrence:** how does `dp[i]` use smaller answers? (`dp[i] = dp[i-1] + dp[i-2]`)
3. **Base cases:** the smallest answers you know directly.
4. **Order:** fill from small to large (or memoise recursion).
5. **Answer:** which cell holds the final answer?
6. **Optimise space:** often you only need the last one or two values.

## Climbing Stairs

**Difficulty:** Easy · **Pattern:** 1-D DP (Fibonacci) · **LeetCode 70**

#### 1. Understand

You climb `n` steps, taking **1 or 2** at a time. How many distinct ways are there?

```text
n = 2 → 2   (1+1, 2)
n = 3 → 3   (1+1+1, 1+2, 2+1)
```

#### 2. Clarify

- n ≥ 1? *(Yes.)*

#### 3. Brute force

Recursively try both moves from every step → **O(2ⁿ)** because the same steps are recalculated again and again.

#### 4. Spot the pattern

To arrive at step `n`, your last move came from step `n-1` **or** `n-2`. So `ways(n) = ways(n-1) + ways(n-2)` — Fibonacci! Repeated sub-problems → DP.

#### 5. Pseudocode

```text
if n <= 2: return n
twoBack = 1   (ways to reach step 1)
oneBack = 2   (ways to reach step 2)
for step from 3 to n:
    current = oneBack + twoBack
    twoBack = oneBack
    oneBack = current
return oneBack
```

#### 6. Code

```js
function climbStairs(n) {
  if (n <= 2) return n
  let twoBack = 1
  let oneBack = 2
  for (let step = 3; step <= n; step++) {
    const current = oneBack + twoBack
    twoBack = oneBack
    oneBack = current
  }
  return oneBack
}
```

```python
def climb_stairs(n: int) -> int:
    if n <= 2:
        return n
    two_back, one_back = 1, 2
    for _ in range(3, n + 1):
        two_back, one_back = one_back, one_back + two_back
    return one_back
```

```swift
func climbStairs(_ n: Int) -> Int {
    if n <= 2 { return n }
    var twoBack = 1, oneBack = 2
    for _ in 3...n {
        (twoBack, oneBack) = (oneBack, oneBack + twoBack)
    }
    return oneBack
}
```

```csharp
public int ClimbStairs(int n)
{
    if (n <= 2) return n;
    int twoBack = 1, oneBack = 2;
    for (int step = 3; step <= n; step++)
    {
        int current = oneBack + twoBack;
        twoBack = oneBack;
        oneBack = current;
    }
    return oneBack;
}
```

#### 7. Walk through

| step | ways |
|---|---|
| 1 | 1 |
| 2 | 2 |
| 3 | 3 |
| 4 | 5 |
| 5 | 8 |

#### 8. Complexity & pitfalls

- **Time O(n), space O(1)** (only the last two values are kept).
- Show the interviewer the progression: brute force O(2ⁿ) → memo O(n)/O(n) → two variables O(n)/O(1).

---

## House Robber

**Difficulty:** Medium · **Pattern:** 1-D DP with a choice · **LeetCode 198**

#### 1. Understand

Each house has some money. You can't rob **two adjacent** houses. What's the most you can rob?

```text
[1, 2, 3, 1]    → 4    (1 + 3)
[2, 7, 9, 3, 1] → 12   (2 + 9 + 1)
```

#### 2. Clarify

- Empty array → 0. Amounts are non-negative.

#### 3. Brute force

Try every valid subset of houses → O(2ⁿ).

#### 4. Spot the pattern

At each house there's a **choice**: rob it (add its money to the best from two houses back) or skip it (keep the best from one house back).

`best(i) = max(best(i-1), best(i-2) + nums[i])`

#### 5. Pseudocode

```text
prev2 = 0   (best up to two houses back)
prev1 = 0   (best up to the previous house)
for each amount:
    current = max(prev1, prev2 + amount)
    prev2 = prev1
    prev1 = current
return prev1
```

#### 6. Code

```js
function rob(nums) {
  let prev2 = 0
  let prev1 = 0
  for (const amount of nums) {
    const current = Math.max(prev1, prev2 + amount)
    prev2 = prev1
    prev1 = current
  }
  return prev1
}
```

```python
def rob(nums: list[int]) -> int:
    prev2 = prev1 = 0
    for amount in nums:
        prev2, prev1 = prev1, max(prev1, prev2 + amount)
    return prev1
```

```swift
func rob(_ nums: [Int]) -> Int {
    var prev2 = 0, prev1 = 0
    for amount in nums {
        (prev2, prev1) = (prev1, max(prev1, prev2 + amount))
    }
    return prev1
}
```

```csharp
public int Rob(int[] nums)
{
    int prev2 = 0, prev1 = 0;
    foreach (var amount in nums)
    {
        int current = Math.Max(prev1, prev2 + amount);
        prev2 = prev1;
        prev1 = current;
    }
    return prev1;
}
```

#### 7. Walk through

`[2, 7, 9, 3, 1]`

| house | amount | rob it (prev2 + amount) | skip it (prev1) | best |
|---|---|---|---|---|
| 0 | 2 | 2 | 0 | 2 |
| 1 | 7 | 7 | 2 | 7 |
| 2 | 9 | 11 | 7 | 11 |
| 3 | 3 | 10 | 11 | 11 |
| 4 | 1 | 12 | 11 | **12** |

#### 8. Complexity & pitfalls

- **Time O(n), space O(1).**
- **Follow-up:** houses in a **circle** (LeetCode 213) — run the same thing twice, excluding the first or the last house.

---

## Coin Change

**Difficulty:** Medium · **Pattern:** Unbounded knapsack DP · **LeetCode 322**

#### 1. Understand

Given coin values and an `amount`, return the **fewest coins** that make the amount (unlimited coins of each type), or `-1` if impossible.

```text
coins = [1, 2, 5], amount = 11 → 3   (5 + 5 + 1)
coins = [2],       amount = 3  → -1
coins = [1],       amount = 0  → 0
```

#### 2. Clarify

- Unlimited supply of each coin? *(Yes.)* Amount 0 → 0 coins.

#### 3. Brute force

Try every combination recursively → exponential.

#### 4. Spot the pattern

**Greedy fails** (coins `[1, 3, 4]`, amount 6: greedy takes 4+1+1 = 3 coins; best is 3+3 = 2). The best way to make `a` = 1 coin + the best way to make `a − coin`, for whichever coin is best:

`dp[a] = min over coins of (dp[a − coin] + 1)`

#### 5. Pseudocode

```text
dp = array of size amount + 1, filled with infinity
dp[0] = 0
for a from 1 to amount:
    for each coin:
        if coin <= a and dp[a - coin] + 1 < dp[a]:
            dp[a] = dp[a - coin] + 1
return dp[amount] if it's not infinity, else -1
```

#### 6. Code

```js
function coinChange(coins, amount) {
  const dp = new Array(amount + 1).fill(Infinity)
  dp[0] = 0
  for (let a = 1; a <= amount; a++) {
    for (const coin of coins) {
      if (coin <= a) dp[a] = Math.min(dp[a], dp[a - coin] + 1)
    }
  }
  return dp[amount] === Infinity ? -1 : dp[amount]
}
```

```python
def coin_change(coins: list[int], amount: int) -> int:
    dp = [float("inf")] * (amount + 1)
    dp[0] = 0
    for a in range(1, amount + 1):
        for coin in coins:
            if coin <= a:
                dp[a] = min(dp[a], dp[a - coin] + 1)
    return -1 if dp[amount] == float("inf") else int(dp[amount])
```

```swift
func coinChange(_ coins: [Int], _ amount: Int) -> Int {
    let impossible = amount + 1                  // more coins than could ever be needed
    var dp = [Int](repeating: impossible, count: amount + 1)
    dp[0] = 0
    if amount > 0 {
        for a in 1...amount {
            for coin in coins where coin <= a {
                dp[a] = min(dp[a], dp[a - coin] + 1)
            }
        }
    }
    return dp[amount] == impossible ? -1 : dp[amount]
}
```

```csharp
public int CoinChange(int[] coins, int amount)
{
    int impossible = amount + 1;                 // avoids int.MaxValue + 1 overflow
    var dp = new int[amount + 1];
    Array.Fill(dp, impossible);
    dp[0] = 0;
    for (int a = 1; a <= amount; a++)
        foreach (var coin in coins)
            if (coin <= a) dp[a] = Math.Min(dp[a], dp[a - coin] + 1);
    return dp[amount] == impossible ? -1 : dp[amount];
}
```

#### 7. Walk through

`coins = [1, 2, 5]`: `dp[0]=0, dp[1]=1, dp[2]=1, dp[3]=2, dp[4]=2, dp[5]=1, dp[6]=2, dp[7]=2, … dp[10]=2, dp[11]=min(dp[10], dp[9], dp[6]) + 1 = 3`.

#### 8. Complexity & pitfalls

- **Time O(amount × coins)**, **space O(amount)**.
- In Swift/C#, using `Int.max` as "infinity" overflows on `+ 1` — use `amount + 1` instead.
- Swift ranges like `1...amount` crash when `amount` is 0 — guard it.

## Quick recap

- Define `dp[i]`, the recurrence, base cases, fill order.
- Climbing stairs / house robber: only the last two values are needed → O(1) space.
- Coin change: `dp[a] = min(dp[a − coin] + 1)`; greedy doesn't work.
