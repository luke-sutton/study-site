# Interview Questions

> **Remember:** Algorithm theory questions check you can **compare data structures and complexities**. For hands-on problems, see [Coding Challenges](/challenges), which walks through solving problems step by step.

### What is Big O notation?
A way to describe how running time (or memory) **grows with input size**, ignoring constants. O(1) < O(log n) < O(n) < O(n log n) < O(n²) < O(2ⁿ). → [Big O](/notes/algorithms/big-o)

### Array vs linked list?
Arrays give O(1) access by index and are cache-friendly, but inserting in the middle is O(n). Linked lists insert/remove in O(1) at a known node but need O(n) to find an item. → [Data Structures](/notes/algorithms/data-structures)

### How does a hash table work?
A hash function maps each key to a bucket, giving O(1) average lookups. Collisions are handled by chaining or open addressing; many collisions degrade to O(n).

### Stack vs queue?
A stack is **LIFO** (undo, call stack, DFS); a queue is **FIFO** (job processing, BFS).

### What is a binary search tree?
A tree where left < node < right, giving O(log n) operations **if balanced** (O(n) if it degenerates into a line). In-order traversal returns sorted values.

### What is a heap used for?
A priority queue — O(1) to peek the min/max, O(log n) to insert/remove. Used for "top K" problems and Dijkstra.

### Compare sorting algorithms.
Merge sort: O(n log n) always, stable, O(n) space. Quick sort: O(n log n) average, O(n²) worst, in place. Insertion sort: O(n²) but great for small or nearly sorted data. → [Searching & Sorting](/notes/algorithms/searching-and-sorting)

### What does it mean for a sort to be stable?
Equal elements keep their original order — important when sorting by multiple keys.

### How does binary search work and what does it need?
It needs **sorted** data; compare with the middle element and discard half each step → O(log n).

### BFS vs DFS?
BFS uses a queue, explores level by level, and finds the **shortest path in unweighted graphs**. DFS uses a stack/recursion and goes deep first — good for exploring, cycle detection and topological sort. → [Recursion, Graphs & DP](/notes/algorithms/recursion-graphs-dp)

### What is dynamic programming?
Solving problems with **overlapping subproblems** and **optimal substructure** by storing results — top-down with memoisation or bottom-up with tabulation.

### Greedy vs dynamic programming?
Greedy takes the best local choice and never reconsiders — fast but only correct for some problems. DP considers all sub-solutions — correct when greedy fails (e.g. coin change with coins {1, 3, 4}).

### What is recursion and what's the risk?
A function calling itself with a base case. Deep recursion can overflow the call stack; any recursion can be rewritten with a loop and an explicit stack.

## Quick recap

- Big O ordering; arrays vs linked lists; hash tables; stack vs queue.
- BST, heaps; sorting trade-offs and stability; binary search.
- BFS vs DFS; DP vs greedy; recursion risks.
