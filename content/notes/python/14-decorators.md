# Decorators

> **Remember:** A decorator is a function that **takes a function and returns a new function**, usually adding behaviour before or after it. `@decorator` above a `def` is shorthand for `func = decorator(func)`.

## Building one step by step

```python
import functools, time

def timer(func):
    @functools.wraps(func)                 # keep the original name and docstring
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        result = func(*args, **kwargs)     # call the original
        print(f"{func.__name__} took {time.perf_counter() - start:.3f}s")
        return result
    return wrapper

@timer
def slow_add(a, b):
    time.sleep(1)
    return a + b

slow_add(2, 3)    # prints "slow_add took 1.001s", returns 5
```

Key parts:

1. The **outer** function receives the function being decorated.
2. The **wrapper** accepts any arguments (`*args, **kwargs`) and calls the original.
3. `functools.wraps` copies the name/docstring so debugging and tools still work.

## Decorators with arguments

Add one more layer:

```python
def retry(times: int):
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return func(*args, **kwargs)
                except Exception:
                    if attempt == times:
                        raise
        return wrapper
    return decorator

@retry(times=3)
def flaky_call():
    ...
```

## Built-in and common decorators

| Decorator | Does |
|---|---|
| `@property` | Method read like an attribute |
| `@staticmethod` / `@classmethod` | Methods without `self` / receiving `cls` |
| `@functools.cache` / `@lru_cache(maxsize=128)` | Memoise results |
| `@dataclass` | Generate `__init__`, `__repr__`, `__eq__` |
| `@abstractmethod` | Must be implemented by subclasses |
| `@contextlib.contextmanager` | Turn a generator into a `with` context manager |
| `@app.get("/")` (FastAPI/Flask) | Register a route |
| `@pytest.fixture` / `@pytest.mark.parametrize` | Testing helpers |

```python
@functools.cache
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)

fib(100)    # instant, thanks to memoisation
```

## Stacking decorators

```python
@timer
@retry(times=3)
def fetch(): ...
# same as: fetch = timer(retry(times=3)(fetch))  — bottom one is applied first
```

## Class decorators

Decorators can also wrap classes (`@dataclass` is one).

## Quick recap

- `@deco` = `func = deco(func)`.
- Wrapper takes `*args, **kwargs`, calls the original, returns its result.
- Always use `functools.wraps`.
- Decorators with arguments need an extra outer function.
- `@cache`, `@property`, `@dataclass` are the ones you'll use most.
