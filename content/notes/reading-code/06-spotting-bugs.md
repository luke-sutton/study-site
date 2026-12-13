# Spotting Bugs

> **Remember:** When code gives the wrong answer, check the usual suspects first: **boundaries** (off by one), **comparisons** (`=` vs `==`, `<` vs `<=`), **shared references**, **ignored return values**, and **missing cases** such as empty input or a missing value.

## Off by one

The loop runs one time too many or too few. Look closely at `<` versus `<=`, and at whether indexes start at 0.

This JavaScript loop reads one item past the end of the array:

```js
const items = ['a', 'b', 'c']
for (let i = 0; i <= items.length; i++) {
  console.log(items[i])     // a, b, c, then undefined
}
```

An array of length 3 has indexes 0, 1 and 2. `i <= items.length` also runs with `i = 3`. **Fix:** `i < items.length`. In Python or C#, the same mistake throws an "index out of range" error instead of giving `undefined`.

## Assignment instead of comparison

One `=` **sets** a value; `==` (or `===`) **compares**. In JavaScript, an assignment inside an `if` is allowed, and it's almost always a bug:

```js
let role = 'guest'
if (role = 'admin') {       // sets role to 'admin', which is truthy
  console.log('Welcome, admin')   // always runs!
}
```

**Fix:** `if (role === 'admin')`. Python and C# refuse to compile this mistake, which is one reason they're easier to read safely.

## Integer division

Dividing two whole numbers gives a **whole number** in C# and Java (the remainder is thrown away). Python's `//` does the same; its `/` always gives a decimal.

```csharp
int total = 7;
int count = 2;
double average = total / count;
Console.WriteLine(average);   // 3, not 3.5
```

The division `7 / 2` happens **first**, with whole numbers, giving 3. Only then is it stored in a `double`. **Fix:** `(double)total / count`.

## Ignoring a return value

Strings are **immutable** in JavaScript, Python and C#, so string methods **return a new string** instead of changing the original. Calling one without keeping the result does nothing.

```python
name = "  Ada  "
name.strip()              # returns "Ada", which is thrown away
print(f"[{name}]")        # [  Ada  ]
```

**Fix:** `name = name.strip()`. The same applies to `toUpperCase()` in JavaScript, `ToUpper()` in C#, and to non-mutating array methods such as `map` and `filter`.

## Sorting numbers as text

JavaScript's `sort()` with no arguments compares items **as text**, so numbers come out in dictionary order: `"10"` comes before `"9"` because `"1"` comes before `"9"`.

```js
console.log([10, 9, 1, 25].sort())                  // [ 1, 10, 25, 9 ]
console.log([10, 9, 1, 25].sort((a, b) => a - b))   // [ 1, 9, 10, 25 ]
```

**Fix:** pass a compare function: `(a, b) => a - b` for smallest first, `(a, b) => b - a` for biggest first. Python's `sorted()` and C#'s `OrderBy` compare numbers as numbers, so they don't have this bug. Also note that JavaScript's `sort()` changes the original array as well as returning it.

## Shared references

Two names can point at the **same** object, so changing it through one name changes it for the other. A classic Python example builds a grid by repeating a list:

```python
grid = [[0] * 3] * 3      # three references to ONE row
grid[0][0] = 1
print(grid)               # [[1, 0, 0], [1, 0, 0], [1, 0, 0]]
```

`* 3` on the outer list copies the **reference** to the same inner list three times. **Fix:** `grid = [[0] * 3 for _ in range(3)]`, which creates three separate rows.

## Changing a list while looping over it

Removing items from a list while a `for` loop walks along it makes the loop **skip** items, because everything after the removed item shifts one place left.

```python
nums = [1, 2, 2, 3]
for n in nums:
    if n == 2:
        nums.remove(n)
print(nums)               # [1, 2, 3]: one 2 survives
```

When the first 2 is removed, the second 2 slides into its place, and the loop moves on past it. **Fix:** build a new list: `nums = [n for n in nums if n != 2]`. (C# throws an error if you change a list inside `foreach`, which at least makes the bug obvious.)

## Missing cases

Code that works for "normal" input can break on **empty** input, a **single** item, or a **missing** value.

```js
function average(nums) {
  let total = 0
  for (const n of nums) total += n
  return total / nums.length
}
console.log(average([]))   // NaN (0 / 0)
```

A missing value is just as dangerous. This Python line crashes, because the key isn't there:

```python
stock = {"apples": 4}
pears = stock["pears"]   # KeyError: 'pears'
```

**Fixes:** add a guard clause for the empty list, and use `.get("pears", 0)` (Python), `??` (JavaScript and C#) or a `TryGetValue` check for values that might be missing.

## A checklist for reading code for bugs

1. **Edges:** what happens with an empty list, one item, the first and the last item?
2. **Comparisons:** `<` or `<=`? `=` or `==`? Is the condition the right way round?
3. **Types:** whole-number division? Text that looks like a number (`"5" + 1`)?
4. **References:** are two variables secretly the same object?
5. **Return values:** is the result of each call actually used?
6. **Missing values:** `null`, `undefined`, `None` or `nil`, and dictionary lookups that might fail.
7. **Loops:** does the loop always end? Is the list changed while it's being looped over?

> **Tip:** When you find a bug, write a tiny test for it first, then fix it. The test proves the fix works and stops the bug coming back.

## Quick recap

- Most bugs are at the edges: off by one, empty input, missing values.
- Check every comparison and every division.
- Watch for shared references and ignored return values.
- JavaScript's plain `sort()` sorts numbers as text: pass `(a, b) => a - b`.
- Don't change a list while you're looping over it.
