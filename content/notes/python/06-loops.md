# Loops

> **Remember:** Python's `for` loop goes over **items** of anything iterable (lists, strings, dicts, files). Use `range()` to loop over numbers, `enumerate()` for index + item, and `while` when you don't know how many times you'll loop.

## Which loop should I use?

| I want to… | Use |
|---|---|
| Go through every item of a list/string | `for item in items:` |
| Count from 0 to n-1 | `for i in range(n):` |
| Index **and** item | `for i, item in enumerate(items):` |
| Keys and values of a dict | `for key, value in d.items():` |
| Two lists side by side | `for a, b in zip(list_a, list_b):` |
| Repeat until a condition changes | `while condition:` |
| Build a new list from an old one | a list comprehension `[... for x in items]` |

## `for` over items

```python
fruits = ["apple", "banana", "cherry"]
for fruit in fruits:
    print(fruit)

for char in "hello":
    print(char)
```

## `range()` — loop over numbers

```python
for i in range(5):            # 0, 1, 2, 3, 4  (stop is exclusive)
    print(i)

for i in range(2, 6):         # 2, 3, 4, 5
    ...

for i in range(10, 0, -2):    # 10, 8, 6, 4, 2 — counting down
    ...

for _ in range(3):            # repeat 3 times; _ means "unused"
    print("Hi")
```

## `enumerate()` — index and item

```python
for index, fruit in enumerate(fruits):
    print(index, fruit)           # 0 apple, 1 banana, ...

for number, fruit in enumerate(fruits, start=1):
    print(f"{number}. {fruit}")   # 1. apple
```

> **Tip:** Avoid `for i in range(len(items))` — `enumerate` is clearer.

## Looping over dictionaries

```python
ages = {"Ann": 31, "Bo": 25}

for name in ages:                  # keys
    print(name)
for age in ages.values():          # values
    print(age)
for name, age in ages.items():     # both
    print(name, age)
```

> **Gotcha:** Don't add or remove dict keys while looping over the dict — loop over a copy: `for k in list(d):`.

## `zip()` — loop over several lists together

```python
names = ["Ann", "Bo"]
scores = [90, 85]
for name, score in zip(names, scores):
    print(name, score)             # stops at the shortest list
```

## `while` loops

```python
attempts = 0
while attempts < 3:
    print("Trying...", attempts)
    attempts += 1

while True:                        # loop until we break out
    answer = input("Type yes: ")
    if answer == "yes":
        break
```

Python has no `do...while`; `while True` + `break` does the same job.

> **Warning:** Make sure the condition eventually becomes false, or the loop runs forever.

## `break`, `continue` and `else`

```python
for n in [1, 2, 3, 4, 5, 6]:
    if n == 2:
        continue                   # skip to the next item
    if n == 5:
        break                      # stop the loop
    print(n)                       # 1, 3, 4

for user in users:
    if user.is_admin:
        print("Found an admin")
        break
else:
    print("No admins")             # runs only if the loop did NOT break
```

## Nested loops

```python
for row in range(3):
    for col in range(3):
        print(row, col)
```

To stop both loops, put them in a function and `return`, or use a flag.

## Loops that build lists: comprehensions

```python
squares = [n * n for n in range(5)]              # [0, 1, 4, 9, 16]
evens = [n for n in numbers if n % 2 == 0]
lengths = {name: len(name) for name in names}    # dict comprehension
```

(More on the *Comprehensions & Generators* page.)

## Removing items while looping

Removing from a **list** while looping over it doesn't raise an error like a dict does, but it quietly **skips items**: the rest of the list shifts left, and the loop moves on to the next position.

```python
nums = [1, 2, 2, 3]
for n in nums:
    if n == 2:
        nums.remove(n)
print(nums)    # [1, 2, 3]  the second 2 was never checked

nums = [1, 2, 2, 3]
nums = [n for n in nums if n != 2]   # build a new list instead
print(nums)    # [1, 3]
```

> **Tip:** To drop items, build a new list with a comprehension (or loop over a copy: `for n in nums[:]:`).

## Useful helpers for loops

```python
for x in reversed(items): ...
for x in sorted(items, key=len): ...
total = sum(prices)
any(n > 10 for n in numbers)
all(n > 0 for n in numbers)
```

## Quick recap

- `for item in items` — Python loops over items, not indexes.
- `range(start, stop, step)` with exclusive stop.
- `enumerate` for index + item; `.items()` for dicts; `zip` for pairs.
- `while` / `while True` + `break`; `continue` skips.
- `for ... else` runs only if the loop didn't `break`.
- Don't remove items from a list while looping over it; build a new list instead.
