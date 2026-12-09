# Utility & Advanced Types

> **Remember:** Utility types **transform existing types** so you don't repeat yourself.

## The everyday utility types

```ts
interface User {
  id: number
  name: string
  email: string
  password: string
}
```

| Utility | What it does | Example result |
|---|---|---|
| `Partial<T>` | All properties optional | update payloads |
| `Required<T>` | All properties required | |
| `Readonly<T>` | All properties readonly | immutable state |
| `Pick<T, K>` | Keep only keys `K` | `Pick<User, 'id' \| 'name'>` |
| `Omit<T, K>` | Remove keys `K` | `Omit<User, 'password'>` |
| `Record<K, V>` | Object with keys `K`, values `V` | `Record<string, number>` |
| `Exclude<U, X>` | Remove members from a union | `Exclude<'a' \| 'b', 'a'>` → `'b'` |
| `Extract<U, X>` | Keep matching union members | |
| `NonNullable<T>` | Remove `null` and `undefined` | |
| `ReturnType<F>` | Return type of a function | |
| `Parameters<F>` | Tuple of parameter types | |
| `Awaited<T>` | Unwrap a Promise type | `Awaited<Promise<string>>` → `string` |

```ts
type PublicUser = Omit<User, 'password'>
type UserUpdate = Partial<Pick<User, 'name' | 'email'>>

function updateUser(id: number, changes: UserUpdate) {}
updateUser(1, { name: 'New name' })
```

## `typeof` in type position

Turn a value into a type:

```ts
const defaultSettings = { theme: 'dark', fontSize: 14 }
type Settings = typeof defaultSettings   // { theme: string; fontSize: number }
```

## Mapped types

Build a new type by looping over keys. This is how `Partial` is built:

```ts
type MyPartial<T> = { [K in keyof T]?: T[K] }
type Flags<T> = { [K in keyof T]: boolean }
type Getters<T> = { [K in keyof T as `get${Capitalize<string & K>}`]: () => T[K] }
```

## Conditional types

"If T looks like X, use A, else B":

```ts
type IsString<T> = T extends string ? true : false
type A = IsString<'hi'>   // true

// `infer` pulls a type out
type ElementType<T> = T extends (infer E)[] ? E : never
type E = ElementType<number[]>   // number
```

When `T` is a union, conditional types **distribute** over each member:

```ts
type ToArray<T> = T extends any ? T[] : never
type R = ToArray<string | number>   // string[] | number[]
```

## Template literal types

```ts
type Size = 'sm' | 'lg'
type Color = 'red' | 'blue'
type ClassName = `${Size}-${Color}`  // 'sm-red' | 'sm-blue' | 'lg-red' | 'lg-blue'
type EventName = `on${Capitalize<'click' | 'hover'>}` // 'onClick' | 'onHover'
```

## Declaration files

`.d.ts` files describe types for JavaScript code without implementations. Packages without built-in types often have them in `@types/package-name`.

```ts
// globals.d.ts
declare global {
  interface Window { analytics: { track(e: string): void } }
}
export {}
```

## Quick recap

- Reach for `Partial`, `Pick`, `Omit`, `Record`, `ReturnType` before writing types by hand.
- Mapped types loop over keys; conditional types branch; `infer` extracts.
- Template literal types build string unions.
