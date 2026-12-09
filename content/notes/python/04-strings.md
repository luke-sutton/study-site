# Strings

> **Remember:** Strings are **immutable** sequences of characters. Use **f-strings** to build them, and slicing `s[start:stop:step]` to cut them up.

## Creating strings

```python
single = 'Hello'
double = "Hello"
multi = """Line one
Line two"""
raw = r"C:\new\folder"           # raw string: backslashes aren't escapes
name = "Ann"
greeting = f"Hello, {name}! 2 + 2 = {2 + 2}"   # f-string
```

## f-string formatting

```python
price = 1234.5
f"{price:.2f}"        # '1234.50'   2 decimal places
f"{price:,.2f}"       # '1,234.50'  thousands separator
f"{0.256:.0%}"        # '26%'
f"{42:05d}"           # '00042'     zero-padded
f"{'hi':>10}"         # '        hi' right-aligned
f"{name!r}"           # "'Ann'"     repr
f"{price=}"           # 'price=1234.5' — handy for debugging
```

## Indexing and slicing

```python
s = "Python"
s[0]        # 'P'
s[-1]       # 'n'   — negative counts from the end
s[0:2]      # 'Py'  — stop is exclusive
s[2:]       # 'thon'
s[:-1]      # 'Pytho'
s[::2]      # 'Pto' — every second character
s[::-1]     # 'nohtyP' — reversed
len(s)      # 6
```

## Common methods

| Method | Example | Result |
|---|---|---|
| `upper()` / `lower()` | `"Hi".upper()` | `'HI'` |
| `title()` / `capitalize()` | `"hello world".title()` | `'Hello World'` |
| `strip()` / `lstrip()` / `rstrip()` | `"  hi  ".strip()` | `'hi'` |
| `split(sep)` | `"a,b,c".split(",")` | `['a', 'b', 'c']` |
| `sep.join(list)` | `", ".join(["a", "b"])` | `'a, b'` |
| `replace(a, b)` | `"a-b-c".replace("-", "+")` | `'a+b+c'` (all) |
| `find(x)` / `index(x)` | `"hello".find("l")` | `2` (`find` → -1 if missing; `index` raises) |
| `count(x)` | `"banana".count("a")` | `3` |
| `startswith(x)` / `endswith(x)` | `"file.py".endswith(".py")` | `True` |
| `isdigit()` / `isalpha()` / `isspace()` | `"123".isdigit()` | `True` |
| `zfill(n)` | `"5".zfill(3)` | `'005'` |

```python
"ell" in "hello"     # True — substring check
```

## Strings are immutable

```python
s = "hello"
s[0] = "H"          # TypeError
s = "H" + s[1:]     # build a new string instead
```

Building big strings in a loop? Collect parts in a list and `"".join(parts)` — it's much faster than repeated `+=`.

## Comparing

```python
"apple" == "apple"                  # True (case-sensitive)
"apple" < "banana"                  # True (alphabetical by code point)
a.lower() == b.lower()              # case-insensitive
a.casefold() == b.casefold()        # better for international text
```

## Regular expressions

```python
import re
re.search(r"\d+", "Order 42")             # match object (or None)
re.findall(r"\d+", "a1 b22 c333")         # ['1', '22', '333']
re.sub(r"\s+", " ", "too   many  spaces") # 'too many spaces'
re.fullmatch(r"[A-Z]{3}", "ABC")          # whole-string match
```

## Bytes vs str

`str` is text (Unicode); `bytes` is raw data. Convert with `"é".encode("utf-8")` and `b"...".decode("utf-8")`.

## Quick recap

- f-strings with format specs: `f"{x:.2f}"`, `f"{n:,}"`.
- Slicing `[start:stop:step]`, stop exclusive; `[::-1]` reverses.
- `split`, `join`, `strip`, `replace`, `find`, `startswith`.
- Immutable — build with `"".join(parts)` in loops.
