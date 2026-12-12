# Serialisation & Deserialisation

> **Remember:** The front end talks to APIs and storage in **JSON**. `JSON.stringify` turns values into text; `JSON.parse` (and `res.json()`) turns text back into plain objects. JSON has **no dates, `Map`s, `Set`s, `undefined` or classes**, so they're lost or changed on the way. Convert dates yourself, check the shape of API data at run time, and use `toRaw` or `structuredClone` with Vue's reactive objects.

## The basics

**Serialisation** turns a value into text you can send or store. **Deserialisation** turns the text back into a value.

```ts
const body = JSON.stringify({ title: 'Buy milk', done: false })
// '{"title":"Buy milk","done":false}'

const todo = JSON.parse(body)
// { title: 'Buy milk', done: false }
```

You do this every time you call an API:

```ts
const res = await fetch('/api/todos', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(newTodo),              // serialise the request
})
const created: Todo = await res.json()        // deserialise the response
```

## What JSON can't hold

JSON only has strings, numbers, booleans, `null`, arrays and plain objects. Everything else is changed or dropped **without an error**:

```ts
const order = {
  id: 1,
  placedAt: new Date('2026-03-01T09:30:00Z'),
  notes: undefined,
  tags: new Set(['gift']),
  extras: new Map([['wrap', true]]),
  save() {},
  big: NaN,
}

JSON.stringify(order)
// '{"id":1,"placedAt":"2026-03-01T09:30:00.000Z","tags":{},"extras":{},"big":null}'
```

| Value | After `JSON.stringify` |
|---|---|
| `Date` | An ISO string (`"2026-03-01T09:30:00.000Z"`) |
| `undefined`, functions | **Left out** of objects; `null` inside arrays |
| `Set`, `Map` | `{}`: the contents are **lost** |
| `NaN`, `Infinity` | `null` |
| `BigInt` (`10n`) | Throws `TypeError: Do not know how to serialize a BigInt` |
| Class instances | Plain objects: methods and the class are gone |

Convert the awkward types yourself before sending:

```ts
JSON.stringify({ tags: [...order.tags], extras: Object.fromEntries(order.extras) })
// '{"tags":["gift"],"extras":{"wrap":true}}'
```

## Dates come back as strings

This is the gotcha you'll meet most. An API sends `"placedAt": "2026-03-01T09:30:00+00:00"`, and after `res.json()` it's still a **string**:

```ts
const order = await res.json()
order.placedAt.getFullYear()   // TypeError: getFullYear is not a function
```

TypeScript won't warn you if your interface says `placedAt: Date`, because types are **removed** when the code runs. The JSON is whatever the server sent.

Two fixes:

**1. Convert where you load the data** (simplest and clearest):

```ts
interface OrderDto { id: number; placedAt: string; total: number }   // what the API sends
interface Order { id: number; placedAt: Date; total: number }        // what the app uses

const toOrder = (dto: OrderDto): Order => ({ ...dto, placedAt: new Date(dto.placedAt) })

const orders = (await api<OrderDto[]>('/api/orders')).map(toOrder)
```

**2. A reviver** that converts every ISO date string during `JSON.parse`:

```ts
const isoDate = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/

const data = JSON.parse(text, (key, value) =>
  typeof value === 'string' && isoDate.test(value) ? new Date(value) : value)
```

> **Gotcha:** A **date-only** string such as `"2026-03-01"` is read as midnight **UTC**. For a user in New York, `new Date('2026-03-01').toLocaleDateString()` shows **28 February**. Keep date-only values (birthdays, booking dates) as strings, or use a date library, rather than turning them into `Date` objects.

## Check the shape at run time

`await res.json() as Product[]` is a **promise to TypeScript**, not a check. If the API changes `price` from a number to `{ amount, currency }`, your code breaks somewhere far away. Validating the data where it arrives catches it at the boundary, with a clear message:

```ts
import { z } from 'zod'

const ProductSchema = z.object({
  id: z.number(),
  name: z.string(),
  price: z.number(),
  createdAt: z.coerce.date(),   // string → Date as part of the check
})

const products = z.array(ProductSchema).parse(await res.json())   // throws if the shape is wrong
```

See [Form & Input Validation](/notes/vue/form-and-input-validation) for more on Zod.

## Names: camelCase and PascalCase

ASP.NET Core sends **camelCase** JSON by default (`"displayName"`), which matches JavaScript style. Some APIs use `snake_case` (`"display_name"`). Map the names in **one place** (your API module) rather than using `user.display_name` all over your components.

## Reactive objects

Vue's `reactive()` and `ref()` wrap objects in a **Proxy**. `JSON.stringify` works on them, but some browser APIs don't:

```ts
const form = reactive({ name: 'Ann', when: new Date('2026-03-01T09:30:00Z') })

JSON.stringify(form)            // '{"name":"Ann","when":"2026-03-01T09:30:00.000Z"}' ✓
structuredClone(form)           // DOMException: could not be cloned ✗
structuredClone(toRaw(form))    // ✓ a deep copy, and `when` is still a Date
```

- Use **`toRaw()`** before passing reactive data to `structuredClone`, `postMessage` (Web Workers) or IndexedDB.
- `structuredClone` copies **more** types than JSON (`Date`, `Map`, `Set`), so it's the better way to deep-copy a form, for example to reset it later.

## Saving to `localStorage`

`localStorage` only stores **strings**, so everything goes through JSON:

```ts
localStorage.setItem('settings', JSON.stringify(settings))
const settings = JSON.parse(localStorage.getItem('settings') ?? 'null') ?? defaultSettings
```

Wrap `JSON.parse` in `try`/`catch`: the stored text might be corrupted, or written by an older version of your app. [Caching Data](/notes/vue/caching-data) shows a version-checked helper.

## Numbers and precision

- JSON numbers become JavaScript `number`s, which are exact only up to 2^53 − 1. `JSON.parse('{"id": 9007199254740993}').id` gives `9007199254740992`. If an API uses very large IDs (some databases and Twitter-style IDs do), ask for them as **strings**.
- `0.1 + 0.2` is `0.30000000000000004`. For money, have the API send **pence as integers** or a decimal **string**, and format it with `Intl.NumberFormat`.

## Quick recap

- `JSON.stringify` / `JSON.parse` (and `res.json()`) convert between values and text.
- Dates become strings, `Set`/`Map` become `{}`, `undefined` disappears, `BigInt` throws.
- Convert dates where you load data (or with a reviver); keep date-only values as strings.
- TypeScript types don't check JSON; validate API data with a schema such as Zod.
- Use `toRaw()` with reactive objects before `structuredClone` or `postMessage`.
- Large IDs and money need care: strings or integer pence.
