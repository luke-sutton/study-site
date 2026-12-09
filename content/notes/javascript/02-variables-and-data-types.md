# Variables & Data Types

> **Remember:** Declare with `const` by default, `let` if you need to reassign, and avoid `var`. JavaScript is **dynamically typed** — values have types, variables don't.

## Declaring variables

```js
const pi = 3.14        // can't be reassigned
let score = 0          // can be reassigned
score = 10
var old = 'avoid'      // function-scoped, hoisted — legacy
```

| | `var` | `let` | `const` |
|---|---|---|---|
| Scope | Function | Block `{ }` | Block `{ }` |
| Reassign? | Yes | Yes | **No** |
| Hoisted? | Yes, as `undefined` | Yes, but in the *Temporal Dead Zone* | Same as `let` |
| Redeclare in same scope? | Yes | No | No |

`const` stops **reassignment**, not **mutation**:

```js
const list = [1, 2]
list.push(3)   // fine — the array itself changes
list = []      // TypeError — can't point list at a new array
```

## The data types

**7 primitive types** + **objects**:

| Type | Example | Notes |
|---|---|---|
| `string` | `'hello'` | Text (see *Strings*) |
| `number` | `42`, `3.14`, `NaN`, `Infinity` | All numbers are 64-bit floats |
| `bigint` | `9007199254740993n` | Whole numbers of any size |
| `boolean` | `true`, `false` | |
| `undefined` | `undefined` | "No value assigned yet" |
| `null` | `null` | "Intentionally empty" |
| `symbol` | `Symbol('id')` | Unique keys |
| `object` | `{}`, `[]`, functions, dates | Everything else |

## Value vs reference

Primitives are copied **by value**; objects are copied **by reference**.

```js
let a = 1
let b = a
b = 2            // a is still 1

const x = { n: 1 }
const y = x
y.n = 2          // x.n is now 2 — same object
```

## Checking types

```js
typeof 'hi'          // 'string'
typeof 42            // 'number'
typeof undefined     // 'undefined'
typeof null          // 'object'   ← historic bug
typeof []            // 'object'   → use Array.isArray([])
typeof (() => {})    // 'function'
value instanceof Date
```

## Converting types

```js
Number('42')         // 42
Number('abc')        // NaN
parseInt('42px')     // 42
parseFloat('3.5kg')  // 3.5
String(42)           // '42'
(3.14159).toFixed(2) // '3.14' (a string)
Boolean(0)           // false
```

### Implicit coercion

```js
'5' + 1    // '51'  — + with a string joins strings
'5' - 1    // 4     — other maths operators convert to numbers
true + 1   // 2
```

## Numbers

```js
0.1 + 0.2              // 0.30000000000000004 — floating point
Number.MAX_SAFE_INTEGER // 9007199254740991
Number.isInteger(5)    // true
Number.isNaN(NaN)      // true (NaN !== NaN!)
Math.round(2.5), Math.floor(2.9), Math.ceil(2.1), Math.max(1, 5), Math.random()
```

## Truthy and falsy

Only these are **falsy**: `false`, `0`, `-0`, `0n`, `''`, `null`, `undefined`, `NaN`. Everything else is truthy — including `'0'`, `'false'`, `[]` and `{}`.

## Dates

```js
const now = new Date()
now.toISOString()               // '2025-01-15T10:30:00.000Z'
new Date('2025-01-15')
now.getFullYear(), now.getMonth() // month is 0-based!
```

## Quick recap

- `const` > `let` > never `var`.
- 7 primitives + objects; primitives copy by value, objects by reference.
- `typeof null` is `'object'`; use `Array.isArray` for arrays.
- Know the falsy list.
