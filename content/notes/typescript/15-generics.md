# Generics

> **Remember:** Generics are **type parameters** — placeholders that let one function, interface or class work with many types while keeping input and output types connected.

## Generic functions

```ts
function firstAny(arr: any[]): any { return arr[0] }          // loses type information
function first<T>(arr: T[]): T | undefined { return arr[0] }  // keeps it

const n = first([1, 2, 3])        // number | undefined (T inferred)
const s = first<string>(['a'])    // explicit
```

Naming convention: `T` (type), `K` (key), `V` (value), `E` (element).

## Generic interfaces and types

```ts
interface ApiResponse<T> {
  data: T
  error?: string
}
type UserResponse = ApiResponse<User>

interface Box<T = string> { value: T }    // default type parameter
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
s.push('x')     // ❌
```

## Constraints

```ts
function longest<T extends { length: number }>(a: T, b: T): T {
  return a.length >= b.length ? a : b
}
longest('abc', 'de')     // ✅
longest([1, 2], [3])     // ✅
longest(1, 2)            // ❌ numbers have no length
```

## keyof with generics

```ts
function getProp<T, K extends keyof T>(obj: T, key: K): T[K] {
  return obj[key]
}

getProp(user, 'name')    // string
getProp(user, 'nope')    // ❌
```

This is how libraries give autocomplete for property names.

## Generic React/Vue-style helpers

```ts
function groupBy<T, K extends PropertyKey>(items: T[], getKey: (item: T) => K): Record<K, T[]> {
  const result = {} as Record<K, T[]>
  for (const item of items) {
    const key = getKey(item)
    ;(result[key] ??= []).push(item)
  }
  return result
}

const byRole = groupBy(users, u => u.role)   // Record<'admin' | 'user', User[]>
```

## Quick recap

- `<T>` is usually inferred from arguments.
- `T extends X` constrains what `T` can be.
- `K extends keyof T` + `T[K]` for type-safe property access.
- Generic interfaces/classes reuse structure across types.
