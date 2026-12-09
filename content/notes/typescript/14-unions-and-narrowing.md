# Unions & Narrowing

> **Remember:** A **union** (`A | B`) means "one of these". **Narrowing** is TypeScript following your checks to work out which one you have. **Discriminated unions** (a shared literal `kind` field) are one of TypeScript's most useful patterns.

## Union types

```ts
type Id = number | string
type Status = 'idle' | 'loading' | 'success' | 'error'

function printId(id: Id) {
  if (typeof id === 'string') console.log(id.toUpperCase())   // string
  else console.log(id.toFixed(0))                             // number
}
```

## Built-in narrowing

| Check | Narrows by |
|---|---|
| `typeof x === 'string'` | Primitive type |
| `x instanceof Date` | Class |
| `'swim' in animal` | Property existence |
| `x === null`, `x === 'a'` | Equality |
| `if (x)` | Truthiness (removes `null`, `undefined`, `''`, `0`) |
| `Array.isArray(x)` | Array vs not |

## Discriminated unions

```ts
type RequestState =
  | { status: 'loading' }
  | { status: 'success'; data: string[] }
  | { status: 'error'; message: string }

function render(state: RequestState) {
  switch (state.status) {
    case 'loading': return 'Loading…'
    case 'success': return state.data.join(', ')   // data exists here
    case 'error':   return `Oops: ${state.message}` // message exists here
  }
}
```

This makes impossible states unrepresentable — you can't have `data` and `message` at the same time.

## Exhaustiveness with never

```ts
function assertNever(x: never): never {
  throw new Error('Unexpected: ' + JSON.stringify(x))
}

default:
  return assertNever(state)   // compile error if a new status isn't handled
```

## Custom type guards

```ts
interface Fish { swim(): void }
interface Bird { fly(): void }

function isFish(pet: Fish | Bird): pet is Fish {
  return 'swim' in pet
}

if (isFish(pet)) pet.swim()
else pet.fly()
```

### Assertion functions

```ts
function assertIsString(value: unknown): asserts value is string {
  if (typeof value !== 'string') throw new Error('Not a string')
}

assertIsString(input)
input.toUpperCase()   // input: string from here on
```

## Intersections

```ts
type Timestamped = { createdAt: Date }
type Post = { title: string } & Timestamped   // must have both
```

## Quick recap

- `A | B` = either; `A & B` = both.
- `typeof`, `instanceof`, `in`, equality and truthiness narrow types.
- Discriminated unions + `switch` + `assertNever` = safe state handling.
- `x is T` type guards and `asserts x is T` assertion functions.
