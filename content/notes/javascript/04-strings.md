# Strings

> **Remember:** Strings are **immutable** — every method returns a **new** string. Use **template literals** (backticks) to build strings with variables.

## Creating strings

```js
const single = 'Hello'
const double = "Hello"
const name = 'Ann'
const template = `Hello, ${name}! 2 + 2 = ${2 + 2}`   // template literal
const multiLine = `Line one
Line two`
```

Escapes: `\n` new line, `\t` tab, `\'` quote, `\\` backslash.

## Length and characters

```js
const s = 'JavaScript'
s.length        // 10
s[0]            // 'J'
s.at(-1)        // 't'  — negative index from the end
s.charAt(4)     // 'S'
```

## Common methods

| Method | Example | Result |
|---|---|---|
| `toUpperCase()` / `toLowerCase()` | `'Hi'.toUpperCase()` | `'HI'` |
| `trim()` / `trimStart()` / `trimEnd()` | `'  hi  '.trim()` | `'hi'` |
| `includes(x)` | `'hello'.includes('ell')` | `true` |
| `startsWith(x)` / `endsWith(x)` | `'file.js'.endsWith('.js')` | `true` |
| `indexOf(x)` | `'hello'.indexOf('l')` | `2` (or `-1`) |
| `slice(start, end)` | `'hello'.slice(1, 3)` | `'el'` (end exclusive) |
| `substring(start, end)` | like `slice` but no negatives | |
| `split(sep)` | `'a,b,c'.split(',')` | `['a', 'b', 'c']` |
| `replace(a, b)` | `'a-b-c'.replace('-', '+')` | `'a+b-c'` (first only) |
| `replaceAll(a, b)` | `'a-b-c'.replaceAll('-', '+')` | `'a+b+c'` |
| `repeat(n)` | `'ab'.repeat(3)` | `'ababab'` |
| `padStart(n, c)` | `'5'.padStart(3, '0')` | `'005'` |

## Joining and splitting

```js
['a', 'b', 'c'].join(', ')     // 'a, b, c'
'one two three'.split(' ')     // ['one', 'two', 'three']
[...'hello']                   // ['h', 'e', 'l', 'l', 'o']
```

## Reversing a string

There's no `reverse()` on strings — convert to an array first:

```js
'hello'.split('').reverse().join('')   // 'olleh'
```

## Comparing strings

```js
'apple' === 'apple'                    // true (case-sensitive)
'a' < 'b'                              // true (by character code)
'Ä'.localeCompare('Z', 'de')           // locale-aware sorting
'Hello'.toLowerCase() === 'hello'      // case-insensitive comparison
```

## Regular expressions

```js
const email = /^[^@\s]+@[^@\s]+\.[^@\s]+$/
email.test('a@b.com')                  // true
'2025-01-15'.match(/(\d{4})-(\d{2})/)  // ['2025-01', '2025', '01']
'a1b2'.replace(/\d/g, '#')             // 'a#b#'  — g = global (all matches)
```

## Numbers ↔ strings

```js
String(42), (42).toString(), `${42}`   // '42'
Number('42'), parseInt('42', 10)       // 42
(1234.5).toLocaleString('en-GB')       // '1,234.5'
(0.256).toFixed(2)                     // '0.26'
```

## Quick recap

- Backtick template literals: `` `Hi ${name}` ``.
- Strings are immutable; methods return new strings.
- `slice`, `split`, `join`, `includes`, `replaceAll`, `trim`, `padStart`.
- Reverse with `split('').reverse().join('')`.
