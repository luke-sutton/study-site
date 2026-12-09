# Interview Questions

> **Remember:** Answer in three beats: **a one-sentence definition**, **a tiny example**, and **why it matters / a gotcha**. Each answer below is short enough to say out loud; follow the links for the full notes.

## Fundamentals

### What's the difference between `var`, `let` and `const`?
`var` is function-scoped and hoisted as `undefined`; `let` and `const` are block-scoped and sit in the Temporal Dead Zone until declared. `const` can't be **reassigned**, but objects it points to can still be **mutated**. Default to `const`, use `let` when reassigning. → [Variables & Data Types](/notes/javascript/variables-and-data-types)

### What's the difference between `==` and `===`?
`===` compares type **and** value with no conversion; `==` converts types first (`0 == ''` is `true`). Always use `===`; the one common exception is `x == null` to catch both `null` and `undefined`. → [Operators](/notes/javascript/operators)

### What are the primitive types?
`string`, `number`, `bigint`, `boolean`, `undefined`, `null` and `symbol`. Everything else is an object. Primitives are copied by value; objects by reference.

### What's the difference between `null` and `undefined`?
`undefined` means "not assigned yet" (the default for variables, missing properties and missing arguments). `null` is an **intentional** "no value" set by a developer. `typeof null === 'object'` is a historic bug.

### Which values are falsy?
`false`, `0`, `-0`, `0n`, `''`, `null`, `undefined`, `NaN`. Everything else — including `'0'`, `[]` and `{}` — is truthy.

## Functions & scope

### What is a closure?
A function that **remembers the variables from where it was created**, even after that outer function has returned. Used for private state, function factories and callbacks. Example: a `makeCounter()` that returns a function incrementing a private `count`. → [Scope & Closures](/notes/javascript/scope-and-closures)

### What is hoisting?
Declarations are processed before code runs. Function declarations are fully hoisted (callable before they appear); `var` is hoisted as `undefined`; `let`/`const` are hoisted but unusable until their line (TDZ).

### How does `this` work?
It depends on **how a function is called**: `obj.method()` → `obj`; plain call → `undefined` in strict mode; `new` → the new object; `call/apply/bind` → whatever you pass. **Arrow functions** don't have their own `this` — they use the surrounding one.

### Arrow functions vs regular functions?
Arrows are shorter, have **no own `this`** or `arguments`, and can't be used with `new`. Great for callbacks; avoid them as object methods that need `this`. → [Functions](/notes/javascript/functions)

### What's the difference between `call`, `apply` and `bind`?
All set `this`. `call(thisArg, a, b)` and `apply(thisArg, [a, b])` call immediately; `bind(thisArg)` returns a **new function** for later.

## Async

### Explain the event loop.
JavaScript runs one thing at a time on the call stack. Async work (timers, network) happens outside, and callbacks are queued. After each task, the engine runs **all microtasks** (promise callbacks) before the next **macrotask** (`setTimeout`). That's why `Promise.then` runs before `setTimeout(fn, 0)`. → [Asynchronous Programming](/notes/javascript/asynchronous-programming)

### What is a Promise?
An object representing a future value: **pending**, then **fulfilled** or **rejected**. Chain with `.then`/`.catch`, or use `async/await`. `Promise.all` runs things in parallel and fails fast; `allSettled` waits for everything.

### What does `async/await` do?
It's syntax over promises: an `async` function always returns a promise, and `await` pauses **that function** until a promise settles, letting you write async code top-to-bottom with `try/catch`.

## Objects & arrays

### What is prototypal inheritance?
Every object links to a **prototype**; missing properties are looked up the chain. Classes are syntax sugar over this — methods live on `Class.prototype` and are shared by instances. → [Classes & Objects](/notes/javascript/classes-and-objects)

### Shallow vs deep copy?
`{...obj}` and `Object.assign` copy only the top level — nested objects are still shared. `structuredClone(obj)` makes a deep copy.

### `map` vs `forEach`?
`map` returns a **new array** of transformed values; `forEach` returns `undefined` and is for side effects. You can't `break` out of either — use `for...of` for that. → [Loops](/notes/javascript/loops)

## Browser

### What is event delegation?
Attaching **one listener to a parent** and using `event.target` to handle clicks on children — fewer listeners, and it works for elements added later. Relies on event **bubbling**. → [DOM & Events](/notes/javascript/dom-and-events)

### What's the difference between `localStorage`, `sessionStorage` and cookies?
`localStorage` persists until cleared, `sessionStorage` until the tab closes — both ~5 MB, strings only, not sent to the server. Cookies are small (~4 KB) and **sent with every request**.

### What are debounce and throttle?
**Debounce** runs a function only after calls **stop** for N ms (search-as-you-type). **Throttle** runs it **at most once** every N ms (scroll handlers).

## Quick recap

- Definition → example → why it matters.
- Know: `let/const`, `===`, closures, `this`, the event loop, promises, prototypes, delegation.
