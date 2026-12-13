# APIs & Real-time

> **Remember:** Wrap API calls in an **API module** or **composable** that tracks `data`, `loading` and `error`. Always handle the loading and error states in the UI, cancel stale requests, and use **WebSockets / SignalR / Server-Sent Events** for live updates.

## Calling an API with fetch

```ts
// src/api/client.ts
const BASE_URL = import.meta.env.VITE_API_URL     // from .env files

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    credentials: 'include',                       // send cookies (if using cookie auth)
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.status === 204 ? (undefined as T) : res.json()
}

// src/api/todos.ts
export const getTodos = () => api<Todo[]>('/api/todos')
export const createTodo = (title: string) =>
  api<Todo>('/api/todos', { method: 'POST', body: JSON.stringify({ title }) })
```

Keeping calls in one place means components don't know about URLs or headers. **axios** is a popular alternative to `fetch` (interceptors, automatic JSON, timeouts).

## A useFetch composable

```ts
// src/composables/useFetch.ts
export function useFetch<T>(url: MaybeRefOrGetter<string>) {
  const data = ref<T | null>(null)
  const error = ref<Error | null>(null)
  const loading = ref(false)

  watchEffect(async (onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())           // cancel if the URL changes or the component unmounts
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
const props = defineProps<{ userId: number }>()
const { data: user, loading, error } = useFetch<User>(() => `/api/users/${props.userId}`)
</script>

<template>
  <p v-if="loading">Loading…</p>
  <p v-else-if="error" role="alert">Couldn't load the user. {{ error.message }}</p>
  <UserCard v-else-if="user" :user="user" />
</template>
```

> **Tip:** Every API-driven view has **four states**: loading, error, empty and success. Design all four.

## Server state libraries

**TanStack Query (Vue Query)** handles caching, deduplication, background refetching, retries and pagination for you:

```ts
const { data, isPending, error } = useQuery({ queryKey: ['todos'], queryFn: getTodos })
const queryClient = useQueryClient()
const { mutate } = useMutation({
  mutationFn: createTodo,
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ['todos'] }),   // refetch the list
})
```

Rule of thumb: **Pinia** for client/UI state; a query library (or composables) for **server** data. [Caching Data](/notes/vue/caching-data) explains `staleTime` and invalidation.

## Forms that submit to an API

```ts
const saving = ref(false)
const serverErrors = ref<Record<string, string[]>>({})

async function submit() {
  saving.value = true
  try {
    await createTodo(title.value)
    title.value = ''
  } catch (e) {
    // map a 400 ValidationProblemDetails { errors: { Title: ['Required'] } } to field errors
    // (see Form & Input Validation)
  } finally {
    saving.value = false
  }
}
```

Disable the submit button while saving to avoid double submissions.

## Versioned APIs

Many APIs put a **version** in the URL (`/api/v1/…`) so they can change without breaking older apps (see [API Versioning](/notes/dotnet-api/api-versioning) in .NET). Keep the version in **one place**, your API client, so moving to v2 is a single change:

```ts
// src/api/client.ts
const BASE_URL = `${import.meta.env.VITE_API_URL}/api/v1`
```

- When a new version arrives, move one area of the app at a time if you need to; a second client with `/api/v2` can live alongside the first while you switch.
- Watch for `api-deprecated-versions` or `Sunset` headers in responses: they're the API telling you to move.
- A web app is usually deployed **with** its API, so it can switch versions on release day. Mobile apps and other teams' code can't, which is why the old version stays for a while.

## Development proxy

Avoid CORS issues locally by proxying API calls through Vite:

```ts
// vite.config.ts
server: {
  proxy: { '/api': 'https://localhost:5001' },
}
```

## Real-time updates

| Technique | Direction | Use for |
|---|---|---|
| Polling (`setInterval` + fetch) | Client asks repeatedly | Simple, infrequent updates |
| **Server-Sent Events** (`EventSource`) | Server → client | Notifications, live feeds |
| **WebSockets** / **SignalR** | Both ways | Chat, collaboration, live dashboards |

### Server-Sent Events

```ts
const events = new EventSource('/api/notifications/stream')
events.onmessage = (e) => notifications.value.unshift(JSON.parse(e.data))
onUnmounted(() => events.close())
```

### SignalR (with an ASP.NET Core backend)

```ts
// composables/useChat.ts
import * as signalR from '@microsoft/signalr'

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

### Plain WebSocket

```ts
const socket = new WebSocket('wss://example.com/live')
socket.onmessage = (e) => prices.value = JSON.parse(e.data)
socket.send(JSON.stringify({ subscribe: 'BTC' }))
onUnmounted(() => socket.close())
```

Always **close connections** when the component unmounts, and handle reconnects.

## GraphQL clients

With a GraphQL backend, clients like **Villus** or **Apollo** (`@vue/apollo-composable`) provide `useQuery` / `useMutation` composables that request exactly the fields a component needs.

## Quick recap

- One API module; components call functions, not URLs.
- Composables (or TanStack Query) for `data` / `loading` / `error`; cancel with `AbortController`.
- Handle loading, error, empty and success states.
- Vite proxy in development; `VITE_` env vars for API URLs.
- SSE for one-way pushes, SignalR/WebSockets for two-way; clean up in `onUnmounted`.
