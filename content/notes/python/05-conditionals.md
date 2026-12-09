# Conditionals

> **Remember:** `if / elif / else` with a colon and an indented block. Use the conditional expression `a if cond else b` for simple choices, and `match` (3.10+) for matching shapes and values.

## if / elif / else

```python
score = 72

if score >= 90:
    print("A")
elif score >= 70:
    print("B")
else:
    print("C")
```

Note: `elif`, not `else if`.

## Conditions and truthiness

```python
if items:                  # non-empty list → truthy
    ...
if not name:               # empty string / None → falsy
    ...
if user is None:
    ...
if age >= 18 and has_ticket:
    ...
if 1 <= month <= 12:       # chained comparison
    ...
if colour in ("red", "green", "blue"):
    ...
```

## Conditional expression (ternary)

```python
label = "adult" if age >= 18 else "minor"
```

## match (structural pattern matching, 3.10+)

```python
match status_code:
    case 200:
        print("OK")
    case 301 | 302:                    # either value
        print("Redirect")
    case 404:
        print("Not found")
    case code if code >= 500:          # guard condition
        print("Server error")
    case _:                            # default
        print("Something else")
```

`match` can also destructure:

```python
match command.split():
    case ["go", direction]:
        move(direction)
    case ["take", *items]:
        take(items)
    case ["quit"]:
        quit()

match point:
    case {"x": 0, "y": 0}:
        print("origin")
    case {"x": x, "y": y}:
        print(x, y)
```

## Dictionary lookup instead of many elifs

```python
icons = {"success": "✅", "error": "❌"}
icon = icons.get(status, "ℹ️")
```

## Guard clauses

```python
def ship(order):
    if order is None:
        return "No order"
    if not order.paid:
        return "Not paid"
    return "Shipping!"
```

## Empty blocks

Python needs at least one statement in a block — use `pass` as a placeholder:

```python
if debug:
    pass   # TODO
```

## Quick recap

- `if / elif / else` + colons + indentation.
- Truthiness: empty collections, `0`, `""`, `None` are falsy.
- `x if cond else y` for simple choices.
- `match` / `case` with `|`, guards and `_` for the default.
