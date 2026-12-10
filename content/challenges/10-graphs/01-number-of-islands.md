---
difficulty: Medium
pattern: Grid DFS / flood fill
leetcode: 200
summary: Count the separate islands in a grid map of land and water.
---
# Number of Islands

## The task

You're given a map as a grid of `"1"`s (**land**) and `"0"`s (**water**). An **island** is a group of land cells joined **up, down, left or right** (not diagonally). Everything outside the grid is water.

Write a function `numIslands(grid)` that returns how many islands there are.

- **Input:** `grid`, a list of rows, each a list of `"1"` and `"0"` strings, with at least one row and column
- **Output:** the number of islands

## Examples

**Example 1**

```text
Input:  1 1 0 0 0
        1 1 0 0 0
        0 0 1 0 0
        0 0 0 1 1
Output: 3
```

The 2 × 2 block at the top left is one island, the single `1` in the middle is another, and the two `1`s at the bottom right are a third.

**Example 2**

```text
Input:  1 1 1
        0 1 0
        1 1 1
Output: 1
```

Every land cell connects to the others through the middle column.

**Example 3**

```text
Input:  1 0 1
        0 1 0
Output: 3
```

Diagonal cells don't count as connected, so each `1` is its own island.

## Solving it step by step

### Step 1: Understand

*"Count the groups of touching land cells, where touching means sharing an edge."*

### Step 2: Clarify

- Do diagonals count? *(No.)*
- Can I change the grid while I work? *(Yes. If not, keep a separate "visited" set.)*

### Step 3: Brute force

Every cell has to be looked at, so the straightforward approach is also the efficient one. The question is how to avoid **counting the same island twice**.

### Step 4: Spot the pattern

Scan the grid cell by cell. When you find land you haven't seen, it's a **new island**: add 1 to the count, then **sink** the whole island by turning every connected land cell into water (a **flood fill**, using DFS). When the scan reaches another part of the same island, it's already water, so it isn't counted again.

### Step 5: Pseudocode

```text
1. count = 0
2. for each cell (r, c) in the grid:
3.     if grid[r][c] is land:
4.         count = count + 1
5.         sink(r, c)
6. return count

7. sink(r, c):
8.     if (r, c) is outside the grid, or is water: stop
9.     turn grid[r][c] into water                        (mark it as visited)
10.    sink the cells above, below, left and right
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function numIslands(grid) {
  const rows = grid.length
  const cols = grid[0].length

  const sink = (r, c) => {                                               // 7.
    if (r < 0 || c < 0 || r >= rows || c >= cols || grid[r][c] !== '1') return   // 8.
    grid[r][c] = '0'                                                     // 9.
    sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1)       // 10.
  }

  let count = 0                                                          // 1.
  for (let r = 0; r < rows; r++) {                                       // 2.
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === '1') {                                          // 3.
        count++                                                          // 4.
        sink(r, c)                                                       // 5.
      }
    }
  }
  return count                                                           // 6.
}
```

```python
def num_islands(grid: list[list[str]]) -> int:
    rows, cols = len(grid), len(grid[0])

    def sink(r: int, c: int) -> None:                                    # 7.
        if r < 0 or c < 0 or r >= rows or c >= cols or grid[r][c] != "1":   # 8.
            return
        grid[r][c] = "0"                                                 # 9.
        sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1)   # 10.

    count = 0                                                            # 1.
    for r in range(rows):                                                # 2.
        for c in range(cols):
            if grid[r][c] == "1":                                        # 3.
                count += 1                                               # 4.
                sink(r, c)                                               # 5.
    return count                                                         # 6.
```

```swift
func numIslands(_ grid: inout [[Character]]) -> Int {
    let rows = grid.count, cols = grid[0].count

    func sink(_ r: Int, _ c: Int) {                                          // 7.
        guard r >= 0, c >= 0, r < rows, c < cols, grid[r][c] == "1" else { return }   // 8.
        grid[r][c] = "0"                                                     // 9.
        sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1)       // 10.
    }

    var count = 0                                                            // 1.
    for r in 0..<rows {                                                      // 2.
        for c in 0..<cols where grid[r][c] == "1" {                          // 3.
            count += 1                                                       // 4.
            sink(r, c)                                                       // 5.
        }
    }
    return count                                                             // 6.
}
```

```csharp
public int NumIslands(char[][] grid)
{
    int rows = grid.Length, cols = grid[0].Length;

    void Sink(int r, int c)                                                  // 7.
    {
        if (r < 0 || c < 0 || r >= rows || c >= cols || grid[r][c] != '1') return;   // 8.
        grid[r][c] = '0';                                                    // 9.
        Sink(r + 1, c); Sink(r - 1, c); Sink(r, c + 1); Sink(r, c - 1);      // 10.
    }

    int count = 0;                                                           // 1.
    for (int r = 0; r < rows; r++)                                           // 2.
        for (int c = 0; c < cols; c++)
            if (grid[r][c] == '1')                                           // 3.
            {
                count++;                                                     // 4.
                Sink(r, c);                                                  // 5.
            }
    return count;                                                            // 6.
}
```

### Step 7: Walk through

Example 1, scanning row by row:

| Cell found | count | Sunk (turned to water) |
|---|---|---|
| (0,0) | 1 | (0,0), (1,0), (1,1), (0,1): the top-left block |
| (2,2) | 2 | (2,2) |
| (3,3) | 3 | (3,3), (3,4) |

Every other cell is water by the time the scan reaches it. Return `3` ✅.

### Step 8: Complexity & pitfalls

- **Time O(rows × cols)**: each cell is sunk at most once. **Space O(rows × cols)** in the worst case, for the recursion when the whole grid is one island.
- **Pitfall:** marking a cell visited **after** the recursive calls. Mark it first, or neighbours keep sinking each other forever.
- **Pitfall:** very large grids can overflow the call stack. Use BFS with a queue instead.
- **Pitfall:** checking `grid[r][c]` before checking `r` and `c` are inside the grid.

## Quick recap

- Scan every cell; each unvisited land cell starts a new island.
- Flood fill (DFS) sinks the whole island so it's only counted once.
- Check the bounds first, then mark visited, then recurse.
