# Graphs

> **Remember:** Graph problems = **nodes + connections**. Explore with **DFS** (recursion/stack) or **BFS** (queue), and always track **visited** nodes so you don't loop forever. Grids are graphs where each cell connects to its 4 neighbours.

## Number of Islands

**Difficulty:** Medium · **Pattern:** Grid DFS / flood fill · **LeetCode 200**

#### 1. Understand

A grid of `"1"` (land) and `"0"` (water). Count the **islands** — groups of land connected horizontally or vertically.

```text
1 1 0 0 0
1 1 0 0 0      → 3 islands
0 0 1 0 0
0 0 0 1 1
```

#### 2. Clarify

- Diagonals don't count. Can I modify the grid? *(Yes — otherwise keep a visited set.)*

#### 3. Brute force

This is already the straightforward approach — visit every cell.

#### 4. Spot the pattern

Scan every cell. When you find unvisited land, that's a **new island**: count it, then **flood-fill** (DFS) to mark the whole island as visited so it isn't counted again.

#### 5. Pseudocode

```text
count = 0
for each cell (r, c):
    if grid[r][c] is land:
        count += 1
        sink(r, c)
return count

sink(r, c):
    if (r, c) is outside the grid or is water: return
    mark grid[r][c] as water        # visited
    sink up, down, left, right
```

#### 6. Code

```js
function numIslands(grid) {
  const rows = grid.length
  const cols = grid[0].length
  const sink = (r, c) => {
    if (r < 0 || c < 0 || r >= rows || c >= cols || grid[r][c] !== '1') return
    grid[r][c] = '0'
    sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1)
  }
  let count = 0
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === '1') {
        count++
        sink(r, c)
      }
    }
  }
  return count
}
```

```python
def num_islands(grid: list[list[str]]) -> int:
    rows, cols = len(grid), len(grid[0])

    def sink(r: int, c: int) -> None:
        if r < 0 or c < 0 or r >= rows or c >= cols or grid[r][c] != "1":
            return
        grid[r][c] = "0"
        sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1)

    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == "1":
                count += 1
                sink(r, c)
    return count
```

```swift
func numIslands(_ grid: inout [[Character]]) -> Int {
    let rows = grid.count, cols = grid[0].count

    func sink(_ r: Int, _ c: Int) {
        guard r >= 0, c >= 0, r < rows, c < cols, grid[r][c] == "1" else { return }
        grid[r][c] = "0"
        sink(r + 1, c); sink(r - 1, c); sink(r, c + 1); sink(r, c - 1)
    }

    var count = 0
    for r in 0..<rows {
        for c in 0..<cols where grid[r][c] == "1" {
            count += 1
            sink(r, c)
        }
    }
    return count
}
```

```csharp
public int NumIslands(char[][] grid)
{
    int rows = grid.Length, cols = grid[0].Length, count = 0;

    void Sink(int r, int c)
    {
        if (r < 0 || c < 0 || r >= rows || c >= cols || grid[r][c] != '1') return;
        grid[r][c] = '0';
        Sink(r + 1, c); Sink(r - 1, c); Sink(r, c + 1); Sink(r, c - 1);
    }

    for (int r = 0; r < rows; r++)
        for (int c = 0; c < cols; c++)
            if (grid[r][c] == '1') { count++; Sink(r, c); }
    return count;
}
```

#### 7. Walk through

Cell (0,0) is land → count 1, sink the 2×2 block. Next land is (2,2) → count 2, sink it. Then (3,3) → count 3, sinks (3,3) and (3,4). Total **3**.

#### 8. Complexity & pitfalls

- **Time O(rows × cols)**; **space O(rows × cols)** worst case for recursion depth.
- Very large grids can overflow the call stack — use BFS with a queue instead.
- Mark cells visited **before** recursing to avoid infinite loops.

---

## Course Schedule

**Difficulty:** Medium · **Pattern:** Topological sort / cycle detection · **LeetCode 207**

#### 1. Understand

`numCourses` courses and `prerequisites` pairs `[a, b]` meaning "to take **a** you must first take **b**". Can you finish them all?

```text
2, [[1, 0]]          → true   (take 0, then 1)
2, [[1, 0], [0, 1]]  → false  (0 needs 1 and 1 needs 0 — a cycle)
```

#### 2. Clarify

- Courses are numbered 0…n-1. Possible duplicates in prerequisites? *(Harmless here.)*

#### 3. Brute force

Try every ordering of courses → O(n!).

#### 4. Spot the pattern

Courses are **nodes**, prerequisites are **directed edges** `b → a`. You can finish everything **unless there's a cycle**. **Kahn's algorithm** (BFS topological sort): repeatedly take courses with **no remaining prerequisites** (in-degree 0).

#### 5. Pseudocode

```text
build adjacency list: b → [courses that depend on b]
inDegree[a] = number of prerequisites of a
queue = all courses with inDegree 0
taken = 0
while queue not empty:
    course = dequeue; taken += 1
    for each next in graph[course]:
        inDegree[next] -= 1
        if inDegree[next] == 0: enqueue next
return taken == numCourses
```

#### 6. Code

```js
function canFinish(numCourses, prerequisites) {
  const graph = Array.from({ length: numCourses }, () => [])
  const inDegree = new Array(numCourses).fill(0)
  for (const [course, pre] of prerequisites) {
    graph[pre].push(course)
    inDegree[course]++
  }
  const queue = []
  for (let i = 0; i < numCourses; i++) if (inDegree[i] === 0) queue.push(i)
  let taken = 0
  for (let i = 0; i < queue.length; i++) {        // index instead of shift()
    taken++
    for (const next of graph[queue[i]]) {
      if (--inDegree[next] === 0) queue.push(next)
    }
  }
  return taken === numCourses
}
```

```python
from collections import deque

def can_finish(num_courses: int, prerequisites: list[list[int]]) -> bool:
    graph = [[] for _ in range(num_courses)]
    in_degree = [0] * num_courses
    for course, pre in prerequisites:
        graph[pre].append(course)
        in_degree[course] += 1
    queue = deque(i for i in range(num_courses) if in_degree[i] == 0)
    taken = 0
    while queue:
        current = queue.popleft()
        taken += 1
        for nxt in graph[current]:
            in_degree[nxt] -= 1
            if in_degree[nxt] == 0:
                queue.append(nxt)
    return taken == num_courses
```

```swift
func canFinish(_ numCourses: Int, _ prerequisites: [[Int]]) -> Bool {
    var graph = [[Int]](repeating: [], count: numCourses)
    var inDegree = [Int](repeating: 0, count: numCourses)
    for pair in prerequisites {
        graph[pair[1]].append(pair[0])
        inDegree[pair[0]] += 1
    }
    var queue = (0..<numCourses).filter { inDegree[$0] == 0 }
    var index = 0
    while index < queue.count {
        let current = queue[index]
        index += 1
        for next in graph[current] {
            inDegree[next] -= 1
            if inDegree[next] == 0 { queue.append(next) }
        }
    }
    return index == numCourses          // index = number of courses taken
}
```

```csharp
public bool CanFinish(int numCourses, int[][] prerequisites)
{
    var graph = new List<int>[numCourses];
    for (int i = 0; i < numCourses; i++) graph[i] = new List<int>();
    var inDegree = new int[numCourses];
    foreach (var p in prerequisites)
    {
        graph[p[1]].Add(p[0]);
        inDegree[p[0]]++;
    }
    var queue = new Queue<int>();
    for (int i = 0; i < numCourses; i++) if (inDegree[i] == 0) queue.Enqueue(i);
    int taken = 0;
    while (queue.Count > 0)
    {
        int current = queue.Dequeue();
        taken++;
        foreach (var next in graph[current])
            if (--inDegree[next] == 0) queue.Enqueue(next);
    }
    return taken == numCourses;
}
```

#### 7. Walk through

`3, [[1,0],[2,1]]`: in-degrees `[0,1,1]`. Queue `[0]` → take 0, course 1 drops to 0 → queue `[1]` → take 1, course 2 drops to 0 → take 2. Taken 3 = numCourses → `true`.

With a cycle, the courses in the loop never reach in-degree 0, so `taken < numCourses`.

#### 8. Complexity & pitfalls

- **Time O(V + E)**, **space O(V + E)** (V courses, E prerequisites).
- Get the **edge direction** right (`pre → course`).
- **Follow-up:** "return a valid order" (LeetCode 210) — return the order you dequeued.

## Quick recap

- Grids: loop over cells; DFS/BFS to 4 neighbours; mark visited.
- Dependencies → directed graph → topological sort; a cycle means it's impossible.
- Always track visited; BFS for shortest path in unweighted graphs.
