# How to Approach a Coding Interview

> **Remember:** Interviewers care about **how you think** as much as the final code. Follow the same 8 steps every time and **talk out loud** throughout. Every coding challenge on this site is solved with these steps.

## The 8-step method

| Step | What you do | Why |
|---|---|---|
| **1. Understand** | Restate the problem in your own words. Write down the inputs, outputs and an example. | Proves you've understood; catches misreadings early |
| **2. Clarify** | Ask about edge cases, input size and constraints. | Shows maturity; changes which solution is best |
| **3. Brute force** | Describe the simplest working solution and its Big O — even if it's slow. | Gives you a baseline and a fallback |
| **4. Spot the pattern** | Look for clues that point to a better technique (table below). | This is where the big wins come from |
| **5. Pseudocode** | Write the plan as plain-English steps **before** coding. | The interviewer can correct you before you've written lots of code |
| **6. Code** | Translate the pseudocode, naming things clearly. | Clean code is easier to debug and discuss |
| **7. Walk through** | Trace an example by hand, tracking each variable. | You'll find bugs before the interviewer does |
| **8. Complexity** | State time and space Big O, then mention edge cases and follow-ups. | Every interview ends with "what's the complexity?" |

## How each challenge page is laid out

Every challenge on this site has its own page with the same parts, so you always know where to look:

1. **The task:** what you're asked to do, written plainly, with the inputs, the expected output and any rules.
2. **Examples:** sample inputs with the exact output you should get, and why. Try solving these on paper before reading on.
3. **Solving it step by step:** the 8 steps above, in order. The **pseudocode** is numbered, and the **code** has matching numbered comments, so you can follow each line from the plan into JavaScript, Python, Swift or C#.
4. **Quick recap:** the ideas to remember.

> **Note:** New to following other people's code? The [Reading Code](/notes/reading-code) notes teach tracing, trace tables and the common patterns these solutions use.

> **Tip:** Cover up everything below "Examples" and try the challenge yourself first. Then read one step at a time, and stop as soon as you get a hint that unblocks you.

## Step 2: questions worth asking

- What's the **size** of the input? (n ≤ 100 → anything works; n ≤ 10⁵ → aim for O(n log n) or better.)
- Can it be **empty**? Contain **duplicates**? **Negative** numbers? Is it **sorted**?
- What should I return if there's **no answer** (`-1`, `null`, empty list, throw)?
- Can I **modify** the input, or must it stay unchanged?
- Is there always **exactly one** answer?
- Strings: **case-sensitive**? Only ASCII letters, or any Unicode?

## Step 4: pattern cheat sheet

| If you see… | Think about… | Page |
|---|---|---|
| "Find a pair / have I seen this before?" | **Hash map / set** | [Arrays & Hashing](/challenges/arrays-and-hashing) |
| Anagrams, counting, grouping | **Frequency count** in a hash map | [Arrays & Hashing](/challenges/arrays-and-hashing) |
| **Sorted** array, pairs, palindromes | **Two pointers** | [Two Pointers](/challenges/two-pointers) |
| Longest/shortest **substring or subarray** | **Sliding window** | [Sliding Window](/challenges/sliding-window) |
| Matching brackets, "most recent", undo | **Stack** | [Stacks](/challenges/stacks) |
| Sorted input, "find the minimum that works" | **Binary search** | [Binary Search](/challenges/binary-search) |
| Linked list reversal, cycles, middle element | **Pointer manipulation**, fast & slow pointers | [Linked Lists](/challenges/linked-lists) |
| Trees | **Recursion (DFS)** or **queue (BFS)** | [Trees](/challenges/trees) |
| Grids, networks, dependencies | **Graph BFS / DFS**, topological sort | [Graphs](/challenges/graphs) |
| "Number of ways", "minimum cost", choices that repeat | **Dynamic programming** | [Dynamic Programming](/challenges/dynamic-programming) |
| "Top K", "K closest" | **Heap** or sort | — |

## Step 5: how to write pseudocode

Pseudocode is plain English with a bit of structure. No syntax to get wrong:

```text
function twoSum(nums, target):
    create an empty map: value → index
    for each index i and number n in nums:
        need = target - n
        if need is in the map:
            return [map[need], i]
        store n → i in the map
    return no answer
```

Tips:

- One line per step, indented like code.
- Name your data structures ("map: value → index").
- Leave out boilerplate — focus on the logic.

## Target complexities by input size

| n (input size) | Aim for | Usually means |
|---|---|---|
| ≤ 20 | O(2ⁿ) or O(n!) | Backtracking / brute force |
| ≤ 1,000 | O(n²) | Nested loops are OK |
| ≤ 100,000 | O(n log n) | Sorting, heaps, binary search |
| ≤ 10,000,000 | O(n) | One or two passes, hash maps |
| Bigger | O(log n) or O(1) | Maths, binary search |

## Communication tips

- **Think aloud.** Silence makes it impossible to give you credit or hints.
- **Say the brute force first**, then "can we do better?"
- **Ask before optimising** — "Would you like me to code this version or look for something faster?"
- If you're **stuck**: re-read the problem, try a tiny example, think about which data structure makes the slow step fast.
- **Test with edge cases**: empty input, one item, duplicates, negatives, already sorted.
- It's fine to say "I'd normally look up the exact method name" — then use a sensible one.

## Common built-ins across languages

| Task | JavaScript | Python | Swift | C# |
|---|---|---|---|---|
| Hash map | `new Map()` | `dict` | `[K: V]` | `Dictionary<K, V>` |
| Hash set | `new Set()` | `set()` | `Set<T>` | `HashSet<T>` |
| Stack | array `push`/`pop` | list `append`/`pop` | array `append`/`popLast` | `Stack<T>` |
| Queue | array (`shift` is O(n)) | `collections.deque` | array + index | `Queue<T>` |
| Sort | `arr.sort((a, b) => a - b)` | `sorted(arr)` | `arr.sorted()` | `Array.Sort(arr)` / LINQ `OrderBy` |
| Max int | `Infinity` | `float('inf')` | `Int.max` | `int.MaxValue` |

## Quick recap

- Understand → Clarify → Brute force → Pattern → Pseudocode → Code → Walk through → Complexity.
- Talk the whole time; brute force first, then optimise.
- Match clues to patterns using the cheat sheet.
- Always finish with Big O and edge cases.
