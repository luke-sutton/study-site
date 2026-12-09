# Asynchronous Programming

> **Remember:** An `async` function returns `Promise<T>`. Type the **resolved** value: `Promise<User>`, not `User`. `Awaited<T>` unwraps a promise type.

## Typing async functions

```ts
async function getUser(id: number): Promise<User> {
  const res = await fetch(`/api/users/${id}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json() as Promise<User>
}

async function save(): Promise<void> {     // resolves with nothing
  await fetch('/api/save', { method: 'POST' })
}

const user = await getUser(1)              // user: User
```

> **Gotcha:** `res.json()` returns `Promise<any>`. The `as User` cast is a promise to the compiler, not a check — validate if the data matters.

## A typed fetch helper

```ts
async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json() as Promise<T>
}

const products = await getJson<Product[]>('/api/products')   // Product[]
```

## Parallel promises keep their types

```ts
const [user, orders] = await Promise.all([getUser(1), getOrders(1)])
// user: User, orders: Order[]

const results = await Promise.allSettled([getUser(1), getUser(2)])
for (const r of results) {
  if (r.status === 'fulfilled') console.log(r.value)   // User
  else console.error(r.reason)                         // any
}
```

## Creating promises

```ts
const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}
```

## Awaited and ReturnType

```ts
type UserResult = Awaited<ReturnType<typeof getUser>>   // User
type A = Awaited<Promise<Promise<number>>>             // number
```

## Floating promises

Forgetting `await` is a common bug. The ESLint rule `@typescript-eslint/no-floating-promises` catches it:

```ts
save()            // ⚠️ not awaited — errors are lost
await save()      // ✅
void save()       // ✅ deliberately fire-and-forget
```

## Async iteration

```ts
async function* pages(): AsyncGenerator<Product[]> {
  let page = 1
  while (true) {
    const items = await getJson<Product[]>(`/api/products?page=${page++}`)
    if (!items.length) return
    yield items
  }
}

for await (const batch of pages()) console.log(batch.length)
```

The event loop and `Promise.all` / `race` / `any` work exactly as in JavaScript.

## Quick recap

- `async function f(): Promise<T>`; `Promise<void>` for no value.
- Generic helpers like `getJson<T>()` type API responses (without validating them).
- `Promise.all` preserves each element's type.
- `Awaited<T>` unwraps promise types; lint for floating promises.
