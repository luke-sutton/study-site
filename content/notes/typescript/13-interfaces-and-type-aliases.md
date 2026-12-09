# Interfaces & Type Aliases

> **Remember:** TypeScript is **structural** — if a value has the right **shape**, it fits the type, whatever it's called. Use `interface` or `type` to name shapes.

## Describing objects

```ts
interface User {
  id: number
  name: string
  email?: string               // optional
  readonly createdAt: Date     // can't be reassigned
}

type Point = { x: number; y: number }    // a type alias for the same idea
```

## interface vs type

| | `interface` | `type` |
|---|---|---|
| Object shapes | ✅ | ✅ |
| Unions (`A \| B`) | ❌ | ✅ |
| Primitives, tuples, function types | ❌ (functions possible but awkward) | ✅ |
| Extending | `extends` | `&` intersection |
| Declaration merging (re-open later) | ✅ | ❌ |

> **Tip:** Either works for object shapes. A common convention: `interface` for objects, `type` for unions and everything else.

```ts
interface Animal { name: string }
interface Dog extends Animal { bark(): void }

type Cat = Animal & { meow(): void }
```

## Structural typing

```ts
interface Named { name: string }
const p = { name: 'Ann', age: 30 }
const n: Named = p                     // ✅ p has at least `name: string`
```

But **object literals** written directly get *excess property checking*:

```ts
const n2: Named = { name: 'Ann', age: 30 }   // ❌ 'age' does not exist in type 'Named'
```

## Optional, readonly and index signatures

```ts
interface Config {
  readonly apiUrl: string
  timeout?: number
  [key: string]: unknown        // allow extra keys of any name
}
```

## Methods and function members

```ts
interface Logger {
  log(message: string): void
  level: 'info' | 'warn'
}

interface Formatter {
  (value: number): string       // call signature — the object itself is callable
}
```

## Declaration merging

```ts
interface Window { appVersion: string }   // merges with the built-in Window interface
```

Useful for extending library types; a `type` with the same name would be an error.

## Naming conventions

- `PascalCase` for type and interface names.
- No `I` prefix in TypeScript (unlike C#) — `User`, not `IUser`.

## Quick recap

- Structural typing: shape matters, not name.
- `interface` for objects (extendable, mergeable); `type` for unions, tuples and functions.
- `?` optional, `readonly`, index signatures for dynamic keys.
- Object literals get excess property checks.
