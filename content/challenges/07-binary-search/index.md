# Binary Search

> **Remember:** If the data is **sorted** (or the possible answers are in order), check the **middle** and throw away the half that can't contain the answer. Each step halves the work → **O(log n)**. Most bugs are in the loop condition and the `mid ± 1` updates.

## Spot it when…

- the input is **sorted**, and you're asked to find something in it
- the problem asks for O(log n), or n is huge (millions)
- you're asked for the **smallest value that works** (see "binary search on the answer" below)

## How it works

```text
index:   0   1   2   3   4   5
nums:   -1   0   3   5   9  12        target = 9

check 1: low = 0, high = 5 → mid = 2 → nums[2] = 3, smaller than 9 → go right: low = 3
check 2: low = 3, high = 5 → mid = 4 → nums[4] = 9 → found it at index 4
```

A list of a million items needs at most **20** checks, because 2²⁰ is about a million.

The safe template:

```text
low = 0, high = last index
while low <= high:
    mid = low + (high - low) / 2      (whole-number division)
    if nums[mid] == target: found
    if nums[mid] < target: low = mid + 1
    else: high = mid - 1
```

## Binary search on the answer

It also works when you're not searching a list. "What's the **smallest speed** that finishes in time?" or "What's the **minimum capacity** to ship everything in D days?" If you can check "does value X work?", and every value above some point works while every value below doesn't, binary search over X.
