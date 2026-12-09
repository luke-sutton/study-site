# Async JavaScript & the Event Loop

> **Remember:** JavaScript runs on **one thread**. Slow work (network, timers) is handed off, and its callback is queued to run when the call stack is empty.

## The event loop in 4 parts

1. **Call stack** — the function currently running. One at a time.
2. **Web APIs / Node APIs** — timers, `fetch`, file I/O happen *outside* JS.
3. **Task queue** (macrotasks) — `setTimeout`, `setInterval`, I/O, UI events.
4. **Microtask queue** — Promise callbacks (`.then`, `await` continuations), `queueMicrotask`.

**The loop:** run the current script → empty the **entire** microtask queue → run **one** macrotask → empty microtasks again → repeat (and the browser may render between tasks).

```js
console.log('1')
setTimeout(() => console.log('2'), 0)
Promise.resolve().then(() => console.log('3'))
console.log('4')
// Output: 1, 4, 3, 2
```

Why? `1` and `4` are synchronous. Microtasks (`3`) run before the next macrotask (`2`).

## Callbacks (the old way)

```js
getUser(id, (err, user) => {
  if (err) return handle(err)
  getOrders(user, (err, orders) => {
    // nesting deeper and deeper... "callback hell"
  })
})
```

## Promises

A **Promise** represents a value that will exist in the future. States: **pending** → **fulfilled** or **rejected** (then it's *settled* and never changes).

```js
const p = new Promise((resolve, reject) => {
  setTimeout(() => resolve('done'), 1000)
})

p.then(value => console.log(value))
 .catch(err => console.error(err))
 .finally(() => console.log('always runs'))
```

`.then` returns a **new promise**, so you can chain. Returning a value passes it on; throwing rejects.

## async / await

`async`/`await` is promise syntax that reads like synchronous code.

```js
async function loadUser(id) {
  try {
    const res = await fetch(`/api/users/${id}`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return await res.json()
  } catch (err) {
    console.error(err)
    throw err
  }
}
```

- An `async` function **always returns a promise**.
- `await` pauses *that function only* — the rest of the program keeps going.
- Use `try/catch` for errors.

> **Gotcha:** `fetch` only rejects on network failure. A 404 or 500 still *resolves* — check `res.ok`.

## Running things in parallel

```js
// Sequential — slow (waits for each in turn)
const a = await getA()
const b = await getB()

// Parallel — fast
const [a2, b2] = await Promise.all([getA(), getB()])
```

| Combinator | Resolves when | Rejects when |
|---|---|---|
| `Promise.all` | all fulfil (array of values) | **any** rejects (fails fast) |
| `Promise.allSettled` | all settle (array of `{status, value/reason}`) | never |
| `Promise.race` | first to **settle** | first to settle is a rejection |
| `Promise.any` | first to **fulfil** | all reject (`AggregateError`) |

> **Gotcha:** `array.forEach(async ...)` does **not** wait. Use `for...of` with `await`, or `Promise.all(array.map(async ...))`.

## Timers

```js
const id = setTimeout(fn, 1000)  // run once after >= 1000ms
clearTimeout(id)
const iv = setInterval(fn, 1000) // repeat
clearInterval(iv)
```

`setTimeout(fn, 0)` doesn't run immediately — it runs after the current code *and all microtasks*.

## Cancelling with AbortController

```js
const controller = new AbortController()
fetch('/api/search?q=x', { signal: controller.signal })
controller.abort()  // fetch rejects with an AbortError
```

## Debounce vs throttle

- **Debounce:** wait until calls *stop* for N ms, then run once (search-as-you-type).
- **Throttle:** run at most once every N ms (scroll handlers).

```js
function debounce(fn, ms) {
  let t
  return (...args) => {
    clearTimeout(t)
    t = setTimeout(() => fn(...args), ms)
  }
}
```

## Quick recap

- Single thread + event loop. Microtasks (promises) beat macrotasks (timers).
- Promises: pending → fulfilled/rejected. Chain with `.then`, catch errors.
- `async` functions return promises; `await` inside `try/catch`.
- Use `Promise.all` for parallel work; know `allSettled`, `race`, `any`.
