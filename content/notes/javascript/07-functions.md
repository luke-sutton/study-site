# Functions

> **Remember:** Functions are **values** — you can store them in variables, pass them to other functions and return them. Arrow functions are shorter and don't have their own `this`.

## Three ways to write a function

```js
// 1. Function declaration — hoisted, so it can be called before it appears
function add(a, b) {
  return a + b
}

// 2. Function expression
const subtract = function (a, b) {
  return a - b
}

// 3. Arrow function
const multiply = (a, b) => a * b          // implicit return
const square = x => x * x                 // one parameter: brackets optional
const makeUser = () => ({ active: true }) // wrap object literals in ()
const log = msg => {                      // block body needs an explicit return
  console.log(msg)
}
```

A function with no `return` returns `undefined`.

## Parameters

```js
function greet(name = 'friend', greeting = 'Hi') {   // default values
  return `${greeting}, ${name}!`
}
greet()                 // 'Hi, friend!'
greet('Ann', 'Hello')   // 'Hello, Ann!'

function sum(...nums) {                              // rest parameter → array
  return nums.reduce((total, n) => total + n, 0)
}
sum(1, 2, 3)            // 6

function createUser({ name, age = 0 }) {             // destructure an options object
  return { name, age }
}
createUser({ name: 'Bo' })
```

JavaScript doesn't check argument counts: missing arguments are `undefined`, extras are ignored.

## Returning multiple values

Return an array or object and destructure it:

```js
function minMax(nums) {
  return { min: Math.min(...nums), max: Math.max(...nums) }
}
const { min, max } = minMax([3, 1, 4])
```

## Functions as values (higher-order functions)

```js
function repeat(times, action) {        // takes a function
  for (let i = 0; i < times; i++) action(i)
}
repeat(3, i => console.log('Step', i))

const multiplyBy = factor => n => n * factor   // returns a function
const triple = multiplyBy(3)
triple(5)                               // 15
```

**Callbacks** are functions you pass in to be called later — `addEventListener`, `setTimeout`, `array.map`.

## Arrow functions vs regular functions

| | Regular `function` | Arrow `=>` |
|---|---|---|
| Own `this` | Yes — depends on how it's called | No — uses the surrounding `this` |
| `arguments` object | Yes | No (use `...rest`) |
| Can be used with `new` | Yes | No |
| Hoisted | Declarations are | No |
| Best for | Object methods, constructors | Callbacks, short helpers |

## `this` in one table

| How it's called | `this` is |
|---|---|
| `obj.method()` | `obj` |
| `fn()` | `undefined` (strict mode) |
| `new Fn()` | The new object |
| `fn.call(x)` / `fn.apply(x)` / `fn.bind(x)` | `x` |
| Arrow function | Whatever `this` was outside it |

(More detail in *Scope & Closures*.)

## Pure functions

A **pure function** returns the same output for the same input and has **no side effects**. They're easy to test:

```js
const addTax = (price, rate) => price * (1 + rate)   // pure
let total = 0
const addToTotal = n => { total += n }                 // impure — changes outside state
```

## Recursion

A function that calls itself needs a **base case**:

```js
function factorial(n) {
  if (n <= 1) return 1          // base case
  return n * factorial(n - 1)   // recursive case
}
```

## Immediately invoked function expression (IIFE)

```js
(() => {
  const secret = 42   // private scope; common before modules existed
})()
```

## Generator functions

A **generator** is a function written with `function*` that can pause and carry on later. Each `yield` hands one value back and pauses; calling `next()` resumes it until the next `yield`. You rarely call `next()` yourself: `for...of` and spread do it for you.

```js
function* countTo(n) {
  for (let i = 1; i <= n; i++) {
    yield i            // pause here and hand back i
  }
}

const it = countTo(3)
console.log(it.next())     // { value: 1, done: false }
console.log([...it])       // [ 2, 3 ]  (carries on from where it paused)

for (const n of countTo(2)) console.log(n)   // 1, then 2
```

Values are only produced when asked for, so a generator can even describe an endless sequence: the caller decides when to stop.

> **Note:** Generators are much less common in everyday JavaScript than `async`/`await`, but they're how custom iterables are built.

## Quick recap

- Declarations are hoisted; expressions and arrows aren't.
- Defaults (`b = 1`), rest (`...args`) and destructured options objects.
- Functions can take and return functions.
- Arrows have no own `this` — great for callbacks, not for object methods.
- `function*` makes a generator: `yield` pauses and hands back a value; `for...of` pulls the values.
