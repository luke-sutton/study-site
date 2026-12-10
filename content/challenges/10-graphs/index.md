# Graphs

> **Remember:** A graph is **nodes + connections**. Explore it with **DFS** (recursion or a stack) or **BFS** (a queue), and always keep track of **visited** nodes so you don't go round in circles. A grid is a graph too: each cell connects to its 4 neighbours.

## Spot it when…

- the input is a **grid** (a map, a maze, an image)
- you're given **pairs** that link things together (friends, flights, prerequisites)
- the problem asks about **connected groups**, **reachability**, **shortest paths** or an **order** that respects dependencies

## How it works

Most graph problems arrive in one of two forms:

```text
A grid                      A list of connections (edges)
1 1 0                       [[1, 0], [2, 1]]   means 0 → 1 → 2
0 1 0
0 0 1
```

For a list of connections, first build an **adjacency list**: for each node, the list of nodes it connects to.

```text
edges [[1, 0], [2, 1]]   →   0: [1]
                             1: [2]
                             2: []
```

Then explore:

| | DFS | BFS |
|---|---|---|
| How | go as deep as possible, then back up | visit everything 1 step away, then 2 steps… |
| Tool | recursion or a stack | a queue |
| Good for | counting groups, flood fill, detecting cycles | shortest path (unweighted), ordering by levels |

Either way, mark each node **visited** when you first reach it, so it's only processed once. That makes both O(V + E): every node (V) and every connection (E) once.
