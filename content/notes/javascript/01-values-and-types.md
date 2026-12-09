# Values, Types & Variables

> **Remember:** JavaScript is *dynamically typed* — values have types, variables don't.

## The 8 types

JavaScript has **7 primitive types** and **1 object type**.

| Type | Example | Notes |
|---|---|---|
| `string` | `'hello'`, `` `hi ${name}` `` | Immutable text |
| `number` | `42`, `3.14`, `NaN`, `Infinity` | All numbers are 64-bit floats |
| `bigint` | `9007199254740993n` | Whole numbers of any size |
| `boolean` | `true`, `false` | |
| `undefined` | `undefined` | "No value has been assigned" |
| `null` | `null` | "Intentionally empty" |
| `symbol` | `Symbol('id')` | Unique, used as hidden object keys |
| `object` | `{}`, `[]`, functions, dates | Everything else |

**Primitives** are copied *by value*. **Objects** are copied *by reference* (you copy the pointer, not the thing).

```js
let a = 1
let b = a
b = 2        // a is still 1

const x = { n: 1 }
const y = x
y.n = 2      // x.n is now 2 too — same object!
```

## `typeof`

```js
typeof 'hi'        // 'string'
typeof 42          // 'number'
typeof undefined   // 'undefined'
typeof null        // 'object'   <- famous historical bug
typeof []          // 'object'   (use Array.isArray)
typeof function(){} // 'function'
```

> **Gotcha:** `typeof null === 'object'`. To check for null, use `value === null`.

## `var`, `let` and `const`

| | `var` | `let` | `const` |
|---|---|---|---|
| Scope | Function | Block `{ }` | Block `{ }` |
| Can reassign? | Yes | Yes | **No** |
| Hoisted? | Yes, initialised to `undefined` | Yes, but in the *Temporal Dead Zone* | Same as `let` |
| Re-declare in same scope? | Yes | No | No |

```js
if (true) {
  var v = 1
  let l = 2
}
console.log(v) // 1   — var ignores blocks
console.log(l) // ReferenceError
```

> **Tip:** Use `const` by default, `let` when you need to reassign, and avoid `var`.

`const` stops **reassignment**, not **mutation**:

```js
const list = [1, 2]
list.push(3)   // fine
list = []      // TypeError
```

## Equality: `==` vs `===`

- `===` (strict) compares **type and value**. No conversion.
- `==` (loose) **converts types** first, with confusing rules.

```js
0 == ''            // true
0 == '0'           // true
'' == '0'          // false  (!)
null == undefined  // true
null === undefined // false
NaN === NaN        // false — use Number.isNaN(x)
```

> **Tip:** Always use `===` and `!==`. The one common exception: `x == null` checks for both `null` and `undefined`.

## Truthy and falsy

In an `if`, every value becomes `true` or `false`. These are the **only falsy values**:

`false`, `0`, `-0`, `0n`, `''`, `null`, `undefined`, `NaN`

Everything else is truthy — including `'0'`, `'false'`, `[]` and `{}`.

## Type coercion

```js
'5' + 1    // '51'  — + with a string joins strings
'5' - 1    // 4     — other maths operators convert to number
'5' * '2'  // 10
true + 1   // 2
[] + {}    // '[object Object]'
```

## Numbers

All numbers are IEEE-754 doubles, so decimals are imprecise:

```js
0.1 + 0.2            // 0.30000000000000004
0.1 + 0.2 === 0.3    // false
Number.MAX_SAFE_INTEGER // 9007199254740991 (2^53 - 1)
```

Useful conversions:

```js
Number('42')     // 42
parseInt('42px') // 42
parseFloat('3.5kg') // 3.5
Number('abc')    // NaN
String(42)       // '42'
(3.14159).toFixed(2) // '3.14' (a string)
```

## Nullish operators

```js
const name = input ?? 'Guest'   // ?? only falls back on null/undefined
const count = input || 10       // || falls back on ANY falsy value (0, '' too!)
user?.address?.street           // optional chaining: undefined instead of an error
user.settings ??= {}            // assign only if null/undefined
```

## Quick recap

- 7 primitives + objects. Primitives copy by value, objects by reference.
- Prefer `const`, then `let`. Avoid `var`.
- Use `===`. Know the falsy list.
- `??` is safer than `||` when `0` or `''` are valid values.
