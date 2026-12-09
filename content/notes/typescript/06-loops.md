# Loops

> **Remember:** Loops are plain JavaScript (`for`, `for...of`, `while`, `forEach`, `map`). TypeScript **infers** the type of the loop variable from what you're looping over — the main gotchas are `for...in` keys and `Object.entries`.

## Loop syntax (same as JavaScript)

```ts
const scores: number[] = [90, 85, 72]

for (let i = 0; i < scores.length; i++) {
  console.log(i, scores[i])            // scores[i]: number (number | undefined with noUncheckedIndexedAccess)
}

for (const score of scores) {
  console.log(score.toFixed(1))        // score: number — inferred
}

for (const [index, score] of scores.entries()) {
  console.log(index, score)            // index: number, score: number
}

let attempts = 0
while (attempts < 3) {
  attempts++
}
```

`break`, `continue`, `do...while` and labels all work as in JavaScript. See the JavaScript *Loops* page for which loop to choose.

## Typed callbacks

Array methods infer their callback parameter types:

```ts
interface User { name: string; age: number }
const users: User[] = [{ name: 'Ann', age: 31 }]

const names = users.map(u => u.name)              // string[]
const adults = users.filter(u => u.age >= 18)     // User[]
const total = users.reduce((sum, u) => sum + u.age, 0)   // number
users.forEach(u => console.log(u.nme))            // ❌ Property 'nme' does not exist
```

### Filtering out null / undefined

```ts
const maybe: (string | null)[] = ['a', null, 'b']

const strings = maybe.filter(s => s !== null)     // string[] (TS 5.5+ infers this)
const strings2 = maybe.filter((s): s is string => s !== null)   // explicit type guard (older TS)
```

## Looping over objects

### `for...in` gives `string` keys

```ts
const user = { name: 'Ann', age: 31 }

for (const key in user) {
  console.log(user[key])     // ❌ Element implicitly has an 'any' type —
}                            //    key is `string`, not 'name' | 'age'
```

Why? An object can have **extra** properties at runtime, so TypeScript can't promise the keys are only the declared ones.

### Fixes

```ts
// 1. Object.entries — the easiest
for (const [key, value] of Object.entries(user)) {
  console.log(key, value)          // key: string, value: string | number
}

// 2. Cast the keys when you know the object is exact
for (const key of Object.keys(user) as (keyof typeof user)[]) {
  console.log(user[key])           // ✅ key: 'name' | 'age'
}

// 3. Use a Record / Map for dynamic keys
const ages: Record<string, number> = { Ann: 31 }
for (const name in ages) console.log(ages[name])   // ✅ number
```

## Looping over Maps and Sets

```ts
const scoresByName = new Map<string, number>([['Ann', 90]])
for (const [name, score] of scoresByName) {
  console.log(name, score)         // string, number
}

const tags = new Set<string>(['ts', 'js'])
for (const tag of tags) console.log(tag.toUpperCase())
```

## Readonly arrays in loops

```ts
function printAll(items: readonly string[]) {
  for (const item of items) console.log(item)   // ✅ reading is fine
  items.push('x')                               // ❌ can't modify
}
```

## Async loops

```ts
async function loadAll(urls: string[]): Promise<Response[]> {
  return Promise.all(urls.map(url => fetch(url)))   // Response[]
}
```

## Quick recap

- Loop syntax is JavaScript's; the loop variable's type is inferred.
- `map` / `filter` / `reduce` callbacks are typed automatically.
- `for...in` keys are `string` — use `Object.entries` or cast `Object.keys` deliberately.
- `readonly` arrays can be looped but not changed.
