# Collections

> **Remember:** **list** = ordered and changeable, **tuple** = ordered and fixed, **dict** = key → value, **set** = unique values.

## Lists

```python
fruits = ["apple", "banana"]
fruits[0], fruits[-1]          # first, last
fruits.append("cherry")        # add to end
fruits.insert(0, "kiwi")       # add at index
fruits.extend(["fig", "lime"]) # add several
fruits.remove("banana")        # remove first match (ValueError if missing)
last = fruits.pop()            # remove + return last (or pop(i))
del fruits[0]
len(fruits)
"apple" in fruits              # membership (O(n))
fruits.index("fig")            # position (ValueError if missing)
fruits.count("fig")
fruits[1:3]                    # slice → new list
```

### Sorting

```python
nums = [3, 1, 2]
nums.sort()                          # in place — returns None!
nums.sort(reverse=True)
ordered = sorted(nums)               # new list
by_age = sorted(people, key=lambda p: p["age"])
```

> **Gotcha:** `x = items.sort()` sets `x` to `None`. Use `sorted(items)` for a new list.

## Tuples

```python
point = (3, 4)
x, y = point                   # unpacking
single = (5,)                  # one-item tuple needs a comma
a, b = b, a                    # swap two variables
```

Tuples can't change, are hashable (usable as dict keys) and suit fixed records. `typing.NamedTuple` adds field names.

## Dictionaries

```python
user = {"name": "Ann", "age": 30}
user["email"] = "ann@example.com"   # add / update
user["name"]                        # KeyError if missing
user.get("phone")                   # None if missing
user.get("phone", "n/a")            # with a default
user.setdefault("tags", []).append("vip")
del user["age"]
user.pop("email", None)             # remove, no error if missing
"name" in user                      # checks keys (O(1))
user.keys(), user.values(), user.items()
merged = defaults | overrides       # merge (3.9+), right side wins
```

Dicts keep **insertion order** (3.7+). Keys must be **hashable**: strings, numbers, tuples — not lists.

## Sets

```python
tags = {"python", "web"}
tags.add("api")
tags.discard("web")              # no error if missing
"api" in tags                    # fast membership
unique = set([1, 2, 2, 3])       # {1, 2, 3}
empty = set()                    # NOT {} — that's an empty dict

a | b   # union      a & b   # intersection
a - b   # difference a ^ b   # in one but not both
```

## The `collections` module

```python
from collections import defaultdict, Counter, deque

groups = defaultdict(list)
groups["fruit"].append("apple")          # missing keys start as []

Counter("mississippi").most_common(2)    # [('i', 4), ('s', 4)]

queue = deque([1, 2, 3])
queue.append(4); queue.popleft()         # O(1) at both ends
```

## Which one?

| Need | Use |
|---|---|
| Ordered items you'll change | `list` |
| Fixed record / dict key | `tuple` |
| Look things up by key | `dict` |
| Uniqueness / fast "is it in there?" | `set` |
| Queue | `collections.deque` |
| Counting | `collections.Counter` |
| Grouping | `collections.defaultdict(list)` |

## Copying

```python
b = a              # same object!
c = a.copy()       # shallow copy (also list(a), a[:], dict(a))
import copy
d = copy.deepcopy(a)
```

### Making a grid of lists

`*` repeats **references**, not copies. For numbers that doesn't matter, but for lists inside a list every row ends up being the same list:

```python
rows = [[0] * 3] * 2
rows[0][0] = 1
print(rows)    # [[1, 0, 0], [1, 0, 0]]  both rows changed!

rows = [[0] * 3 for _ in range(2)]   # a comprehension makes a new list each time
rows[0][0] = 1
print(rows)    # [[1, 0, 0], [0, 0, 0]]
```

## Useful built-ins

```python
len(x), sum(nums), min(nums), max(nums, key=abs)
any(n > 10 for n in nums), all(n > 0 for n in nums)
list(zip([1, 2], ["a", "b"]))     # [(1, 'a'), (2, 'b')]
list(map(str, nums)), list(filter(None, values))
```

## Quick recap

- `list.sort()` returns None; `sorted()` returns a new list.
- `.get()` avoids KeyError; `|` merges dicts.
- `set()` for an empty set; sets give fast membership tests.
- `defaultdict`, `Counter`, `deque` from `collections`.
- Build a grid with `[[0] * 3 for _ in range(2)]`, not `[[0] * 3] * 2`.
