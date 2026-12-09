# Scope, Closures & `this`

> **Remember:** **Scope** decides where a variable is visible. A **closure** is a function that remembers the variables from where it was created, even after that code has finished running.

## Types of scope

| Scope | Created by | Example |
|---|---|---|
| Global | Top level of a script | Visible everywhere (avoid) |
| Module | Top level of a module file | Visible in that file only |
| Function | Every function | `var`, `let`, `const` inside it |
| Block | Any `{ }` | `let` and `const` only |

Inner code can see outer variables, never the other way round. This **scope chain** is decided by where the code is **written** (*lexical scope*), not where it's called.

## Hoisting

Declarations are processed before code runs:

```js
sayHi()                  // works — function declarations are fully hoisted
function sayHi() { console.log('hi') }

console.log(a)           // undefined — var is hoisted and set to undefined
var a = 1

console.log(b)           // ReferenceError — Temporal Dead Zone
let b = 2
```

## Closures

```js
function makeCounter() {
  let count = 0                // private to this closure
  return {
    increment: () => ++count,
    get: () => count,
  }
}

const counter = makeCounter()
counter.increment()            // 1
counter.increment()            // 2
counter.get()                  // 2 — `count` lives on
```

Closures are used for:

- **Private state** (like the counter).
- **Function factories** — `const double = multiplyBy(2)`.
- **Callbacks** that remember data — event handlers, timers.
- **Memoisation** — caching results:

```js
function memoize(fn) {
  const cache = new Map()
  return n => {
    if (!cache.has(n)) cache.set(n, fn(n))
    return cache.get(n)
  }
}
```

### The classic loop bug

```js
for (var i = 0; i < 3; i++) setTimeout(() => console.log(i))   // 3, 3, 3
for (let i = 0; i < 3; i++) setTimeout(() => console.log(i))   // 0, 1, 2
```

`var` has one shared `i`; `let` creates a new binding for each iteration.

## `this`

`this` depends on **how a function is called** (except arrow functions, which inherit it).

```js
const user = {
  name: 'Ann',
  regular() { return this.name },          // 'Ann' when called as user.regular()
  arrow: () => this?.name,                  // NOT user — arrow takes outer `this`
  later() {
    setTimeout(() => console.log(this.name), 100)   // works: arrow keeps `this`
  },
}

const fn = user.regular
fn()                    // undefined / TypeError — lost its object
```

### call, apply and bind

```js
function intro(greeting) { return `${greeting}, I'm ${this.name}` }

intro.call({ name: 'Bo' }, 'Hi')        // call now, args listed
intro.apply({ name: 'Bo' }, ['Hi'])     // call now, args as array
const boIntro = intro.bind({ name: 'Bo' })  // new function with `this` fixed
boIntro('Hello')
```

## Quick recap

- Global, module, function and block scope; lexical scope chain.
- Function declarations hoist fully; `let`/`const` sit in the TDZ.
- Closures keep outer variables alive — private state, factories, memoisation.
- `this` depends on the call; arrows inherit it; `bind` fixes it.
