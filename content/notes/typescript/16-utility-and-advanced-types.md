# Utility & Advanced Types

> **Remember:** Utility types **transform existing types** so you don't repeat yourself. Reach for `Partial`, `Pick`, `Omit`, `Record` and `ReturnType` before writing types by hand.

## Everyday utility types

| Utility | Does |
|---|---|
| `Partial<T>` | All properties optional |
| `Required<T>` | All properties required |
| `Readonly<T>` | All properties readonly |
| `Pick<T, K>` | Keep only keys `K` |
| `Omit<T, K>` | Remove keys `K` |
| `Record<K, V>` | Object with keys `K` and values `V` |
| `Exclude<U, X>` | Remove union members: `Exclude<'a' \| 'b', 'a'>` → `'b'` |
| `Extract<U, X>` | Keep matching union members |
| `NonNullable<T>` | Remove `null` and `undefined` |
| `ReturnType<F>` | A function's return type |
| `Parameters<F>` | A tuple of a function's parameter types |
| `Awaited<T>` | Unwrap a promise type |

```ts
interface User { id: number; name: string; email: string; password: string }

type PublicUser = Omit<User, 'password'>
type UserUpdate = Partial<Pick<User, 'name' | 'email'>>

function updateUser(id: number, changes: UserUpdate) {}
updateUser(1, { name: 'New name' })
```

## Mapped types

Build a new type by looping over keys (this is how `Partial` works):

```ts
type MyPartial<T> = { [K in keyof T]?: T[K] }
type Flags<T> = { [K in keyof T]: boolean }
type Getters<T> = {
  [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K]   // key remapping
}
```

## Conditional types

```ts
type IsString<T> = T extends string ? true : false
type A = IsString<'hi'>   // true

type ElementType<T> = T extends (infer E)[] ? E : never   // `infer` extracts a type
type E = ElementType<number[]>   // number
```

Conditional types **distribute** over unions:

```ts
type ToArray<T> = T extends any ? T[] : never
type R = ToArray<string | number>   // string[] | number[]
```

## Template literal types

```ts
type Size = 'sm' | 'lg'
type Color = 'red' | 'blue'
type ClassName = `${Size}-${Color}`   // 4 combinations
```

## Quick recap

- `Partial`, `Pick`, `Omit`, `Record`, `ReturnType`, `Awaited` cover most needs.
- Mapped types loop over keys; `as` remaps key names.
- Conditional types branch; `infer` extracts; they distribute over unions.
