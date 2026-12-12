# Arrays & Strings

> **Remember:** An array stores items **next to each other in memory**, so reading item *i* is O(1). Adding or removing at the **end** is O(1); in the **middle** or at the **start** it's O(n), because everything after it has to shift. Strings behave like arrays of characters and are usually **immutable**.

## How arrays work

Fixed-size block of memory. Dynamic arrays (`List<T>`, JS arrays) double their capacity when full.

| Operation | Cost | Why |
|---|---|---|
| Read/write `arr[i]` | O(1) | Address = start + i × item size |
| Push/pop at the end | O(1) amortised | Occasionally resizes (copies everything) |
| Insert/remove at the start or middle | O(n) | Later items shift along |
| Search for a value | O(n) | Must check each item (O(log n) if sorted: binary search) |

```js
const nums = [10, 20, 30]
nums[1]            // 20     O(1)
nums.push(40)      // end    O(1)
nums.unshift(5)    // start  O(n): every item moves
nums.includes(30)  // search O(n)
```

## Strings

- In JavaScript, Python, C# and Java, strings are **immutable**: every "change" makes a new string.
- Building a string with `+=` in a loop can therefore be O(n²). Collect parts in an array and `join` them (or use `StringBuilder` in C#).
- Common tricks: count characters with a hash map, compare sorted copies to check anagrams, use two pointers to check palindromes.

```js
function isPalindrome(s) {
  let l = 0, r = s.length - 1
  while (l < r) {
    if (s[l] !== s[r]) return false
    l++; r--
  }
  return true
}
```

## 2-D arrays (grids)

A grid is an array of rows: `grid[row][col]`. Many interview problems (islands, mazes, game boards) are grids, and neighbours are `row ± 1` and `col ± 1`.

## Quick recap

- O(1) index access; O(1) push/pop at the end; O(n) insert/remove elsewhere.
- Dynamic arrays double their capacity, so appends are amortised O(1).
- Strings are immutable; join parts instead of `+=` in loops.
- Grids are arrays of arrays: `grid[r][c]`.
