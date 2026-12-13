# Functions

> **Remember:** Define functions with `def`. Functions are objects — you can pass them around and return them. **Never use a mutable default argument** like `def f(items=[])`.

## Defining and calling

```python
def greet(name: str, greeting: str = "Hello") -> str:
    """Return a greeting. (This is a docstring.)"""
    return f"{greeting}, {name}!"

greet("Ann")                        # positional argument
greet("Ann", "Hi")
greet(greeting="Hi", name="Bo")     # keyword arguments, any order
```

A function without `return` returns `None`.

## Returning several values

```python
def min_max(nums):
    return min(nums), max(nums)     # returns a tuple

low, high = min_max([3, 1, 4])      # unpack it
```

## Flexible arguments

```python
def log(message, *args, level="info", **kwargs):
    print(level, message, args, kwargs)

log("hi", 1, 2, level="warn", user="ann")
# warn hi (1, 2) {'user': 'ann'}
```

| Syntax | Collects / means |
|---|---|
| `*args` | Extra positional arguments → a **tuple** |
| `**kwargs` | Extra keyword arguments → a **dict** |
| `*` on its own | Everything after it must be passed by keyword: `def f(a, *, b)` |
| `/` | Everything before it must be positional: `def f(a, /, b)` |

Unpack when calling: `f(*my_list)`, `f(**my_dict)`.

## The mutable default argument trap

```python
def add_item(item, items=[]):        # ❌ the list is created ONCE
    items.append(item)
    return items

add_item(1)   # [1]
add_item(2)   # [1, 2] — the same list again!

def add_item(item, items=None):      # ✅
    if items is None:
        items = []
    items.append(item)
    return items
```

## Scope (LEGB)

Python looks names up in this order: **L**ocal → **E**nclosing function → **G**lobal (module) → **B**uilt-in.

```python
count = 0
def increment():
    global count       # needed to ASSIGN to a module-level name
    count += 1

def outer():
    total = 0
    def inner():
        nonlocal total # needed to ASSIGN to the enclosing function's name
        total += 1
    inner()
    return total
```

Reading an outer variable needs no keyword; **assigning** does.

## Lambdas

Small one-expression anonymous functions:

```python
square = lambda x: x * x
sorted(users, key=lambda u: u.age)
```

### Late binding in loops

A function looks up the variables it uses from outside **when it is called**, not when it is made. So functions created in a loop all see the loop variable's **last** value:

```python
funcs = [lambda: i for i in range(3)]
print([f() for f in funcs])   # [2, 2, 2]

funcs = [lambda i=i: i for i in range(3)]   # fix: a default captures the value now
print([f() for f in funcs])   # [0, 1, 2]
```

The same happens with `def` inside a loop. Default values are worked out once, when the function is made, which is why `i=i` fixes it.

## Functions as values

```python
def apply(func, value):
    return func(value)

apply(str.upper, "hi")           # 'HI'

def make_multiplier(factor):     # returns a function (a closure)
    def multiply(n):
        return n * factor
    return multiply

double = make_multiplier(2)
double(5)                        # 10
```

## Recursion

```python
def factorial(n: int) -> int:
    if n <= 1:                   # base case
        return 1
    return n * factorial(n - 1)
```

Python's default recursion limit is about 1000 calls — use loops for deep iteration.

## Docstrings and type hints

```python
def area(width: float, height: float) -> float:
    """Calculate the area of a rectangle.

    Args:
        width: The width in metres.
        height: The height in metres.
    """
    return width * height

help(area)    # shows the docstring
```

## Quick recap

- `def name(params) -> type:`; no `return` means `None`.
- Defaults, keyword arguments, `*args` (tuple), `**kwargs` (dict).
- Use `None` for mutable defaults.
- LEGB scope; `global` / `nonlocal` only to assign.
- Lambdas for tiny functions; functions can be passed and returned.
- Functions made in a loop see the variable's last value (late binding); fix with `i=i`.
