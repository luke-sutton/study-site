# Common Errors by Language

> **Remember:** Most errors you'll meet are one of a few kinds: using a **missing value** (`null`, `undefined`, `None`, `nil`), reading **past the end** of a list, looking up a **missing key**, a **wrong type**, or a **misspelt name**. Learn to recognise each language's name for them, and the common logic bugs that give wrong answers without any error.

## The same problems, different names

| Problem | JavaScript | Python | C# |
|---|---|---|---|
| Using a missing value | `TypeError: Cannot read properties of undefined` | `AttributeError: 'NoneType' object has no attribute …` | `NullReferenceException` |
| Index past the end | no error: you get `undefined` | `IndexError: list index out of range` | `ArgumentOutOfRangeException` (lists) / `IndexOutOfRangeException` (arrays) |
| Missing dictionary key | no error: you get `undefined` | `KeyError: 'name'` | `KeyNotFoundException` |
| Misspelt or undefined name | `ReferenceError: totl is not defined` | `NameError: name 'totl' is not defined` | compile error `CS0103` |
| Wrong type | `TypeError: x is not a function` | `TypeError: can only concatenate str (not "int") to str` | usually a compile error; `InvalidCastException` at runtime |
| Bad number conversion | `NaN` (no error) | `ValueError: invalid literal for int()` | `FormatException` |
| Dividing a whole number by zero | `Infinity` (no error) | `ZeroDivisionError` | `DivideByZeroException` |
| Endless recursion | `RangeError: Maximum call stack size exceeded` | `RecursionError: maximum recursion depth exceeded` | `StackOverflowException` (the process stops) |

> **Gotcha:** JavaScript is the quietest language: a missing index or key gives `undefined` instead of an error, so the bug shows up **later**, somewhere else. When you see `undefined` or `NaN` in JavaScript, trace back to where it first appeared.

## Missing values: the most common bug of all

The value you expected isn't there: a function returned nothing, a lookup failed, an API response was missing a field, or a variable was never set.

**How to debug it:** find out **which** value is missing (the error points at the expression), then ask "where should this have been set?" and follow it backwards.

**How each language helps you avoid it:**

| Language | Safe tools |
|---|---|
| JavaScript / TypeScript | optional chaining `user?.address?.city`, default with `??`, and TypeScript's `strictNullChecks` |
| Python | check `if value is None:`, `dict.get(key, default)`, type hints with `Optional` and a checker such as mypy |
| C# | nullable reference types (`string?`), `?.`, `??`, and the compiler's nullable warnings |

### A key of the wrong type

Sometimes the key **is** there, but the lookup still finds nothing because the key you're using is a different **type**. Values from a URL, a form, a command line or a CSV file arrive as **text**, so `"1"` doesn't match a key that's the number `1`:

```python
stock = {1: "tea", 2: "cake"}
item_id = "1"                   # e.g. read from a URL
print(stock.get(item_id))       # None: "1" and 1 are different keys
print(stock.get(int(item_id)))  # tea
```

**Fix:** convert the input once, where it comes in (`int(...)`, `Number(...)`, `int.Parse(...)`). C# catches most of these when it compiles; a JavaScript `Map` has the same problem as Python (but a plain object turns every key into text, so `obj[1]` and `obj["1"]` are the same).

## Errors that aren't errors

Some bugs never throw anything; the program just gives the wrong answer. Watch for these values, which often mean something went wrong earlier:

| Value | Likely cause |
|---|---|
| `NaN` (JavaScript) | maths with `undefined` or text that isn't a number |
| `"[object Object]"` (JavaScript) | an object joined into a string |
| `"55"` instead of `10` | text joined instead of numbers added |
| `None` printed (Python) | a function that doesn't `return` anything |
| `0` or an empty list | a loop that never ran, or a filter that matched nothing |
| A date that's a day out | time zones |

## Common logic bugs

These are the mistakes behind most "wrong answer, no error" bugs. Learn to spot them when you read code:

| Bug | What it looks like | Fix |
|---|---|---|
| **Off-by-one** | `for (let i = 0; i <= items.length; i++)` runs one pass too many | check the first and last pass; use `<` with a length |
| **Assignment instead of comparison** | `if (x = 5)` in JavaScript sets `x` and is always true | use `===` (Python and C# refuse to compile this) |
| **Forgetting `await`** | you get a `Promise`, coroutine or `Task` instead of the value, or the code carries on before the work is done | `await` the call (and make the function `async`) |
| **Two names, one list** | `const copy = list` doesn't copy: changing `copy` changes `list` too | make a real copy: `[...list]`, `list.copy()`, `new List<T>(list)` |
| **Whole-number division** | in C#, `7 / 2` is `3` | make one side a decimal: `7 / 2.0` |
| **Comparing decimals exactly** | `0.1 + 0.2 === 0.3` is false | compare with a small tolerance, or use whole pence / `decimal` for money |
| **Sorting numbers as text** | in JavaScript, `[10, 9, 1].sort()` gives `[1, 10, 9]` | pass a compare function: `.sort((a, b) => a - b)` |

The "two names, one list" bug looks the same in all three languages:

```js
const original = [1, 2, 3]
const copy = original        // not a copy: both names point at one array
copy.push(4)
console.log(original)        // [ 1, 2, 3, 4 ]
```

```python
original = [1, 2, 3]
copy = original              # not a copy: both names point at one list
copy.append(4)
print(original)              # [1, 2, 3, 4]
```

```csharp
var original = new List<int> { 1, 2, 3 };
var copy = original;         // not a copy: both names point at one list
copy.Add(4);
Console.WriteLine(string.Join(", ", original));   // 1, 2, 3, 4
```

## Surprising changes to lists and strings

Three more "wrong answer, no error" bugs come from changes that **don't happen** when you expect them to, or **keep happening** when you don't. Each is explained in full in Reading Code:

- **Ignoring a returned value.** Strings can't be changed, so `name.Trim()` (C#), `name.strip()` (Python) and `name.trim()` (JavaScript) return a **new** string. Calling one on its own line throws the result away: write `name = name.Trim();`. See [Ignoring a return value](/notes/reading-code/spotting-bugs#ignoring-a-return-value).
- **Removing items from a list while looping over it.** Each removal shifts the later items left, so the loop skips the next one: removing every `2` from `[1, 2, 2, 3]` leaves `[1, 2, 3]`. Build a new list instead. See [Changing a list while looping over it](/notes/reading-code/spotting-bugs#changing-a-list-while-looping-over-it).
- **A list as a default argument (Python).** `def add_item(item, basket=[])` creates the list **once**, so every call adds to the same basket. Default to `None` and create the list inside. See [Default lists are shared in Python](/notes/reading-code/reading-functions-and-recursion#default-lists-are-shared-in-python).

```csharp
string name = " Ann ";
name.Trim();                        // result thrown away
Console.WriteLine($"[{name}]");     // [ Ann ]
name = name.Trim();
Console.WriteLine($"[{name}]");     // [Ann]
```

## Don't hide errors

An empty `catch` (or `except: pass`) makes the error disappear, but not the bug. The program carries on with bad data and fails later, somewhere harder to trace, with no message to help you.

```js
try {
  saveOrder(order)
} catch (err) {
  // ✗ empty: the order silently isn't saved
}
```

- **Only catch errors you can actually handle** (show a message, retry, use a default). Let the rest crash loudly, where the stack trace points at the cause.
- When you do catch one, **log it with its stack trace**, and re-throw it if the caller needs to know.
- Catch the **specific** error you expect (`KeyError`, `FormatException`), not every possible error.

## Errors from outside your code

| Error | Usually means |
|---|---|
| `ECONNREFUSED`, "connection refused" | the server or database you're calling isn't running, or it's on a different port |
| `EADDRINUSE`, "address already in use" | another program (often an old copy of your server) is already using that port |
| `ENOENT`, `FileNotFoundError` | wrong file path, or you're running from a different folder than you think |
| `Module not found`, `ModuleNotFoundError` | the package isn't installed, or the wrong environment is active |
| `401` / `403` | not logged in / not allowed |
| `404` | wrong URL, or the route doesn't exist |
| `500` | the **server** crashed: check the server's logs, not the browser |
| CORS error | the API doesn't allow requests from your site's origin (see [Debugging Web Apps](/notes/debugging/debugging-web-apps)) |

## Quick recap

- Missing values, out-of-range indexes, missing keys, wrong types and misspelt names cause most errors.
- JavaScript often gives `undefined` or `NaN` instead of an error, so the bug appears later.
- Watch for logic bugs: off-by-one, a missing `await`, two names sharing one list, whole-number division, exact decimal comparisons.
- A lookup can fail because the key is text (`"1"`) and the dictionary's keys are numbers (`1`).
- Keep the result of `Trim()` and friends, don't remove from a list you're looping over, and don't use a list as a Python default.
- Don't swallow errors with an empty `catch`; catch only what you can handle, and log the rest.
- Each language has tools that prevent missing-value bugs; use them.
- `ECONNREFUSED`, `EADDRINUSE`, `ENOENT` and HTTP status codes point outside your code.
