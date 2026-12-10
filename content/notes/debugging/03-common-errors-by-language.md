# Common Errors by Language

> **Remember:** Most errors you'll meet are one of a few kinds: using a **missing value** (`null`, `undefined`, `None`, `nil`), reading **past the end** of a list, looking up a **missing key**, a **wrong type**, or a **misspelt name**. Learn to recognise each language's name for them.

## The same problems, different names

| Problem | JavaScript | Python | C# | Swift |
|---|---|---|---|---|
| Using a missing value | `TypeError: Cannot read properties of undefined` | `AttributeError: 'NoneType' object has no attribute …` | `NullReferenceException` | `Fatal error: Unexpectedly found nil while unwrapping an Optional value` |
| Index past the end | no error: you get `undefined` | `IndexError: list index out of range` | `ArgumentOutOfRangeException` (lists) / `IndexOutOfRangeException` (arrays) | `Fatal error: Index out of range` |
| Missing dictionary key | no error: you get `undefined` | `KeyError: 'name'` | `KeyNotFoundException` | no error: you get `nil` |
| Misspelt or undefined name | `ReferenceError: totl is not defined` | `NameError: name 'totl' is not defined` | compile error `CS0103` | compile error "cannot find 'totl' in scope" |
| Wrong type | `TypeError: x is not a function` | `TypeError: can only concatenate str (not "int") to str` | usually a compile error; `InvalidCastException` at runtime | usually a compile error |
| Bad number conversion | `NaN` (no error) | `ValueError: invalid literal for int()` | `FormatException` | `Int("abc")` returns `nil` |
| Dividing a whole number by zero | `Infinity` (no error) | `ZeroDivisionError` | `DivideByZeroException` | crash: "Division by zero" |
| Endless recursion | `RangeError: Maximum call stack size exceeded` | `RecursionError: maximum recursion depth exceeded` | `StackOverflowException` (the process stops) | crash (`EXC_BAD_ACCESS`) |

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
| Swift | optionals: `if let`, `guard let`, `??`; avoid force unwrapping with `!` |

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
- Each language has tools that prevent missing-value bugs; use them.
- `ECONNREFUSED`, `EADDRINUSE`, `ENOENT` and HTTP status codes point outside your code.
