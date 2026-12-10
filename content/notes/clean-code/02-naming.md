# Naming

> **Remember:** A good name says **what something is or does** and **why it exists**, so the reader doesn't need a comment. Use whole words, name booleans as yes/no questions (`isActive`, `hasAccess`), name functions with verbs (`calculateTotal`), and include units (`timeoutSeconds`).

## Why names matter so much

Names are most of what you read in code. A good name saves a comment, and a bad name actively misleads. If you can't think of a good name for something, that's often a sign it's doing too much.

## Rules of thumb

| Do | Don't | Why |
|---|---|---|
| `customerCount` | `cc`, `n`, `data2` | whole words read faster than codes you have to decode |
| `isLoggedIn`, `hasPermission`, `canEdit` | `loggedIn`, `flag`, `status` | a boolean name should read as a yes/no question |
| `calculateTotal()`, `sendInvoice()` | `total()`, `invoice()` | functions **do** things, so start with a verb |
| `timeoutSeconds`, `priceInPence` | `timeout`, `price` | units prevent "was that seconds or milliseconds?" bugs |
| `activeUsers` | `userList`, `arr` | describe what's in it, not the type |
| `MAX_LOGIN_ATTEMPTS` | `5` in the middle of the code | a named constant explains a magic number |
| `fetchOrders`, everywhere | `getOrders`, `loadOrders`, `retrieveOrders` for the same idea | consistency: one word per concept |

## Name length follows scope

A variable used for two lines can be short; one used across a whole file needs a full name.

```python
# Fine: the loop variable lives for one line
squares = [n * n for n in numbers]

# Needs a full name: used throughout a long function or module
monthly_subscription_price = 9.99
```

`i` and `j` are fine as loop counters. `x` is fine for a maths formula. `data`, `info`, `temp`, `thing` and `stuff` are almost never fine.

## Avoid misleading names

- A function called `getUser` that also **creates** a user if it's missing is lying. Call it `getOrCreateUser`.
- A variable called `userList` that holds a dictionary will confuse everyone.
- Negative booleans make double negatives: `if (!isNotValid)`. Prefer `isValid`.
- Don't reuse a name for something different later in the same function.

## Follow each language's conventions

| | Variables and functions | Classes and types | Constants |
|---|---|---|---|
| JavaScript / TypeScript | `camelCase` | `PascalCase` | `UPPER_SNAKE_CASE` |
| Python | `snake_case` | `PascalCase` | `UPPER_SNAKE_CASE` |
| Swift | `camelCase` | `PascalCase` | `camelCase` (`let maxAttempts`) |
| C# | `camelCase` locals, `PascalCase` methods and properties | `PascalCase` | `PascalCase` |

Swift also reads like English at the call site, so argument labels matter: `move(from: a, to: b)` rather than `move(a, b)`.

## Renaming is cheap

Every modern editor can **rename** a variable, function or class everywhere it's used, safely (F2 in VS Code, Shift + F6 in JetBrains editors, or Refactor → Rename in Xcode). If a name is wrong, fix it now; it only gets more expensive.

## Quick recap

- Whole, descriptive words; booleans as questions; functions as verbs.
- Put units in names; replace magic numbers with named constants.
- Short names for short scopes, full names for long ones.
- Be consistent, follow the language's style, and rename freely.
