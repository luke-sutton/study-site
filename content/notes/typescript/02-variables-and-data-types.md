# Variables & Data Types

> **Remember:** Annotate with `: type` after the name, but let TypeScript **infer** types where it can. Prefer `unknown` over `any`.

## Annotations and inference

```ts
let name: string = 'Ann'      // explicit annotation
let age = 30                  // inferred: number
const label = 'hi'            // inferred: 'hi' (a literal type, because const)
let maybe: string | null = null

age = 'thirty'                // ❌ Type 'string' is not assignable to type 'number'
```

> **Tip:** Annotate function parameters and public return types; let TypeScript infer local variables.

## Primitive types

| Type | Example |
|---|---|
| `string` | `'hello'` |
| `number` | `42`, `3.14` |
| `boolean` | `true` |
| `bigint` | `10n` |
| `symbol` | `Symbol('id')` |
| `null` / `undefined` | Their own types under `strictNullChecks` |

Use the lowercase names — `String`, `Number`, `Boolean` are wrapper objects.

## Special types

| Type | Meaning |
|---|---|
| `any` | Turns checking **off**. Avoid — it spreads. |
| `unknown` | Could be anything, but you must **narrow** it before use. Safe `any`. |
| `void` | A function returns nothing useful |
| `never` | Can never happen (always throws, or an exhausted union) |
| `object` | Any non-primitive |

```ts
function parse(json: string): unknown {
  return JSON.parse(json)
}
const data = parse('{"a":1}')
data.a                          // ❌ 'data' is of type 'unknown'
if (typeof data === 'object' && data !== null && 'a' in data) {
  data.a                        // ✅ after narrowing
}
```

## Literal types

```ts
let direction: 'up' | 'down' = 'up'   // only these exact values
direction = 'left'                     // ❌
const port = 8080                      // type is 8080, not number
```

## Arrays and tuples

```ts
let ids: number[] = [1, 2, 3]
let names: Array<string> = ['Ann']
let point: [number, number] = [10, 20]               // tuple: fixed length & types
let entry: [name: string, age: number] = ['Ann', 31] // labelled tuple
const frozen: readonly string[] = ['a']              // can't push/modify
```

## Enums and `as const`

```ts
enum Color { Red = 'RED', Blue = 'BLUE' }   // generates real JavaScript
const Status = { Idle: 'idle', Loading: 'loading' } as const
type Status = typeof Status[keyof typeof Status]   // 'idle' | 'loading'
```

Many teams prefer literal unions or `as const` objects over enums.

## Type aliases

Give any type a name:

```ts
type ID = string | number
type Point = { x: number; y: number }
let userId: ID = 42
```

(See *Interfaces & Type Aliases*.)

## Quick recap

- `let x: Type = value`; rely on inference for locals.
- Lowercase primitive types; `unknown` over `any`.
- Literal types and unions restrict values to exact options.
- `T[]`, tuples `[A, B]`, `readonly` arrays.
