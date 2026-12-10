# Sliding Window

> **Remember:** For "longest / shortest / best **contiguous** run" problems, keep a **window** from `left` to `right`. Grow `right` one step at a time and shrink `left` when the window breaks the rule. Each item enters and leaves the window at most once, so it's **O(n)**.

## Spot it when…

- the problem says **substring** or **subarray** (a contiguous run, with no gaps)
- it asks for the **longest**, **shortest**, **maximum** or **minimum** run that follows a rule
- the brute force checks every start and end position (O(n²) or worse)

## How it works

```text
  a  b  c  a  b  c  b  b
  ↑        ↑
 left     right        window = "abca" breaks the rule (repeat 'a') → move left
```

1. Move `right` forward one step, adding the new item to the window.
2. While the window breaks the rule, move `left` forward, removing items.
3. The window is now valid: update the best answer.

Keep a **running value** (a total, a count, a map of what's inside) so you don't re-scan the window each time.
