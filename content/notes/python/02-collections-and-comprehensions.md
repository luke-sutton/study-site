# Collections & Comprehensions

> **Remember:** **list** = ordered and changeable, **tuple** = ordered and fixed, **dict** = key → value, **set** = unique items. Comprehensions build them in one readable line.

## Lists

```python
fruits = ["apple", "banana"]
fruits.append("cherry")         # add to end
fruits.insert(0, "kiwi")        # add at index
fruits.extend(["fig", "lime"])  # add many
fruits.remove("banana")         # remove first match (ValueError if missing)
last = fruits.pop()             # remove and return last (or pop(i))
fruits.sort()                   # sorts IN PLACE, returns None
ordered = sorted(fruits, key=len, reverse=True)   # returns a NEW list
fruits.index("kiwi"), fruits.count("fig"), len(fruits)
"apple" in fruits               # membership: O(n) for lists
```

> **Gotcha:** `list.sort()` returns `None`. `x = items.sort()` sets `x` to `None`. Use `sorted(items)` for a new list.

## Tuples

```python
point = (3, 4)
x, y = point                     # unpacking
single = (5,)                    # one-item tuple needs a trailing comma
first, *rest = [1, 2, 3, 4]      # first = 1, rest = [2, 3, 4]
a, b = b, a                      # swap
```

Tuples are immutable, hashable (if their contents are) so they can be dict keys, and slightly faster than lists. Use them for fixed records.

`namedtuple` / `typing.NamedTuple` give tuples named fields: `p.x`, `p.y`.

## Dictionaries

```python
user = {"name": "Ann", "age": 30}
user["email"] = "ann@example.com"      # add / update
user["name"]                            # KeyError if missing
user.get("phone")                       # None if missing
user.get("phone", "n/a")                # default
user.setdefault("tags", []).append("vip")
del user["age"]
user.pop("email", None)

for key, value in user.items(): ...
user.keys(), user.values()
"name" in user                          # checks KEYS, O(1)

merged = defaults | overrides           # merge (3.9+); right side wins
merged = {**defaults, **overrides}      # older equivalent
```

Since Python 3.7, dicts **keep insertion order**. Keys must be **hashable** (immutable): str, int, tuple — not lists.

### Handy dict helpers (`collections`)

```python
from collections import defaultdict, Counter, OrderedDict, deque

groups = defaultdict(list)
groups["fruit"].append("apple")         # no KeyError: missing keys get list()

Counter("mississippi").most_common(2)   # [('i', 4), ('s', 4)]

q = deque([1, 2, 3])
q.appendleft(0); q.popleft()            # O(1) at both ends — use for queues
```

## Sets

```python
tags = {"python", "web"}
tags.add("api")
tags.discard("web")                     # no error if missing
"api" in tags                           # O(1)
unique = set([1, 2, 2, 3])              # {1, 2, 3}
empty = set()                           # NOT {} — that's an empty dict!

a | b    # union
a & b    # intersection
a - b    # difference
a ^ b    # symmetric difference
```

## Choosing a collection

| Need | Use |
|---|---|
| Ordered items you'll change | `list` |
| Fixed record / dict key | `tuple` |
| Look up by key | `dict` |
| Uniqueness / fast membership tests | `set` |
| Queue (add/remove at ends) | `collections.deque` |
| Counting | `collections.Counter` |

## Comprehensions

```python
squares = [n * n for n in range(10)]
evens = [n for n in nums if n % 2 == 0]
labels = ["even" if n % 2 == 0 else "odd" for n in nums]   # if/else goes BEFORE for
pairs = [(x, y) for x in range(3) for y in range(3)]       # nested loops

name_lengths = {name: len(name) for name in names}          # dict comprehension
unique_lengths = {len(name) for name in names}              # set comprehension
total = sum(n * n for n in range(1_000_000))                # generator expression — lazy, no list built
```

> **Tip:** If a comprehension needs more than one `if` or two `for`s, a normal loop is usually clearer.

## Useful built-ins

```python
len(x), sum(nums), min(nums), max(nums, key=abs)
sorted(people, key=lambda p: p["age"])
any(n > 10 for n in nums), all(n > 0 for n in nums)
list(map(str, nums)), list(filter(None, values))
list(zip([1, 2], ["a", "b"]))           # [(1, 'a'), (2, 'b')]
list(enumerate(["a", "b"], start=1))    # [(1, 'a'), (2, 'b')]
reversed(seq), range(start, stop, step)
```

## Copying

```python
a = [1, [2, 3]]
b = a              # same list!
c = a.copy()       # shallow copy (also list(a), a[:])
import copy
d = copy.deepcopy(a)   # fully independent
```

## Quick recap

- `list.sort()` mutates and returns None; `sorted()` returns a new list.
- Dicts keep insertion order; `.get()` avoids KeyError; `|` merges.
- `set()` for an empty set; sets give O(1) membership.
- `defaultdict`, `Counter`, `deque` from `collections`.
- Comprehensions for lists, dicts, sets; generator expressions for laziness.
