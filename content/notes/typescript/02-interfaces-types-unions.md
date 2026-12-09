# Interfaces, Type Aliases & Unions

> **Remember:** TypeScript is **structural** — if a value has the right *shape*, it fits the type, whatever it's called.

## Object types

```ts
interface User {
  id: number
  name: string
  email?: string            // optional
  readonly createdAt: Date  // can't be reassigned
}

type Point = { x: number; y: number }   // type alias for the same idea
```

## `interface` vs `type`

| | `interface` | `type` |
|---|---|---|
| Object shapes | ✅ | ✅ |
| Unions (`A \| B`) | ❌ | ✅ |
| Primitives, tuples, functions | ❌ (functions are possible but awkward) | ✅ |
| Extend | `extends` | `&` (intersection) |
| Declaration merging (re-open later) | ✅ | ❌ |

> **Tip:** Either is fine for object shapes. Many teams use `interface` for objects and `type` for everything else.

```ts
interface Animal { name: string }
interface Dog extends Animal { bark(): void }

type Cat = Animal & { meow(): void }   // intersection = both
```

## Structural typing

```ts
interface Named { name: string }
const p = { name: 'Ann', age: 30 }
const n: Named = p    // OK — p has at least a `name: string`
```

But **object literals** passed directly get *excess property checking*:

```ts
const n2: Named = { name: 'Ann', age: 30 }  // Error: 'age' does not exist in type 'Named'
```

## Union types

A value that can be **one of several** types:

```ts
type Id = number | string
type Status = 'idle' | 'loading' | 'success' | 'error'   // literal union

function printId(id: Id) {
  if (typeof id === 'string') console.log(id.toUpperCase())  // narrowed to string
  else console.log(id.toFixed(0))                            // narrowed to number
}
```

Literal unions are TypeScript's lightweight alternative to enums.

## Enums

```ts
enum Direction { Up, Down }           // numeric: Up = 0, Down = 1
enum Color { Red = 'RED', Blue = 'BLUE' }  // string enum
```

Enums *do* produce runtime JavaScript (unlike most TS). Many teams prefer:

```ts
const Color = { Red: 'RED', Blue: 'BLUE' } as const
type Color = typeof Color[keyof typeof Color]   // 'RED' | 'BLUE'
```

## Function types

```ts
type Handler = (event: MouseEvent) => void

interface Api {
  get(url: string): Promise<unknown>
}

function on(name: string, handler: Handler) {}
```

### Overloads

```ts
function format(x: number): string
function format(x: Date): string
function format(x: number | Date): string {
  return typeof x === 'number' ? x.toFixed(2) : x.toISOString()
}
```

## Index signatures & Records

```ts
interface Dictionary { [key: string]: number }
const scores: Record<string, number> = { ann: 10, bo: 7 }
```

## Classes in TypeScript

```ts
class Account {
  private balance = 0         // TS-only privacy (compile time)
  #pin = 1234                 // JS runtime privacy
  constructor(public readonly owner: string) {}  // parameter property

  deposit(amount: number): void { this.balance += amount }
}

interface Shape { area(): number }
class Square implements Shape {
  constructor(private size: number) {}
  area() { return this.size ** 2 }
}

abstract class Base {
  abstract describe(): string          // subclasses must implement
}
```

Access modifiers: `public` (default), `protected` (class + subclasses), `private` (class only).

## Quick recap

- Structural typing: shape matters, not name.
- `interface` for objects; `type` for unions, tuples, everything.
- Unions (`A | B`) + literal types model states well.
- Parameter properties (`constructor(private x: T)`) cut boilerplate.
