# Operators

> **Remember:** Always compare with `===` / `!==`. Use `??` for defaults when `0` or `''` are valid values, and `?.` to safely read properties that might not exist.

## Arithmetic

| Operator | Meaning | Example |
|---|---|---|
| `+` | Add (or join strings) | `2 + 3` → `5` |
| `-` `*` `/` | Subtract, multiply, divide | `7 / 2` → `3.5` |
| `%` | Remainder | `7 % 2` → `1` |
| `**` | Power | `2 ** 10` → `1024` |
| `++` / `--` | Increment / decrement | `i++` |

There's no integer division operator — use `Math.floor(7 / 2)` or `Math.trunc`.

## Assignment

```js
let x = 10
x += 5    // 15
x -= 3    // 12
x *= 2    // 24
x /= 4    // 6
x **= 2   // 36
x ??= 1   // assign only if x is null/undefined
x ||= 1   // assign if x is falsy
x &&= 2   // assign if x is truthy
```

## Comparison

| Operator | Meaning |
|---|---|
| `===` / `!==` | Strict equal / not equal — **no type conversion** |
| `==` / `!=` | Loose equal — converts types first (avoid) |
| `>` `<` `>=` `<=` | Greater / less than |

```js
0 == ''            // true  (!)
0 === ''           // false
null == undefined  // true  — the one common use of ==: `x == null`
NaN === NaN        // false — use Number.isNaN
```

## Logical

```js
a && b    // AND: returns a if falsy, otherwise b
a || b    // OR:  returns a if truthy, otherwise b
!a        // NOT
```

They **short-circuit** and return one of the operands, not always a boolean:

```js
const name = input || 'Guest'      // fallback on ANY falsy value (0, '' too)
const count = input ?? 10          // fallback only on null / undefined
isLoggedIn && showDashboard()      // run only if truthy
```

## Optional chaining `?.`

```js
user?.address?.street        // undefined instead of a TypeError
user.getName?.()             // call only if the method exists
items?.[0]                   // safe index access
```

## Ternary (conditional) operator

```js
const label = age >= 18 ? 'adult' : 'minor'
```

## Spread and rest `...`

```js
const merged = [...arr1, ...arr2]          // spread into an array
const copy = { ...user, active: true }     // spread into an object
Math.max(...numbers)                       // spread into arguments
const [first, ...rest] = [1, 2, 3]         // rest in destructuring
function sum(...nums) {}                   // rest parameter
```

## Other operators

| Operator | Purpose |
|---|---|
| `typeof x` | Type as a string |
| `x instanceof C` | Is `x` created by class `C`? |
| `'key' in obj` | Does the property exist? |
| `delete obj.key` | Remove a property |
| `void 0` | Always `undefined` |
| `,` | Evaluate several expressions (rare) |

## Precedence

Multiplication before addition, `&&` before `||`. When in doubt, add brackets:

```js
const total = (price + tax) * qty
```

## Quick recap

- `===` always; `== null` is the only exception people use.
- `%` remainder, `**` power, no integer division.
- `&&` / `||` return operands; `??` only falls back on null/undefined.
- `?.` for safe access; `...` to spread or collect.
