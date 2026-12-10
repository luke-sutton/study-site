# Two Pointers

> **Remember:** Put one pointer at the **start** and one at the **end**, and move them towards each other by following a rule. On **sorted** data or palindromes this often replaces a nested loop: O(n²) becomes O(n), with O(1) extra space.

## Spot it when…

- the input is **sorted** and you're looking for a **pair** (a sum, a difference)
- you compare the **first and last** items and work inwards (palindromes, reversing)
- you want to avoid the O(n) extra memory a hash map would use

## How it works

```text
 left →                ← right
  [ 1,  3,  4,  6,  8,  11 ]
```

Each step looks at the two pointed-to items, then moves **one** pointer inwards. Because each pointer only moves one way, together they take at most n steps. The skill is choosing **which pointer to move** so you never skip the answer.

Another version uses two pointers moving in the **same direction** at different speeds; see [Linked List Cycle](/challenges/linked-lists/linked-list-cycle).
