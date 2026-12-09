# Generics

> **Remember:** Generics are **type parameters** — placeholders that let one function or type work with many types while keeping them connected.

## The problem generics solve

```ts
function firstAny(arr: any[]): any { return arr[0] }      // loses type info
function first<T>(arr: T[]): T | undefined { return arr[0] }

const n = first([1, 2, 3])        // n: number | undefined (T inferred as number)
const s = first<string>(['a'])    // explicit
```

`T` is just a name. Convention: `T` (type), `K` (key), `V` (value), `E` (element).

## Generic interfaces and types

```ts
interface ApiResponse<T> {
  data: T
  error?: string
}

type UserResponse = ApiResponse<User>

interface Box<T = string> {   // default type parameter
  value: T
}
```

## Generic classes

```ts
class Stack<T> {
  private items: T[] = []
  push(item: T) { this.items.push(item) }
  pop(): T | undefined { return this.items.pop() }
}

const s = new Stack<number>()
s.push(1)
s.push('x')   // Error
```

## Constraints with `extends`

Restrict what `T` can be:

```ts
function longest<T extends { length: number }>(a: T, b: T): T {
  return a.length >= b.length ? a : b
}
longest('abc', 'de')      // OK — strings have length
longest([1, 2], [3])      // OK
longest(1, 2)             // Error — numbers have no length
```

## `keyof` and indexed access

```ts
interface User { id: number; name: string }

type UserKeys = keyof User      // 'id' | 'name'
type NameType = User['name']    // string

function getProp<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key]
}
getProp(user, 'name')   // string
getProp(user, 'nope')   // Error
```

This is how libraries give you autocomplete on property names.

## Generics with async code

```ts
async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  return res.json() as Promise<T>
}

const users = await getJson<User[]>('/api/users')
```

> **Gotcha:** `getJson<User[]>` doesn't *check* the data — it just trusts the server. Validate untrusted data at the boundary.

## Quick recap

- `<T>` = type parameter, usually inferred from arguments.
- `T extends X` constrains `T`.
- `keyof T` gives the union of keys; `T[K]` looks up a property type.
- Generics keep inputs and outputs linked.
