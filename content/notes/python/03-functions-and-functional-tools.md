# Functions, Scope, Decorators & Generators

> **Remember:** Functions are **objects** — you can pass them around, return them and wrap them. Never use a **mutable default argument** like `def f(items=[])`.

## Defining functions

```python
def greet(name: str, greeting: str = "Hello") -> str:
    """Return a greeting. (This is a docstring.)"""
    return f"{greeting}, {name}!"

greet("Ann")                       # positional
greet(greeting="Hi", name="Bo")    # keyword arguments, any order
```

A function without `return` returns `None`.

## Flexible arguments

```python
def log(message, *args, level="info", **kwargs):
    print(level, message, args, kwargs)

log("hi", 1, 2, level="warn", user="ann")
# warn hi (1, 2) {'user': 'ann'}
```

| Syntax | Collects |
|---|---|
| `*args` | Extra **positional** arguments into a tuple |
| `**kwargs` | Extra **keyword** arguments into a dict |
| `*` alone | Everything after must be keyword-only: `def f(a, *, b)` |
| `/` | Everything before is positional-only: `def f(a, /, b)` |

Unpacking when **calling**: `f(*my_list)`, `f(**my_dict)`.

## The mutable default argument trap

```python
def add_item(item, items=[]):     # ❌ the list is created ONCE, when the function is defined
    items.append(item)
    return items

add_item(1)   # [1]
add_item(2)   # [1, 2]  — surprise!

def add_item(item, items=None):   # ✅
    if items is None:
        items = []
    items.append(item)
    return items
```

## Scope: LEGB

Python looks up names in this order: **L**ocal → **E**nclosing function → **G**lobal (module) → **B**uilt-in.

```python
count = 0
def increment():
    global count        # needed to ASSIGN to a module-level variable
    count += 1

def outer():
    total = 0
    def inner():
        nonlocal total  # needed to ASSIGN to the enclosing function's variable
        total += 1
    inner()
    return total
```

Reading an outer variable needs no keyword; **assigning** to it does.

## Lambdas

Small anonymous functions — a single expression:

```python
square = lambda x: x * x
sorted(users, key=lambda u: (u.last_name, u.first_name))
```

## Closures

```python
def make_multiplier(factor):
    def multiply(n):
        return n * factor     # remembers `factor`
    return multiply

double = make_multiplier(2)
double(5)   # 10
```

## Decorators

A decorator is a function that **takes a function and returns a new function**, usually adding behaviour around it.

```python
import functools, time

def timer(func):
    @functools.wraps(func)            # keep the original name and docstring
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        result = func(*args, **kwargs)
        print(f"{func.__name__} took {time.perf_counter() - start:.3f}s")
        return result
    return wrapper

@timer                    # same as: slow_add = timer(slow_add)
def slow_add(a, b):
    time.sleep(1)
    return a + b
```

Built-in and common decorators: `@staticmethod`, `@classmethod`, `@property`, `@functools.lru_cache` / `@functools.cache` (memoisation), `@dataclass`, Flask/FastAPI's `@app.get("/")`.

```python
@functools.cache
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)
```

## Iterators & generators

An **iterable** can be looped over (`list`, `str`, `dict`, files). An **iterator** produces values one at a time via `next()`.

A **generator** function uses `yield` to produce values **lazily** — one at a time, without building a whole list in memory:

```python
def read_large_file(path):
    with open(path) as f:
        for line in f:
            yield line.strip()

for line in read_large_file("huge.log"):   # memory stays small
    ...

def countdown(n):
    while n > 0:
        yield n
        n -= 1

gen = countdown(3)
next(gen)   # 3
next(gen)   # 2
list(gen)   # [1]  — a generator can only be consumed once
```

`yield from other_generator` delegates to another iterable.

### `itertools` highlights

```python
from itertools import chain, islice, groupby, product, permutations, combinations, count
list(islice(count(10), 3))          # [10, 11, 12]
list(chain([1, 2], [3]))            # [1, 2, 3]
list(combinations("ABC", 2))        # [('A','B'), ('A','C'), ('B','C')]
```

## Quick recap

- Default args are evaluated **once** — use `None` for mutable defaults.
- `*args` → tuple, `**kwargs` → dict; `*` and `/` for keyword/positional-only.
- LEGB scope; `global` / `nonlocal` to assign outer variables.
- Decorators wrap functions; use `functools.wraps`; `@cache` memoises.
- Generators (`yield`) are lazy and single-use.
