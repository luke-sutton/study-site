# Collections

> **Remember:** Arrays are `T[]`, fixed-length arrays are **tuples**, dictionaries are `Record<K, V>` or `Map<K, V>`, and unique values are `Set<T>`. Mark things `readonly` when they shouldn't change.

## Arrays

```ts
const ids: number[] = [1, 2, 3]
const names: Array<string> = ['Ann', 'Bo']
const mixed: (string | number)[] = [1, 'two']
const matrix: number[][] = [[1, 2], [3, 4]]
const empty: string[] = []                 // annotate empty arrays — otherwise any[] / never[]
```

All JavaScript array methods are typed — see the JavaScript *Collections* page.

### Index access and undefined

```ts
const first = ids[0]          // number — but could be undefined at runtime!
```

With `"noUncheckedIndexedAccess": true` in `tsconfig`, `ids[0]` is `number | undefined`, forcing you to check.

## Readonly arrays

```ts
const colours: readonly string[] = ['red', 'green']
colours.push('blue')          // ❌ Property 'push' does not exist on type 'readonly string[]'
const sorted = colours.toSorted()    // ✅ non-mutating methods are fine
```

## Tuples

```ts
let point: [number, number] = [10, 20]
let entry: [name: string, age: number] = ['Ann', 31]   // labelled
let optional: [string, number?] = ['a']
const pair = ['x', 1] as const                          // readonly ['x', 1]

function useState<T>(initial: T): [T, (v: T) => void] { ... }
const [value, setValue] = useState(0)
```

## Objects as dictionaries

```ts
// Index signature
interface Scores { [name: string]: number }

// Record utility type — usually nicer
const scores: Record<string, number> = { Ann: 90, Bo: 85 }

// Record with a fixed set of keys — all must be present
type Theme = 'light' | 'dark'
const labels: Record<Theme, string> = { light: 'Light', dark: 'Dark' }

// Partial record — keys optional
const partial: Partial<Record<Theme, string>> = { light: 'Light' }
```

## Map and Set

```ts
const ages = new Map<string, number>()
ages.set('Ann', 31)
const age = ages.get('Ann')        // number | undefined — always check
if (ages.has('Ann')) { }

const tags = new Set<string>(['ts', 'vue'])
tags.add('css')
tags.add(42)                        // ❌
```

## Which one?

| Need | Type |
|---|---|
| List of one type | `T[]` |
| Fixed positions with different types | Tuple `[A, B]` |
| Dictionary with string keys | `Record<string, V>` or `Map<string, V>` |
| Every key of a union must be present | `Record<Union, V>` |
| Keys added/removed often, non-string keys | `Map<K, V>` |
| Unique values | `Set<T>` |
| Shouldn't be modified | `readonly T[]`, `ReadonlyMap`, `ReadonlySet`, `Readonly<T>` |

## Quick recap

- Annotate empty arrays; `readonly T[]` for inputs you won't change.
- Tuples for fixed positions; `as const` for readonly literals.
- `Record<K, V>` for dictionaries; `Map.get` returns `V | undefined`.
- Enable `noUncheckedIndexedAccess` to catch missing elements.
