# Error Handling

> **Remember:** Python favours **EAFP** — "Easier to Ask Forgiveness than Permission": try the operation and catch the specific exception, rather than checking everything first.

## try / except / else / finally

```python
try:
    value = int(user_input)
    result = 100 / value
except ValueError:
    print("Not a number")
except ZeroDivisionError as e:
    print("Can't divide by zero:", e)
except (TypeError, KeyError):
    print("Something else went wrong")
else:
    print("Runs only if no exception happened:", result)
finally:
    print("Always runs (clean-up)")
```

## Raising exceptions

```python
def withdraw(balance, amount):
    if amount > balance:
        raise ValueError(f"Need {amount}, have {balance}")
    return balance - amount

try:
    ...
except ValueError:
    log("failed")
    raise                         # re-raise the same exception
```

## Common built-in exceptions

| Exception | Raised when |
|---|---|
| `ValueError` | Right type, bad value — `int("abc")` |
| `TypeError` | Wrong type — `"a" + 1` |
| `KeyError` | Missing dict key |
| `IndexError` | List index out of range |
| `AttributeError` | Object has no such attribute |
| `FileNotFoundError` | File doesn't exist |
| `ZeroDivisionError` | Dividing by zero |
| `ImportError` / `ModuleNotFoundError` | Import fails |
| `StopIteration` | Iterator is exhausted |

They all inherit from `Exception` (which inherits from `BaseException`).

## Custom exceptions

```python
class InsufficientFundsError(Exception):
    """Raised when a withdrawal exceeds the balance."""
    def __init__(self, needed, available):
        super().__init__(f"Need {needed}, have {available}")
        self.needed = needed

try:
    raise InsufficientFundsError(100, 50)
except InsufficientFundsError as e:
    print(e, e.needed)
```

## Exception chaining

```python
try:
    config = load_config()
except FileNotFoundError as e:
    raise ConfigError("Config file missing") from e    # keeps the original as __cause__
```

## EAFP vs LBYL

```python
# LBYL — Look Before You Leap
if "email" in user:
    send(user["email"])

# EAFP — more Pythonic, avoids race conditions
try:
    send(user["email"])
except KeyError:
    pass
```

## Good practice

- Catch **specific** exceptions. A bare `except:` also catches `KeyboardInterrupt` and hides bugs.
- Keep `try` blocks small — only around the code that can fail.
- Use `finally` or a `with` statement for clean-up.
- Don't use exceptions for normal control flow you can check cheaply.
- `assert x > 0` is for catching programmer mistakes during development — asserts can be disabled with `python -O`.

## Quick recap

- `try / except / else / finally`; `else` runs on success.
- `raise` to throw; bare `raise` re-raises; `raise ... from e` chains.
- Know `ValueError`, `TypeError`, `KeyError`, `IndexError`.
- Custom exceptions inherit from `Exception`.
