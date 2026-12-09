# Functions, Scope & Closures

> **Remember:** A closure is a function that *remembers the variables from where it was created*, even after that outer code has finished.

## Ways to write a function

```js
// 1. Function declaration — hoisted (can be called before it appears)
function add(a, b) { return a + b }

// 2. Function expression — not hoisted
const add2 = function (a, b) { return a + b }

// 3. Arrow function — shorter, and no own `this`
const add3 = (a, b) => a + b
const square = x => x * x
const makeObj = () => ({ ok: true })  // wrap object literals in ()
```

## Parameters

```js
function greet(name = 'friend', ...rest) {  // default + rest params
  return `Hi ${name}, plus ${rest.length} others`
}
greet()                 // 'Hi friend, plus 0 others'
greet('Ann', 'B', 'C')  // 'Hi Ann, plus 2 others'
```

## Scope

**Scope** = where a variable can be seen.

1. **Global scope** — visible everywhere.
2. **Function scope** — variables inside a function.
3. **Block scope** — `let`/`const` inside `{ }`.

Inner code can see outer variables, never the other way round. This chain of "look outward" is the **scope chain**, and it is decided by where code is *written* (**lexical scope**), not where it is called.

## Hoisting

Declarations are processed before code runs.

```js
sayHi()               // works — function declarations are fully hoisted
function sayHi() { console.log('hi') }

console.log(a)        // undefined — var is hoisted and set to undefined
var a = 1

console.log(b)        // ReferenceError — b is in the Temporal Dead Zone
let b = 2
```

## Closures

```js
function makeCounter() {
  let count = 0              // private variable
  return function () {
    count++
    return count
  }
}

const counter = makeCounter()
counter() // 1
counter() // 2  — `count` lives on inside the closure
```

**Why closures matter:**

- **Private state** (like the counter above).
- **Function factories** — `const double = multiplyBy(2)`.
- **Callbacks & event handlers** that remember data.
- **Memoisation** — caching results.

### The classic loop bug

```js
for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i))   // 3, 3, 3 — one shared `i`
}
for (let i = 0; i < 3; i++) {
  setTimeout(() => console.log(i))   // 0, 1, 2 — new `i` per iteration
}
```

## `this`

`this` depends on **how a function is called**, not where it's written (except arrow functions).

| How it's called | `this` is… |
|---|---|
| `obj.method()` | `obj` |
| `fn()` (plain call) | `undefined` in strict mode / modules, else `window` |
| `new Fn()` | the newly created object |
| `fn.call(x)`, `fn.apply(x)`, `fn.bind(x)` | `x` |
| Arrow function | `this` from the surrounding code (lexical) |

```js
const user = {
  name: 'Ann',
  regular() { return this.name },
  arrow: () => this.name,             // NOT user — arrow takes outer `this`
  later() { setTimeout(() => console.log(this.name)) } // works: arrow keeps `this`
}
```

### `call`, `apply`, `bind`

```js
function intro(greeting) { return `${greeting}, I'm ${this.name}` }
intro.call({ name: 'Bo' }, 'Hi')       // args listed
intro.apply({ name: 'Bo' }, ['Hi'])    // args as array
const boIntro = intro.bind({ name: 'Bo' }) // returns a new function
```

## Higher-order functions

A **higher-order function** takes a function as an argument or returns one.

```js
const nums = [1, 2, 3]
nums.map(n => n * 2)            // [2, 4, 6]

const multiplyBy = factor => n => n * factor
const triple = multiplyBy(3)
triple(5) // 15
```

## IIFE

An **Immediately Invoked Function Expression** runs once, straight away, to create a private scope (common before modules existed):

```js
(function () {
  const secret = 42
})()
```

## Pure functions

A **pure function** always returns the same output for the same input and has **no side effects** (doesn't change outside state). Easier to test and reason about.

## Quick recap

- Declarations are hoisted; expressions and arrows aren't.
- Lexical scope: inner sees outer.
- Closures keep outer variables alive — used for privacy and factories.
- `this` depends on the call site; arrows inherit it.
