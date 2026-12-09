# Operators

> **Remember:** `/` always gives a float, `//` floors, `**` is power. Logic uses the **words** `and`, `or`, `not`. Use `==` to compare values and `is` only for `None`.

## Arithmetic

| Operator | Meaning | Example |
|---|---|---|
| `+` `-` `*` | Add, subtract, multiply | `2 * 3` → `6` |
| `/` | True division (always float) | `7 / 2` → `3.5` |
| `//` | Floor division | `7 // 2` → `3` |
| `%` | Remainder | `7 % 2` → `1` |
| `**` | Power | `2 ** 10` → `1024` |

`divmod(7, 2)` returns both: `(3, 1)`.

## Assignment

```python
x = 10
x += 5     # 15
x -= 3     # 12
x *= 2     # 24
x //= 5    # 4
x **= 2    # 16
```

There's **no `++` or `--`** in Python — use `x += 1`.

## Comparison

| Operator | Meaning |
|---|---|
| `==` / `!=` | Equal / not equal (values) |
| `>` `<` `>=` `<=` | Greater / less than |
| `is` / `is not` | Same object (identity) |

```python
1 < x < 10            # chained comparison — means 1 < x and x < 10
[1, 2] == [1, 2]      # True — same values
[1, 2] is [1, 2]      # False — different objects
x is None             # the right way to check for None
```

## Logical

```python
age >= 18 and has_ticket
is_admin or is_owner
not is_banned
```

They short-circuit and return one of the operands:

```python
name = user_input or "Guest"     # fallback when user_input is falsy
```

## Membership and identity

```python
"a" in "cat"              # True — substring
3 in [1, 2, 3]            # True
"name" in user_dict       # True if the KEY exists
"x" not in items
```

## Conditional expression (ternary)

```python
label = "adult" if age >= 18 else "minor"
```

## Walrus operator `:=` (3.8+)

Assign and use a value in one expression:

```python
if (n := len(items)) > 10:
    print(f"Too many: {n}")
```

## Unpacking with `*` and `**`

```python
first, *rest = [1, 2, 3, 4]          # rest = [2, 3, 4]
merged = [*list_a, *list_b]
combined = {**defaults, **overrides}
print(*names)                        # spread as separate arguments
```

## Set and dict operators

```python
{1, 2} | {2, 3}     # {1, 2, 3}  union
{1, 2} & {2, 3}     # {2}        intersection
{1, 2} - {2, 3}     # {1}        difference
defaults | overrides  # dict merge (3.9+)
```

## Quick recap

- `/` float, `//` floor, `%` remainder, `**` power; no `++`.
- `and` / `or` / `not`; chained comparisons like `1 < x < 10`.
- `==` for values, `is` for identity (`is None`).
- `in` for membership; `x if cond else y`; `:=` assigns inside expressions.
