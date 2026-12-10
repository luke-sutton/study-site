---
difficulty: Medium
pattern: Topological sort / cycle detection
leetcode: 207
summary: Given courses and their prerequisites, decide whether it's possible to finish every course.
---
# Course Schedule

## The task

There are `numCourses` courses, numbered `0` to `numCourses − 1`. Some courses have a **prerequisite**: `[a, b]` means *"to take course **a**, you must first finish course **b**"*.

Write a function `canFinish(numCourses, prerequisites)` that returns `true` if there's an order in which you can take **every** course, and `false` if it's impossible.

- **Input:** `numCourses`, a whole number, 1 or more. `prerequisites`, a list of `[a, b]` pairs.
- **Output:** `true` or `false`

## Examples

**Example 1**

```text
Input:  numCourses = 2, prerequisites = [[1, 0]]
Output: true
```

Take course 0, then course 1.

**Example 2**

```text
Input:  numCourses = 2, prerequisites = [[1, 0], [0, 1]]
Output: false
```

Course 1 needs course 0, and course 0 needs course 1. Neither can go first: that's a **cycle**.

**Example 3**

```text
Input:  numCourses = 4, prerequisites = [[1, 0], [2, 0], [3, 1], [3, 2]]
Output: true
```

One valid order is 0, 1, 2, 3.

## Solving it step by step

### Step 1: Understand

*"Can I put all the courses in an order where every course comes after its prerequisites?"* That's impossible exactly when some courses depend on each other in a **loop**.

### Step 2: Clarify

- Can a course have several prerequisites? *(Yes, like course 3 in Example 3.)*
- Can a course have none? *(Yes. Those are the ones you can start with.)*

### Step 3: Brute force

Try every possible order of the courses and check each one → **O(n!)**, hopeless beyond a handful of courses.

### Step 4: Spot the pattern

Think of it as a **graph**: each course is a node, and each prerequisite `[a, b]` is an arrow `b → a` ("b comes before a"). Then use **Kahn's algorithm** (a topological sort with BFS):

1. Count each course's unfinished prerequisites (its **in-degree**).
2. Start with the courses that have **none**: they can be taken now.
3. Each time you take a course, the courses that depended on it have one fewer prerequisite. Any that drop to **zero** can now be taken too.

If you manage to take every course, there's no cycle. Courses in a cycle never reach zero, so they're never taken.

### Step 5: Pseudocode

```text
1. graph = for each course, the list of courses that need it
2. inDegree = for each course, how many prerequisites it has
3. queue = every course with inDegree 0
4. taken = 0
5. while the queue isn't empty:
6.     course = take from the front of the queue; taken = taken + 1
7.     for each next course in graph[course]:
8.         take 1 from inDegree[next]
9.         if inDegree[next] is 0: add next to the queue
10. return taken == numCourses
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function canFinish(numCourses, prerequisites) {
  const graph = Array.from({ length: numCourses }, () => [])    // 1.
  const inDegree = new Array(numCourses).fill(0)                // 2.
  for (const [course, pre] of prerequisites) {
    graph[pre].push(course)                                     // pre → course
    inDegree[course]++
  }
  const queue = []                                              // 3.
  for (let i = 0; i < numCourses; i++) if (inDegree[i] === 0) queue.push(i)
  let taken = 0                                                 // 4.
  while (taken < queue.length) {                                // 5. read with an index: shift() is slow
    const course = queue[taken++]                               // 6.
    for (const next of graph[course]) {                         // 7.
      inDegree[next]--                                          // 8.
      if (inDegree[next] === 0) queue.push(next)                // 9.
    }
  }
  return taken === numCourses                                   // 10.
}
```

```python
from collections import deque

def can_finish(num_courses: int, prerequisites: list[list[int]]) -> bool:
    graph: list[list[int]] = [[] for _ in range(num_courses)]       # 1.
    in_degree = [0] * num_courses                                   # 2.
    for course, pre in prerequisites:
        graph[pre].append(course)                                   # pre → course
        in_degree[course] += 1
    queue = deque(i for i in range(num_courses) if in_degree[i] == 0)   # 3.
    taken = 0                                                       # 4.
    while queue:                                                    # 5.
        course = queue.popleft()                                    # 6.
        taken += 1
        for nxt in graph[course]:                                   # 7.
            in_degree[nxt] -= 1                                     # 8.
            if in_degree[nxt] == 0:                                 # 9.
                queue.append(nxt)
    return taken == num_courses                                     # 10.
```

```swift
func canFinish(_ numCourses: Int, _ prerequisites: [[Int]]) -> Bool {
    var graph = [[Int]](repeating: [], count: numCourses)           // 1.
    var inDegree = [Int](repeating: 0, count: numCourses)           // 2.
    for pair in prerequisites {
        let course = pair[0], pre = pair[1]
        graph[pre].append(course)                                   // pre → course
        inDegree[course] += 1
    }
    var queue = (0..<numCourses).filter { inDegree[$0] == 0 }       // 3.
    var taken = 0                                                   // 4.
    while taken < queue.count {                                     // 5. read with an index
        let course = queue[taken]                                   // 6.
        taken += 1
        for next in graph[course] {                                 // 7.
            inDegree[next] -= 1                                     // 8.
            if inDegree[next] == 0 { queue.append(next) }           // 9.
        }
    }
    return taken == numCourses                                      // 10.
}
```

```csharp
public bool CanFinish(int numCourses, int[][] prerequisites)
{
    var graph = new List<int>[numCourses];                          // 1.
    for (int i = 0; i < numCourses; i++) graph[i] = new List<int>();
    var inDegree = new int[numCourses];                             // 2.
    foreach (var p in prerequisites)
    {
        int course = p[0], pre = p[1];
        graph[pre].Add(course);                                     // pre → course
        inDegree[course]++;
    }
    var queue = new Queue<int>();                                   // 3.
    for (int i = 0; i < numCourses; i++) if (inDegree[i] == 0) queue.Enqueue(i);
    int taken = 0;                                                  // 4.
    while (queue.Count > 0)                                         // 5.
    {
        int course = queue.Dequeue();                               // 6.
        taken++;
        foreach (var next in graph[course])                         // 7.
        {
            inDegree[next]--;                                       // 8.
            if (inDegree[next] == 0) queue.Enqueue(next);           // 9.
        }
    }
    return taken == numCourses;                                     // 10.
}
```

### Step 7: Walk through

Example 3: `numCourses = 4`, `prerequisites = [[1, 0], [2, 0], [3, 1], [3, 2]]`

```text
graph:     0 → [1, 2]    1 → [3]    2 → [3]    3 → []
inDegree:  0: 0          1: 1       2: 1       3: 2
```

| Take | taken | inDegree changes | Added to queue |
|---|---|---|---|
| 0 | 1 | 1: 1 → 0, 2: 1 → 0 | 1, 2 |
| 1 | 2 | 3: 2 → 1 | |
| 2 | 3 | 3: 1 → 0 | 3 |
| 3 | 4 | | |

`taken` is 4 = `numCourses` → `true` ✅.

Example 2: both courses start with in-degree 1, so the queue starts **empty**, `taken` stays 0, and the answer is `false` ✅.

### Step 8: Complexity & pitfalls

- **Time O(V + E)** and **space O(V + E)**, for V courses and E prerequisites.
- **Pitfall:** getting the arrow backwards. `[a, b]` means **b → a** (b first).
- **Follow-up:** "return a valid order" (LeetCode 210): return the courses in the order you took them, or an empty list if `taken < numCourses`.

## Quick recap

- Dependencies → a directed graph.
- Kahn's algorithm: repeatedly take courses with no remaining prerequisites.
- If some courses never reach zero, there's a cycle and the answer is `false`.
