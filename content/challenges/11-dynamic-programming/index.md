# Dynamic Programming

> **Remember:** Dynamic programming (DP) = **recursion + remembering answers**. If a problem asks for "the number of ways" or "the minimum / maximum", and the same smaller problems keep coming up, define **what `dp[i]` means**, write how it's built from smaller answers, set the **starting values**, then fill in a table from small to large.

## Spot it when…

- the problem asks **how many ways**, the **fewest** or **most**, or **is it possible**
- each decision (take it or skip it, 1 step or 2) leads to a **smaller version** of the same problem
- a plain recursive solution would work out the **same thing many times**

## The DP recipe

1. **State:** what does `dp[i]` mean? For example, "the number of ways to reach step `i`".
2. **Recurrence:** how is `dp[i]` built from smaller answers? For example, `dp[i] = dp[i − 1] + dp[i − 2]`.
3. **Starting values (base cases):** the smallest answers you know without working anything out.
4. **Order:** fill the table from small to large, so the answers you need are always ready.
5. **Answer:** which entry holds the final answer? Often `dp[n]`.
6. **Save space:** if `dp[i]` only uses the last one or two entries, keep just those in variables.

## Top-down or bottom-up?

| | Top-down (memoisation) | Bottom-up (tabulation) |
|---|---|---|
| How | write the recursion, store each answer in a map the first time it's worked out | fill an array from the smallest case upwards |
| Pros | closest to how you think about the problem | no recursion depth limits; easy to save space |

Both have the same Big O. The challenges here use bottom-up.
