# Narrowing & Type Guards

> **Remember:** **Narrowing** is TypeScript following your `if` checks to work out a more specific type inside each branch.

## Built-in narrowing

```ts
function show(value: string | number | string[] | null) {
  if (value === null) return                 // equality narrowing
  if (typeof value === 'string') value       // string
  else if (typeof value === 'number') value  // number
  else value                                 // string[]
}

if (err instanceof Error) err.message        // instanceof narrowing
if ('swim' in animal) animal.swim()          // `in` narrowing
if (user) user.name                          // truthiness narrowing
```

## Discriminated unions

Give every member of a union a shared **literal "tag"** property. Checking the tag narrows the whole object.

```ts
type Result =
  | { status: 'success'; data: string[] }
  | { status: 'error'; message: string }
  | { status: 'loading' }

function render(r: Result) {
  switch (r.status) {
    case 'success': return r.data.join(', ')   // r has data
    case 'error':   return `Oops: ${r.message}` // r has message
    case 'loading': return 'Loading…'
  }
}
```

> **Tip:** Discriminated unions are one of the most useful patterns in TypeScript — use them for API results, Redux-style actions and UI state.

## Exhaustiveness checking with `never`

```ts
function assertNever(x: never): never {
  throw new Error('Unexpected: ' + x)
}

switch (r.status) {
  case 'success': ...
  case 'error': ...
  case 'loading': ...
  default: return assertNever(r)   // compile error if a new status is added but not handled
}
```

## Custom type guards

A function returning `x is Type` tells TS what a `true` result means.

```ts
interface Fish { swim(): void }
interface Bird { fly(): void }

function isFish(pet: Fish | Bird): pet is Fish {
  return (pet as Fish).swim !== undefined
}

if (isFish(pet)) pet.swim()   // narrowed to Fish
else pet.fly()                // narrowed to Bird
```

### Assertion functions

```ts
function assertIsString(v: unknown): asserts v is string {
  if (typeof v !== 'string') throw new Error('Not a string')
}
assertIsString(input)
input.toUpperCase()   // input is string from here on
```

## Type assertions (`as`)

```ts
const input = document.getElementById('email') as HTMLInputElement
input.value
```

`as` tells the compiler "trust me". It does **no runtime check** — if you're wrong, you get runtime bugs.

The **non-null assertion** `!` says "this isn't null/undefined":

```ts
document.getElementById('app')!.append(el)
```

> **Warning:** Prefer real checks over `as` and `!`. Every assertion is a place a bug can hide.

## `satisfies`

Checks a value matches a type **without widening** it:

```ts
const routes = {
  home: '/',
  about: '/about',
} satisfies Record<string, string>

routes.home   // type is still the specific object, autocomplete works
```

## `as const`

Makes everything `readonly` and keeps literal types:

```ts
const sizes = ['sm', 'md', 'lg'] as const   // readonly ['sm', 'md', 'lg']
type Size = typeof sizes[number]            // 'sm' | 'md' | 'lg'
```

## Quick recap

- `typeof`, `instanceof`, `in`, equality and truthiness all narrow.
- Discriminated unions + `switch` = clean, type-safe state handling.
- `never` gives exhaustiveness checks.
- `x is T` for custom guards; avoid `as` and `!` when you can.
