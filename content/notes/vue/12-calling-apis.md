# Calling APIs

> **Remember:** Put every request in `src/api/` behind one small client (base URL, headers, error checks), so components call `getRooms()`, not URLs. Track `data`, `loading` and `error` and design all four states (loading, error, empty, data). `fetch` doesn't reject on 404 or 500: check `res.ok`. JSON has no dates, so convert date strings where the data arrives, and cancel stale requests with `AbortController`.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Load data and show it | `fetch` in `<script setup>` + `data` / `loading` / `error` refs |
| Keep URLs and headers out of components | `src/api/client.ts` (one `api()` helper) + `src/api/rooms.ts` (`getRooms()`…) |
| Send data | `fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })` |
| Treat 404/500 as errors | `if (!res.ok) throw new ApiError(res.status, …)` |
| Turn date strings into `Date`s | Map the DTO where you load it: `{ ...dto, start: new Date(dto.start) }` |
| Check the JSON really has the right shape | A Zod schema: `RoomSchema.parse(await res.json())` |
| Reuse loading/error logic | A `useFetch(url)` composable |
| Cancel a request the user no longer needs | `AbortController` + `signal`, aborted on change or unmount |
| Avoid CORS errors in development | `server.proxy` in `vite.config.ts` |
| Show live updates | `EventSource` (server → browser), SignalR or WebSocket (both ways) |
| Copy or store reactive data | `structuredClone(toRaw(form))` |
| Cache results | See [Caching & Performance](/notes/vue/caching-and-performance) |

## Call an API and show the result

Loading data is a **`fetch`** call plus refs for the data, the **loading** state and any **error**, so the template can show each one:

```vue
<!-- src/views/RoomsView.vue -->
<script setup lang="ts">
import { ref } from 'vue'

interface Room {
  id: number
  name: string
}

const rooms = ref<Room[]>([])
const loading = ref(true)
const error = ref('')

async function loadRooms() {
  loading.value = true
  error.value = ''
  try {
    const res = await fetch('/api/rooms')
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    rooms.value = await res.json()
  } catch {
    error.value = "Couldn't load the rooms."
  } finally {
    loading.value = false
  }
}

loadRooms()   // start straight away: fetching doesn't need the DOM
</script>

<template>
  <p v-if="loading">Loading…</p>
  <p v-else-if="error" role="alert">{{ error }} <button @click="loadRooms">Try again</button></p>
  <p v-else-if="rooms.length === 0">No rooms yet.</p>
  <ul v-else>
    <li v-for="room in rooms" :key="room.id">{{ room.name }}</li>
  </ul>
</template>
```

> **Gotcha:** `fetch` only rejects when the **network** fails. A 404 or 500 still **resolves**, so check `res.ok` yourself, as above.

> **Tip:** Every API-driven view has **four states**: loading, error, empty and success. Design all four.

## Put all API calls in one place

Move `fetch` out of components into **`src/api/`**. One small client handles the base URL, headers and errors; one file per area of the API exports plain functions:

```ts
// src/api/client.ts
import { config } from '@/config'

export class ApiError extends Error {
  constructor(public status: number, public body: unknown) {
    super(`API error ${status}`)
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${config.apiUrl}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init.headers },
    credentials: 'include',   // send cookies, if the API uses cookie sign-in
  })
  if (!res.ok) {
    const body = await res.json().catch(() => null)   // error bodies aren't always JSON
    throw new ApiError(res.status, body)
  }
  return res.status === 204 ? (undefined as T) : res.json()
}
```

```ts
// src/api/rooms.ts
import { api } from './client'
import type { Room } from '@/types/room'

export const getRooms = () => api<Room[]>('/api/rooms')
export const getRoom = (id: number) => api<Room>(`/api/rooms/${id}`)
export const createRoom = (room: Omit<Room, 'id'>) =>
  api<Room>('/api/rooms', { method: 'POST', body: JSON.stringify(room) })
export const deleteRoom = (id: number) => api<void>(`/api/rooms/${id}`, { method: 'DELETE' })
```

Components and stores now call `getRooms()`. They don't know about URLs, headers or how errors are detected, and a change (a new header, a new base URL) happens in one file.

**axios** is a popular alternative to `fetch`: it throws on non-2xx responses, parses JSON for you, and has interceptors and timeouts. Either works; keep it inside `src/api/` so you could swap later.

## Send data to the API

Sending JSON means **serialising** the value with `JSON.stringify` and saying so in the `Content-Type` header. Reading the response **deserialises** it:

```ts
const res = await fetch('/api/bookings', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ roomId: 3, title: 'Stand-up' }),   // serialise the request
})
const created: Booking = await res.json()                    // deserialise the response
```

| Method | Use for |
|---|---|
| `GET` | Reading (no body) |
| `POST` | Creating, or actions ("send", "cancel") |
| `PUT` / `PATCH` | Replacing / partly updating |
| `DELETE` | Deleting |

For file uploads, send a `FormData` instead, and **don't** set `Content-Type` yourself: the browser adds it with the right boundary.

```ts
const data = new FormData()
data.append('photo', fileInput.files![0])
await fetch('/api/rooms/3/photo', { method: 'POST', body: data })
```

## Turn date strings into dates

This is the gotcha you'll meet most. The API sends `"start": "2026-03-01T09:30:00+00:00"`, and after `res.json()` it's still a **string**:

```ts
const booking = await res.json()
booking.start.getHours()   // TypeError: getHours is not a function
```

TypeScript won't warn you if your interface says `start: Date`, because types are **removed** when the code runs. Convert where the data arrives, with a type for what the API sends and one for what the app uses:

```ts
// src/api/bookings.ts
interface BookingDto { id: number; roomId: number; start: string }   // what the API sends
export interface Booking { id: number; roomId: number; start: Date } // what the app uses

const toBooking = (dto: BookingDto): Booking => ({ ...dto, start: new Date(dto.start) })

export const getBookings = async () => (await api<BookingDto[]>('/api/bookings')).map(toBooking)
```

Another option is a **reviver**, which converts every ISO date string while parsing:

```ts
const isoDate = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/

const data = JSON.parse(text, (key, value) =>
  typeof value === 'string' && isoDate.test(value) ? new Date(value) : value)
```

> **Gotcha:** A **date-only** string such as `"2026-03-01"` is read as midnight **UTC**. For a user in New York, `new Date('2026-03-01').toLocaleDateString()` shows **28 February**. Keep date-only values (birthdays, booking dates) as strings, or use a date library, rather than turning them into `Date` objects.

## Check the API sent what you expected

`await res.json() as Room[]` is a **promise to TypeScript**, not a check. If the API changes `capacity` from a number to `{ seated, standing }`, your code breaks somewhere far away. Checking the data where it arrives catches it at the boundary with a clear message:

```ts
import { z } from 'zod'

const RoomSchema = z.object({
  id: z.number(),
  name: z.string(),
  capacity: z.number(),
  createdAt: z.coerce.date(),   // string → Date as part of the check
})
export type Room = z.infer<typeof RoomSchema>

export async function getRooms(): Promise<Room[]> {
  return z.array(RoomSchema).parse(await api<unknown>('/api/rooms'))   // throws if the shape is wrong
}
```

See [Forms & Validation](/notes/vue/forms-and-validation#check-a-big-form-with-a-schema) for more on Zod.

## Reuse loading and error logic

Writing the `loading` / `error` refs on every page gets repetitive. A **`useFetch`** composable packages them, re-fetches when the URL changes and cancels the old request:

```ts
// src/composables/useFetch.ts
import { ref, toValue, watchEffect, type MaybeRefOrGetter } from 'vue'

export function useFetch<T>(url: MaybeRefOrGetter<string>) {
  const data = ref<T | null>(null)
  const error = ref<Error | null>(null)
  const loading = ref(false)

  watchEffect(async (onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())   // cancel if the URL changes or the component unmounts
    loading.value = true
    error.value = null
    try {
      const res = await fetch(toValue(url), { signal: controller.signal })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      data.value = await res.json()
    } catch (e) {
      if ((e as Error).name !== 'AbortError') error.value = e as Error
    } finally {
      loading.value = false
    }
  })

  return { data, error, loading }
}
```

```vue
<script setup lang="ts">
import { useFetch } from '@/composables/useFetch'
import type { Room } from '@/types/room'

const props = defineProps<{ roomId: number }>()
const { data: room, loading, error } = useFetch<Room>(() => `/api/rooms/${props.roomId}`)
</script>

<template>
  <p v-if="loading">Loading…</p>
  <p v-else-if="error" role="alert">Couldn't load the room.</p>
  <RoomCard v-else-if="room" :room="room" />
</template>
```

For larger apps, a library such as **TanStack Query** does this plus caching, retries and refetching: see [Caching & Performance](/notes/vue/caching-and-performance#let-a-library-handle-caching).

## Cancel a request the user no longer needs

If the user types "oak" then "pine" quickly, the "oak" response might arrive **last** and overwrite the right results. An **`AbortController`** cancels a request; `fetch` then rejects with an `AbortError`, which you ignore:

```ts
let controller: AbortController | undefined

async function search(term: string) {
  controller?.abort()                      // cancel the previous search
  controller = new AbortController()
  try {
    const res = await fetch(`/api/rooms?search=${encodeURIComponent(term)}`, { signal: controller.signal })
    results.value = await res.json()
  } catch (e) {
    if ((e as Error).name !== 'AbortError') throw e
  }
}
```

In a watcher, `onWatcherCleanup` / `onCleanup` does the aborting for you, as in `useFetch` above. Also abort in `onUnmounted` for requests a component starts itself.

## Call the API without CORS errors in development

The dev server runs on `localhost:5173` and the API on another port, so the browser blocks the requests (**CORS**) unless the API allows that origin. The simplest fix in development is a **proxy**: the browser calls `/api/…` on the Vite server, which forwards it to the API.

```ts
// vite.config.ts
export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: {
      '/api': { target: 'https://localhost:5001', changeOrigin: true, secure: false },   // secure: false accepts the dev certificate
    },
  },
})
```

Then use relative URLs (`/api/rooms`) in development. In production, either serve the app and API from the same site, or configure CORS on the API ([Sign-in & Security in .NET](/notes/dotnet-api/sign-in-and-security#let-a-browser-front-end-on-another-site-call-the-api)).

## Call a versioned API

Many APIs put a **version** in the URL (`/api/v1/…`) so they can change without breaking older apps (see [API Versioning](/notes/dotnet-api/api-versioning) in .NET). Keep the version in **one place**, the API client, so moving to v2 is a single change:

```ts
// src/api/client.ts
const BASE_URL = `${config.apiUrl}/api/v1`
```

- When a new version arrives, you can move one area of the app at a time: a second client with `/api/v2` can live alongside the first.
- Watch for `Deprecation` or `Sunset` headers in responses: they're the API telling you to move.

## Get live updates from the server

| Technique | Direction | Use for |
|---|---|---|
| Polling (`setInterval` + fetch) | Browser asks repeatedly | Simple, infrequent updates |
| **Server-Sent Events** (`EventSource`) | Server → browser | Notifications, live feeds |
| **WebSockets** / **SignalR** | Both ways | Chat, collaboration, live dashboards |

### Server-Sent Events

```ts
import { onUnmounted, ref } from 'vue'

const notifications = ref<{ id: number; text: string }[]>([])
const events = new EventSource('/api/notifications/stream')
events.onmessage = (e) => notifications.value.unshift(JSON.parse(e.data))
onUnmounted(() => events.close())
```

`EventSource` reconnects by itself if the connection drops.

### SignalR (with an ASP.NET Core back end)

```ts
// src/composables/useChat.ts
import * as signalR from '@microsoft/signalr'
import { onMounted, onUnmounted, ref } from 'vue'

export function useChat() {
  const messages = ref<{ user: string; text: string }[]>([])
  const connection = new signalR.HubConnectionBuilder()
    .withUrl('/hubs/chat')
    .withAutomaticReconnect()
    .build()

  connection.on('ReceiveMessage', (user: string, text: string) => messages.value.push({ user, text }))
  onMounted(() => connection.start())
  onUnmounted(() => connection.stop())

  const send = (user: string, text: string) => connection.invoke('SendMessage', user, text)
  return { messages, send }
}
```

### A plain WebSocket

```ts
const socket = new WebSocket('wss://example.com/live')
socket.onmessage = (e) => (prices.value = JSON.parse(e.data))
socket.onopen = () => socket.send(JSON.stringify({ subscribe: 'rooms' }))
onUnmounted(() => socket.close())
```

Always **close connections** when the component unmounts, and handle reconnects (SignalR's `withAutomaticReconnect` does it for you).

## Copy or store reactive data

Vue's `reactive()` and `ref()` wrap objects in a **Proxy**. `JSON.stringify` works on them, but some browser APIs don't:

```ts
const form = reactive({ name: 'Ann', when: new Date('2026-03-01T09:30:00Z') })

JSON.stringify(form)            // '{"name":"Ann","when":"2026-03-01T09:30:00.000Z"}' ✓
structuredClone(form)           // DOMException: could not be cloned ✗
structuredClone(toRaw(form))    // ✓ a deep copy, and `when` is still a Date
```

- Use **`toRaw()`** before passing reactive data to `structuredClone`, `postMessage` (Web Workers) or IndexedDB.
- `structuredClone` copies **more** types than JSON (`Date`, `Map`, `Set`), so it's the better way to deep-copy a form.

## How it works

### What JSON can't hold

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

Convert the awkward types yourself before sending: `JSON.stringify({ tags: [...order.tags], extras: Object.fromEntries(order.extras) })`.

### Names and numbers

- ASP.NET Core sends **camelCase** JSON by default (`"displayName"`), which matches JavaScript. Some APIs use `snake_case` (`"display_name"`): map the names in your API module rather than using `user.display_name` all over the components.
- JSON numbers become JavaScript `number`s, which are exact only up to 2^53 − 1. If an API uses very large ids, ask for them as **strings**.
- `0.1 + 0.2` is `0.30000000000000004`. For money, have the API send **pence as integers** or a decimal **string**, and format it with `Intl.NumberFormat`.

### Server state and client state

Data from the API (**server state**) is a copy that can go out of date; data that only exists in the app (**client state**: an open menu, a draft) can't. Rule of thumb: **Pinia** or component refs for client state; your API module plus a cache, composable or query library for server state. Copying API data into Pinia is fine for small apps, but then you also own refreshing it.

### GraphQL

With a GraphQL back end, clients such as **Villus** or **Apollo** (`@vue/apollo-composable`) provide `useQuery` / `useMutation` composables that request exactly the fields a component needs.

## Quick recap

- One API client in `src/api/client.ts` (base URL, headers, `res.ok` check, 204) and plain functions per area; components never build URLs.
- Track `data`, `loading`, `error`; design loading, error, empty and success.
- `JSON.stringify` the body with `Content-Type: application/json`; `FormData` for files.
- Dates arrive as strings: convert where you load them; keep date-only values as strings; validate the shape with Zod.
- `useFetch` with `toValue` and `AbortController` re-fetches on change and cancels stale requests.
- A Vite proxy avoids CORS in development; keep the API version in the client.
- SSE for one-way pushes, SignalR/WebSockets for two-way; close them in `onUnmounted`.
- `toRaw()` before `structuredClone` or `postMessage`; `Set`/`Map`/`undefined` don't survive JSON.
