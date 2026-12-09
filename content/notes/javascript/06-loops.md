# Loops

> **Remember:** Use `for...of` to loop over **values** (arrays, strings, Maps, Sets), a classic `for` when you need the **index** or custom steps, and `while` when you don't know how many times you'll loop. Use array methods (`map`, `filter`) to **transform** data.

## Which loop should I use?

| I want to… | Use |
|---|---|
| Go through every item of an array/string | `for (const item of items)` |
| Count / need the index / step by 2 | `for (let i = 0; i < n; i++)` |
| Index **and** value | `for (const [i, item] of items.entries())` |
| Loop over an object's keys and values | `for (const [key, value] of Object.entries(obj))` |
| Repeat until a condition changes | `while (condition)` |
| Run at least once | `do { } while (condition)` |
| Build a new array from an old one | `items.map(...)` / `items.filter(...)` |
| Run something for each item (no result) | `items.forEach(...)` |

## Classic `for` loop

```js
for (let i = 0; i < 5; i++) {
  console.log(i)              // 0, 1, 2, 3, 4
}

for (let i = 10; i > 0; i -= 2) {
  console.log(i)              // 10, 8, 6, 4, 2 — counting down in steps
}

const fruits = ['apple', 'banana', 'cherry']
for (let i = 0; i < fruits.length; i++) {
  console.log(i, fruits[i])
}
```

The three parts: **start** (`let i = 0`), **condition** checked before each pass (`i < 5`), **update** after each pass (`i++`).

## `for...of` — loop over values

```js
for (const fruit of fruits) {
  console.log(fruit)
}

for (const char of 'hello') {
  console.log(char)           // h, e, l, l, o
}

for (const [index, fruit] of fruits.entries()) {
  console.log(index, fruit)   // 0 'apple', 1 'banana', ...
}

const ages = new Map([['Ann', 31], ['Bo', 25]])
for (const [name, age] of ages) {
  console.log(name, age)
}
```

## `for...in` — loop over object **keys**

```js
const user = { name: 'Ann', age: 31 }
for (const key in user) {
  console.log(key, user[key])   // 'name' 'Ann', 'age' 31
}
```

> **Gotcha:** Don't use `for...in` on arrays — it gives **string** indexes and can include inherited properties. Prefer `Object.entries` + `for...of` for objects:

```js
for (const [key, value] of Object.entries(user)) {
  console.log(key, value)
}
```

## `while` and `do...while`

```js
let attempts = 0
while (attempts < 3) {
  console.log('Trying...', attempts)
  attempts++
}

let input
do {
  input = prompt('Type yes')    // runs at least once
} while (input !== 'yes')
```

> **Warning:** Make sure something inside the loop eventually makes the condition false, or you'll create an **infinite loop**.

## `break` and `continue`

```js
for (const n of [1, 2, 3, 4, 5, 6]) {
  if (n === 2) continue        // skip this one, go to the next
  if (n === 5) break           // stop the loop completely
  console.log(n)               // 1, 3, 4
}
```

### Breaking out of nested loops

```js
outer: for (const row of grid) {
  for (const cell of row) {
    if (cell === target) break outer   // label exits both loops
  }
}
```

## Array methods (functional loops)

```js
const nums = [1, 2, 3, 4]

nums.forEach((n, i) => console.log(i, n))      // side effects; returns undefined
const doubled = nums.map(n => n * 2)           // [2, 4, 6, 8]
const evens = nums.filter(n => n % 2 === 0)    // [2, 4]
const total = nums.reduce((sum, n) => sum + n, 0) // 10
const firstBig = nums.find(n => n > 2)         // 3
const anyBig = nums.some(n => n > 3)           // true
const allPositive = nums.every(n => n > 0)     // true
```

> **Gotcha:** You can't `break` out of `forEach`. Use `for...of` (or `some`/`find`, which stop early) if you need to stop.

## Repeating something N times

```js
for (let i = 0; i < 3; i++) console.log('Hi')
Array.from({ length: 3 }, (_, i) => i * 10)    // [0, 10, 20]
```

## Looping with `await`

```js
for (const url of urls) {
  const res = await fetch(url)       // one after another (sequential)
}
await Promise.all(urls.map(url => fetch(url)))   // all at once (parallel)
```

> **Gotcha:** `forEach(async ...)` does **not** wait — use `for...of` or `Promise.all`.

## Quick recap

- `for...of` for values, classic `for` for indexes/steps, `while` for unknown counts.
- `for...in` is for object keys — not arrays.
- `break` stops, `continue` skips; labels exit nested loops.
- `map`/`filter`/`reduce` build new values; you can't `break` a `forEach`.
