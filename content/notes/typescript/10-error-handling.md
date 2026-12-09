# Error Handling

> **Remember:** In TypeScript the `catch` variable is **`unknown`** (with `strict`), because anything can be thrown. Narrow it with `instanceof Error` before using `.message`.

## try / catch with unknown

```ts
try {
  JSON.parse(text)
} catch (err) {                       // err: unknown
  console.error(err.message)          // ❌ 'err' is of type 'unknown'

  if (err instanceof Error) {
    console.error(err.message)        // ✅
  } else {
    console.error('Unknown error', err)
  }
}
```

A helper keeps this tidy:

```ts
function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}
```

## Custom error classes

```ts
class ValidationError extends Error {
  constructor(public readonly field: string, message: string) {
    super(message)
    this.name = 'ValidationError'
  }
}

try {
  throw new ValidationError('email', 'Email is required')
} catch (err) {
  if (err instanceof ValidationError) {
    showError(err.field, err.message)     // err: ValidationError
  } else {
    throw err
  }
}
```

## Functions that throw

TypeScript doesn't track which exceptions a function throws. A function that **always** throws has return type `never`:

```ts
function fail(message: string): never {
  throw new Error(message)
}
```

## Result types instead of exceptions

For **expected** failures, returning a discriminated union makes the caller handle both cases:

```ts
type Result<T, E = string> =
  | { ok: true; value: T }
  | { ok: false; error: E }

function parseAge(input: string): Result<number> {
  const n = Number(input)
  return Number.isInteger(n) && n >= 0
    ? { ok: true, value: n }
    : { ok: false, error: 'Not a valid age' }
}

const result = parseAge('42')
if (result.ok) {
  console.log(result.value)       // number
} else {
  console.log(result.error)       // string
}
```

## Async errors

```ts
async function loadUser(id: number): Promise<User | null> {
  try {
    const res = await fetch(`/api/users/${id}`)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return (await res.json()) as User
  } catch (err) {
    console.error(getErrorMessage(err))
    return null
  }
}
```

## Validating untrusted data

Types disappear at runtime, so data from APIs, forms and `localStorage` should be **validated** — a schema library gives you both a runtime check and a type:

```ts
import { z } from 'zod'

const UserSchema = z.object({ id: z.number(), name: z.string() })
type User = z.infer<typeof UserSchema>

const user = UserSchema.parse(await res.json())   // throws if the shape is wrong
```

## Quick recap

- `catch (err)` gives `unknown` — narrow with `instanceof Error`.
- Custom errors extend `Error`, set `name`, can add typed fields.
- `never` for functions that always throw.
- Result unions for expected failures; validate untrusted data at runtime.
