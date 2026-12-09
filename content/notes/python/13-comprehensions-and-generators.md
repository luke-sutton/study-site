# Comprehensions & Generators

> **Remember:** Comprehensions build lists, dicts and sets in one readable line. **Generators** produce values **lazily**, one at a time — perfect for big data or infinite sequences.

## List comprehensions

```python
squares = [n * n for n in range(10)]
evens = [n for n in nums if n % 2 == 0]                  # filter: if goes AFTER
labels = ["even" if n % 2 == 0 else "odd" for n in nums] # if/else goes BEFORE for
pairs = [(x, y) for x in range(3) for y in range(3)]     # nested loops
flat = [item for row in matrix for item in row]          # flatten a 2-D list
```

Reads as: *"give me `expression` for each `item` in `iterable` if `condition`"*.

The equivalent loop:

```python
evens = []
for n in nums:
    if n % 2 == 0:
        evens.append(n)
```

## Dict and set comprehensions

```python
lengths = {name: len(name) for name in names}
inverted = {v: k for k, v in mapping.items()}
unique_lengths = {len(name) for name in names}
```

> **Tip:** If a comprehension needs more than two `for`s or a complicated condition, a normal loop is clearer.

## Generator expressions

Use round brackets instead of square — values are produced on demand, no list is built:

```python
total = sum(n * n for n in range(1_000_000))    # tiny memory use
any(word.startswith("a") for word in words)      # stops at the first match
```

## Generator functions

A function containing `yield` returns a **generator**. Each `next()` runs until the next `yield`, then pauses:

```python
def countdown(n):
    while n > 0:
        yield n
        n -= 1

for x in countdown(3):
    print(x)                 # 3, 2, 1

gen = countdown(2)
next(gen)                    # 2
next(gen)                    # 1
next(gen)                    # StopIteration
```

### Why generators?

```python
def read_lines(path):
    with open(path) as f:
        for line in f:
            yield line.strip()      # one line in memory at a time

def fibonacci():                    # infinite sequence
    a, b = 0, 1
    while True:
        yield a
        a, b = b, a + b

from itertools import islice
list(islice(fibonacci(), 10))       # first 10 numbers
```

> **Gotcha:** A generator can only be consumed **once**. Loop over it a second time and you get nothing.

`yield from other` delegates to another iterable.

## Iterables vs iterators

- **Iterable** — something you can loop over (has `__iter__`): list, str, dict, file, generator.
- **Iterator** — the object that produces the next value (has `__next__`). `iter(x)` gets one from an iterable.

## itertools highlights

```python
from itertools import chain, islice, count, cycle, groupby, product, permutations, combinations
list(chain([1, 2], [3]))             # [1, 2, 3]
list(islice(count(10), 3))           # [10, 11, 12]
list(combinations("ABC", 2))         # [('A','B'), ('A','C'), ('B','C')]
list(product([0, 1], repeat=2))      # [(0,0), (0,1), (1,0), (1,1)]
```

## Quick recap

- `[expr for x in items if cond]`; `{k: v for ...}`; `{x for ...}`.
- `(expr for x in items)` is a lazy generator expression.
- `yield` makes a generator function; generators are single-use.
- `itertools` for chaining, slicing and combinations.
