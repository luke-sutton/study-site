# Operators

> **Remember:** All JavaScript operators work in TypeScript. TypeScript adds **type-level** operators — `typeof`, `keyof`, indexed access `T[K]` — plus `as`, `!` and `satisfies` for talking to the compiler.

## JavaScript operators, typed

```ts
const total: number = price * qty        // arithmetic is checked: 'a' * 2 is an error
const name = input ?? 'Guest'            // string — TS knows null is removed
const street = user?.address?.street     // string | undefined
'5' + 1                                  // allowed (string), but '5' - 1 is an error
```

TypeScript flags comparisons that can never be true:

```ts
if (status === 'done') {}   // ❌ if status is 'idle' | 'loading', this can never match
```

## Type assertion: `as`

```ts
const input = document.getElementById('email') as HTMLInputElement
input.value
```

"Trust me, it's this type." **No runtime check** — if you're wrong, you get runtime bugs.

## Non-null assertion: `!`

```ts
document.getElementById('app')!.append(el)   // "this is definitely not null"
```

## `satisfies`

Checks a value against a type **without widening** its inferred type:

```ts
const routes = {
  home: '/',
  about: '/about',
} satisfies Record<string, string>

routes.home      // still knows the exact keys — autocomplete works
```

## Type-level operators

```ts
const settings = { theme: 'dark', fontSize: 14 }

type Settings = typeof settings          // { theme: string; fontSize: number }
type SettingKey = keyof Settings         // 'theme' | 'fontSize'
type Theme = Settings['theme']           // string — indexed access type

const sizes = ['sm', 'md', 'lg'] as const
type Size = typeof sizes[number]         // 'sm' | 'md' | 'lg'
```

| Operator | In type position means |
|---|---|
| `typeof value` | The type of a value |
| `keyof T` | Union of `T`'s keys |
| `T[K]` | Type of property `K` of `T` |
| `A \| B` | Union: either |
| `A & B` | Intersection: both |
| `T extends U ? X : Y` | Conditional type |

## Comparison table: talking to the compiler

| Syntax | Use | Safety |
|---|---|---|
| `x as T` | Override the inferred type | None — avoid when possible |
| `x!` | Remove `null` / `undefined` | None |
| `x satisfies T` | Check without changing the type | Safe |
| A type guard / `if` check | Narrow based on real runtime checks | Safe ✅ |

## Quick recap

- JS operators work as usual, but type-checked.
- `as` and `!` silence the compiler — prefer real checks.
- `satisfies` checks without widening.
- `typeof`, `keyof` and `T[K]` build types from values and other types.
