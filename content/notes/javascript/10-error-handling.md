# Error Handling

> **Remember:** `throw` an `Error` object when something goes wrong, catch it with `try / catch` where you can actually handle it, and use `finally` for clean-up that must always run.

## try / catch / finally

```js
try {
  const data = JSON.parse(text)       // may throw SyntaxError
  console.log(data.name)
} catch (err) {
  console.error('Could not parse:', err.message)
} finally {
  console.log('Always runs')           // clean-up
}
```

`catch` without a variable is allowed if you don't need it: `catch { ... }`.

## Throwing errors

```js
function withdraw(balance, amount) {
  if (amount > balance) {
    throw new Error(`Insufficient funds: need ${amount}, have ${balance}`)
  }
  return balance - amount
}
```

> **Tip:** Always throw `Error` objects (not strings) — they carry a `message`, a `name` and a **stack trace**.

## Built-in error types

| Type | Thrown when |
|---|---|
| `Error` | Generic base type |
| `TypeError` | Wrong type, e.g. calling `undefined()` or reading a property of `null` |
| `ReferenceError` | Using a variable that doesn't exist |
| `SyntaxError` | Invalid code, or invalid JSON in `JSON.parse` |
| `RangeError` | Value out of range, e.g. `new Array(-1)` |
| `AggregateError` | Several errors at once (`Promise.any`) |

## Custom errors

```js
class ValidationError extends Error {
  constructor(field, message) {
    super(message)
    this.name = 'ValidationError'
    this.field = field
  }
}

try {
  throw new ValidationError('email', 'Email is required')
} catch (err) {
  if (err instanceof ValidationError) {
    showFieldError(err.field, err.message)
  } else {
    throw err                         // rethrow what you can't handle
  }
}
```

Wrap low-level errors while keeping the original:

```js
throw new Error('Failed to load settings', { cause: err })
```

## Errors in async code

```js
async function loadUser(id) {
  try {
    const res = await fetch(`/api/users/${id}`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)   // fetch doesn't throw on 404/500!
    return await res.json()
  } catch (err) {
    console.error(err)
    return null
  }
}

fetchData().then(handle).catch(err => console.error(err))   // promise style
```

Unhandled promise rejections show up in the console (and crash Node.js by default) — always `await` inside `try` or add `.catch`.

## Global handlers (last resort)

```js
window.addEventListener('error', e => report(e.error))
window.addEventListener('unhandledrejection', e => report(e.reason))
```

## Good practice

- Validate input early and throw clear messages.
- Don't swallow errors silently (`catch {}` with nothing inside hides bugs).
- Catch at the level that can **do something** — show a message, retry, fall back.
- Use the `cause` option to keep the original error.

## Quick recap

- `try / catch / finally`; throw `Error` objects.
- Know `TypeError`, `ReferenceError`, `SyntaxError`, `RangeError`.
- Custom errors extend `Error` and set `name`.
- `fetch` needs a manual `res.ok` check; catch async errors with `try` around `await`.
