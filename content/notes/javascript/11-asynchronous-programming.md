# Asynchronous Programming

> **Remember:** JavaScript runs on **one thread**. Slow work (network, timers) happens outside it and its callback is queued. **Promises** represent future values; `async`/`await` lets you write promise code that reads top-to-bottom.

## Why async?

If `fetch` blocked the thread, the whole page would freeze. Instead it returns immediately with a **Promise**, and your code continues.

## Callbacks (the original style)

```js
setTimeout(() => console.log('1 second later'), 1000)
button.addEventListener('click', () => console.log('clicked'))
```

Nesting callbacks for sequential steps leads to "callback hell" — promises fix that.

## Promises

A promise is **pending**, then settles as **fulfilled** (with a value) or **rejected** (with an error).

```js
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

fetch('/api/user')
  .then(res => res.json())         // each .then returns a new promise
  .then(user => console.log(user))
  .catch(err => console.error(err))
  .finally(() => hideSpinner())
```

## async / await

```js
async function showUser() {
  try {
    const res = await fetch('/api/user')   // pauses this function only
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const user = await res.json()
    console.log(user)
  } catch (err) {
    console.error(err)
  }
}
```

- An `async` function **always returns a promise**.
- `await` can only be used inside `async` functions (or at the top level of modules).

## Sequential vs parallel

```js
// Sequential — the second waits for the first (slower)
const a = await getA()
const b = await getB()

// Parallel — both start at once
const [a2, b2] = await Promise.all([getA(), getB()])
```

| Combinator | Resolves when | Rejects when |
|---|---|---|
| `Promise.all` | **All** fulfil → array of values | **Any** rejects |
| `Promise.allSettled` | All settle → array of `{ status, value/reason }` | Never |
| `Promise.race` | The first one **settles** | The first to settle rejects |
| `Promise.any` | The first one **fulfils** | All reject (`AggregateError`) |

## The event loop

1. **Call stack** — runs your synchronous code.
2. **Web/Node APIs** — timers, network, I/O happen outside JavaScript.
3. **Microtask queue** — promise callbacks (`.then`, code after `await`).
4. **Task (macrotask) queue** — `setTimeout`, events, I/O callbacks.

After each task, **all microtasks run** before the next task.

```js
console.log('1')
setTimeout(() => console.log('2'), 0)
Promise.resolve().then(() => console.log('3'))
console.log('4')
// 1, 4, 3, 2
```

## Timers

```js
const id = setTimeout(fn, 1000)     // once, after at least 1000ms
clearTimeout(id)
const iv = setInterval(fn, 1000)    // repeatedly
clearInterval(iv)
```

## Cancelling with AbortController

```js
const controller = new AbortController()
fetch('/api/search?q=js', { signal: controller.signal })
controller.abort()                  // the fetch rejects with an AbortError
```

## Debounce

Run a function only after calls have **stopped** for a while (search-as-you-type):

```js
function debounce(fn, ms) {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), ms)
  }
}
```

**Throttle** is the cousin: run at most once every N ms (scroll handlers).

## Quick recap

- Promises: pending → fulfilled / rejected; chain with `.then`, handle with `.catch`.
- `async` functions return promises; `await` inside `try/catch`.
- `Promise.all` for parallel work; know `allSettled`, `race`, `any`.
- Microtasks (promises) run before macrotasks (timers).
