# Errors, Files, Modules, Typing & Tooling

> **Remember:** Python prefers **EAFP** — "Easier to Ask Forgiveness than Permission": try the operation and handle the exception, rather than checking everything first. Always use a **virtual environment** per project.

## Exceptions

```python
try:
    value = int(user_input)
    result = 100 / value
except ValueError:
    print("Not a number")
except ZeroDivisionError as e:
    print("Can't divide by zero:", e)
except (TypeError, KeyError):
    ...
else:
    print("Runs only if no exception happened")
finally:
    print("Always runs (clean-up)")
```

```python
class InsufficientFundsError(Exception):
    """Raised when a withdrawal exceeds the balance."""

def withdraw(amount):
    if amount > balance:
        raise InsufficientFundsError(f"Need {amount}, have {balance}")

try:
    load_config()
except FileNotFoundError as e:
    raise ConfigError("Config missing") from e    # chain exceptions, keep the cause
```

- Catch **specific** exceptions. A bare `except:` also catches `KeyboardInterrupt` and hides bugs.
- `raise` on its own re-raises the current exception.
- Common built-ins: `ValueError`, `TypeError`, `KeyError`, `IndexError`, `AttributeError`, `FileNotFoundError`, `ImportError`, `StopIteration`.

## Context managers and files

```python
with open("data.txt", "r", encoding="utf-8") as f:   # file is closed automatically, even on errors
    for line in f:
        print(line.rstrip())

with open("out.txt", "w", encoding="utf-8") as f:     # "w" overwrite, "a" append, "rb"/"wb" binary
    f.write("hello\n")

from pathlib import Path
path = Path("reports") / "2024.csv"                     # modern path handling
path.exists(), path.read_text(), path.parent.mkdir(parents=True, exist_ok=True)
```

Write your own with `__enter__`/`__exit__` or the simpler `@contextlib.contextmanager`:

```python
from contextlib import contextmanager

@contextmanager
def timer():
    start = time.perf_counter()
    yield
    print(time.perf_counter() - start)
```

### JSON and CSV

```python
import json, csv
data = json.loads('{"a": 1}')       # str → dict
text = json.dumps(data, indent=2)   # dict → str
with open("people.csv", newline="") as f:
    for row in csv.DictReader(f):
        print(row["name"])
```

## Modules and packages

```python
import math
from datetime import datetime, timedelta
from collections import Counter as C
from .utils import helper            # relative import inside a package
```

- A **module** is a `.py` file. A **package** is a folder of modules (traditionally with `__init__.py`).
- Code under this guard runs only when the file is executed directly, not when imported:

```python
if __name__ == "__main__":
    main()
```

## Virtual environments & packages

```bash
python3 -m venv .venv                 # create an isolated environment
source .venv/bin/activate             # activate (Windows: .venv\Scripts\activate)
pip install requests                  # install into the venv
pip freeze > requirements.txt         # record versions
pip install -r requirements.txt       # reproduce elsewhere
deactivate
```

- Each project gets its own dependencies — no clashes between projects.
- **PyPI** is the package index. `pyproject.toml` is the modern project config file.
- Modern tools: **uv** (very fast installer/project manager), **Poetry**, **pipx** (CLI tools).

## Type hints

```python
def total(prices: list[float], discount: float | None = None) -> float:
    ...

from typing import TypedDict, Optional, Callable, Any
user: dict[str, int] = {}
handler: Callable[[str], None]
```

Hints are **not enforced at runtime** — tools like **mypy** or **Pyright** check them, and editors use them for autocomplete (much like TypeScript, but optional).

## Async

```python
import asyncio

async def fetch(n):
    await asyncio.sleep(1)       # pretend I/O
    return n * 2

async def main():
    results = await asyncio.gather(fetch(1), fetch(2), fetch(3))   # run concurrently (~1s total)
    print(results)

asyncio.run(main())
```

## Concurrency and the GIL

The **GIL** (Global Interpreter Lock) in standard CPython lets only **one thread run Python bytecode at a time**.

| Work type | Best tool |
|---|---|
| I/O-bound (network, disk) | `asyncio` or `threading` — threads release the GIL while waiting |
| CPU-bound (number crunching) | `multiprocessing` / `concurrent.futures.ProcessPoolExecutor`, or libraries like NumPy written in C |

(Python 3.13 added an experimental "free-threaded" build without the GIL.)

## Testing

```python
# test_math.py — run with: pytest
import pytest
from mymath import divide

def test_divide():
    assert divide(10, 2) == 5

def test_divide_by_zero():
    with pytest.raises(ZeroDivisionError):
        divide(1, 0)
```

**pytest** is the standard choice (plain `assert`, fixtures, parametrised tests). `unittest` is built in.

## The ecosystem at a glance

| Area | Popular tools |
|---|---|
| Web APIs | **FastAPI**, Flask, Django (full framework with ORM and admin) |
| Data | pandas, NumPy, Polars, Jupyter notebooks |
| ML / AI | scikit-learn, PyTorch, Hugging Face |
| HTTP | requests, httpx |
| Databases | SQLAlchemy, psycopg (Postgres) |
| Lint / format | Ruff, Black, mypy |

## The Zen of Python

Run `import this`. Highlights: *"Beautiful is better than ugly."* *"Explicit is better than implicit."* *"Readability counts."* *"There should be one — and preferably only one — obvious way to do it."*

## Quick recap

- Catch specific exceptions; `else` runs on success, `finally` always; `raise … from e`.
- `with` statements for files and other resources; `pathlib` for paths.
- `if __name__ == "__main__":` guard; modules vs packages.
- One venv per project; `pip`, `requirements.txt` / `pyproject.toml`.
- Type hints aren't enforced at runtime — use mypy/Pyright.
- GIL: asyncio/threads for I/O, processes for CPU-heavy work.
