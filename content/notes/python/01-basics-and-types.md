# Python Basics & Types

> **Remember:** Python is **dynamically typed** and **strongly typed**: variables don't have fixed types, but Python won't silently convert between unrelated types (`'5' + 1` is an error). **Indentation is syntax.**

## Running Python

```bash
python3 --version
python3 script.py          # run a file
python3                    # interactive REPL
python3 -m venv .venv      # create a virtual environment (see the tooling page)
```

## Syntax basics

```python
# Comments start with a hash
name = "Ann"                 # no 'let' / 'var' / semicolons
age = 30

if age >= 18:                # colon, then an indented block (4 spaces)
    print(f"{name} is an adult")
elif age >= 13:
    print("Teenager")
else:
    print("Child")
```

- Blocks are defined by **indentation**, not braces. Mixing tabs and spaces causes errors.
- Naming: `snake_case` for variables and functions, `PascalCase` for classes, `UPPER_CASE` for constants.
- **PEP 8** is the official style guide (tools like **Black** or **Ruff** format to it automatically).

## Built-in types

| Type | Example | Mutable? |
|---|---|---|
| `int` | `42`, `1_000_000` | No |
| `float` | `3.14`, `1e-3` | No |
| `complex` | `2 + 3j` | No |
| `bool` | `True`, `False` (capitalised) | No |
| `str` | `'hi'`, `"hi"`, `"""multi-line"""` | No |
| `NoneType` | `None` | — |
| `list` | `[1, 2, 3]` | **Yes** |
| `tuple` | `(1, 2, 3)` | No |
| `dict` | `{"a": 1}` | **Yes** |
| `set` | `{1, 2, 3}` | **Yes** |
| `frozenset` | `frozenset({1, 2})` | No |
| `bytes` | `b"raw"` | No |

```python
type(42)            # <class 'int'>
isinstance(42, int) # True — prefer this for checks
int("42"), float("3.5"), str(42), bool(0)   # conversions
```

`int` has **arbitrary precision** — no overflow: `2 ** 100` just works.

## Operators

```python
7 / 2      # 3.5   true division always gives a float
7 // 2     # 3     floor division
7 % 2      # 1     remainder
2 ** 10    # 1024  power
a == b     # equal values
a is b     # same object (use for None: `x is None`)
x and y, x or y, not x     # words, not && || !
1 < x < 10                  # chained comparisons
```

> **Gotcha:** Use `is` only for `None`, `True`/`False` singletons. `==` compares values; `is` compares identity.

## Truthiness

Falsy values: `False`, `None`, `0`, `0.0`, `''`, `[]`, `()`, `{}`, `set()`, `range(0)`. Everything else is truthy.

```python
if not items:        # Pythonic "is empty" check
    print("Nothing here")
```

## Strings

```python
name = "Ann"
f"Hello {name}, 2 + 2 = {2 + 2}"     # f-string (preferred formatting)
f"{price:.2f}", f"{n:,}", f"{x!r}"    # format specs: 2 dp, thousands separator, repr

s = "Hello, World"
s.lower(), s.upper(), s.strip(), s.split(", "), ", ".join(["a", "b"])
s.replace("World", "Python"), s.startswith("He"), "World" in s
len(s)
s[0], s[-1], s[0:5], s[::-1]          # index, last, slice, reversed
```

Strings are **immutable** — methods return new strings.

## Slicing

`sequence[start:stop:step]` — `stop` is **exclusive**. Works on strings, lists and tuples.

```python
nums = [0, 1, 2, 3, 4, 5]
nums[1:4]    # [1, 2, 3]
nums[:3]     # [0, 1, 2]
nums[-2:]    # [4, 5]
nums[::2]    # [0, 2, 4]
nums[::-1]   # reversed copy
```

## Control flow

```python
for i in range(5):              # 0..4
    ...
for i in range(2, 10, 2):       # 2, 4, 6, 8
    ...
for index, fruit in enumerate(["apple", "pear"]):
    print(index, fruit)
for name, score in zip(names, scores):
    ...

while count < 10:
    count += 1                  # no ++ in Python
    if count == 5:
        continue
    if count == 8:
        break
else:
    print("runs if the loop wasn't broken")   # loops can have else!

# match statement (Python 3.10+) — structural pattern matching
match command.split():
    case ["go", direction]:
        move(direction)
    case ["quit" | "exit"]:
        quit()
    case _:
        print("Unknown")
```

Ternary: `label = "adult" if age >= 18 else "minor"`

Walrus operator (3.8+): `if (n := len(items)) > 10: print(n)`

## Input / output

```python
name = input("Your name? ")    # always returns a string
print("Hi", name, sep=" ", end="\n")
```

## Quick recap

- Indentation defines blocks; `snake_case`; PEP 8.
- `/` gives a float, `//` floors, `**` is power.
- Lists, dicts and sets are mutable; str, tuple, int are not.
- f-strings for formatting; slicing `[start:stop:step]` with exclusive stop.
- `is None`, not `== None`.
