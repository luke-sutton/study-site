# Variables & Data Types

> **Remember:** Python is **dynamically typed** (a variable can hold any type) but **strongly typed** (`"5" + 1` is an error, not `"51"`). Assigning a name just points it at an object.

## Variables

```python
name = "Ann"          # no declaration keyword
age = 30
age = "thirty"        # allowed — the name now points at a string
x, y = 1, 2           # multiple assignment
a = b = 0             # same value to several names
MAX_RETRIES = 3       # constant by convention (not enforced)
```

## Built-in types

| Type | Example | Mutable? |
|---|---|---|
| `int` | `42`, `1_000_000` | No |
| `float` | `3.14`, `1e-3` | No |
| `complex` | `2 + 3j` | No |
| `bool` | `True`, `False` (capitalised) | No |
| `str` | `"hi"` | No |
| `NoneType` | `None` — "no value" | — |
| `list` | `[1, 2, 3]` | **Yes** |
| `tuple` | `(1, 2, 3)` | No |
| `dict` | `{"a": 1}` | **Yes** |
| `set` | `{1, 2, 3}` | **Yes** |
| `bytes` | `b"raw"` | No |

`int` has unlimited size — `2 ** 100` just works. (Collections are covered on the *Collections* page.)

## Checking types

```python
type(42)                  # <class 'int'>
isinstance(42, int)       # True — prefer this
isinstance(x, (int, float))
```

## Converting types

```python
int("42")       # 42
int(3.9)        # 3 (truncates)
float("3.5")    # 3.5
str(42)         # "42"
bool(0)         # False
list("abc")     # ['a', 'b', 'c']
int("abc")      # ValueError
```

## Mutable vs immutable

Assignment never copies — two names can point at the **same** object:

```python
a = [1, 2]
b = a
b.append(3)      # a is now [1, 2, 3] too
c = a.copy()     # a separate list
```

Immutable objects (numbers, strings, tuples) can't change, so "changing" them creates a new object.

## None

`None` means "no value". Check it with `is`:

```python
result = None
if result is None:
    print("nothing yet")
```

## Truthiness

Falsy: `False`, `None`, `0`, `0.0`, `""`, `[]`, `()`, `{}`, `set()`. Everything else is truthy.

```python
if not items:
    print("empty")
```

## Numbers

```python
round(2.675, 2)    # 2.67 (floating point!)
abs(-5), max(1, 5), min(1, 5), pow(2, 3)
import math; math.sqrt(16), math.floor(2.7), math.ceil(2.1)
from decimal import Decimal; Decimal("0.1") + Decimal("0.2")   # exact: 0.3 — use for money
```

## Type hints

Optional annotations that document types and let tools like **mypy** check them. They are **not enforced at runtime**.

```python
name: str = "Ann"
scores: list[int] = [90, 85]
lookup: dict[str, float] = {}
maybe: int | None = None
```

## Quick recap

- No declaration keyword; names point at objects.
- `int`, `float`, `bool`, `str`, `None` + collections.
- Lists, dicts and sets are mutable; str, int, tuple aren't.
- `isinstance` for checks; `is None` for None.
- Type hints document types but aren't enforced.
