# Caching & Performance

> **Remember:** Cache API data so the app doesn't ask again for what it already has: a small in-memory cache (store the **promise**, key by everything that changes the result) or **TanStack Query**. Every cache needs an **expiry**, must be **invalidated** after changes and **cleared on sign-out**. For speed: lazy-load pages and heavy components, use `shallowRef` and virtual scrolling for big data, and **measure** before optimising.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Not fetch the same thing twice | A `cached(key, ttl, load)` helper in `src/services/cache.ts` |
| Show old data instantly, then refresh | Stale-while-revalidate (below) or TanStack Query |
| Let a library do caching | **TanStack Query**: `useQuery({ queryKey, queryFn, staleTime })` |
| Refetch after a change | `invalidate('rooms:')` / `queryClient.invalidateQueries({ queryKey: ['rooms'] })` |
| Keep a page's state when switching pages | `<KeepAlive>` around the routed component |
| Keep data between visits | `localStorage` with a version and a timestamp (below) |
| Work offline | A service worker (`vite-plugin-pwa`) |
| Clear everything on sign-out | `clearCache()`, `queryClient.clear()`, remove `localStorage` keys |
| Make the first load smaller | Lazy-load routes and heavy components (`defineAsyncComponent`) |
| Show a long list quickly | A virtual list (`useVirtualList` from VueUse, `vue-virtual-scroller`) |
| Stop Vue tracking a huge object | `shallowRef` (or `markRaw` for things that should never be reactive) |
| Skip re-rendering parts that never change | `v-once`; `v-memo="[deps]"` for big lists |
| Find what's slow | Vue DevTools performance timeline, the browser's Performance tab, Lighthouse |
| See what's in the bundle | `rollup-plugin-visualizer` |

## Cache API results in memory

A small module-level `Map` keeps results for as long as the tab is open:

```ts
// src/services/cache.ts
interface Entry<T> {
  value: Promise<T>
  expires: number
}

const store = new Map<string, Entry<unknown>>()

export function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const hit = store.get(key) as Entry<T> | undefined
  if (hit && hit.expires > Date.now()) return hit.value

  const value = load().catch((err) => {
    store.delete(key)          // don't remember failures
    throw err
  })
  store.set(key, { value, expires: Date.now() + ttlMs })
  return value
}

export function invalidate(prefix: string) {
  for (const key of store.keys()) if (key.startsWith(prefix)) store.delete(key)
}

export function clearCache() {
  store.clear()
}
```

```ts
// src/api/rooms.ts
export const getTags = () =>
  cached('tags', 60 * 60_000, () => api<Tag[]>('/api/tags'))                        // 1 hour

export const getRooms = (page: number) =>
  cached(`rooms:page:${page}`, 60_000, () => api<Room[]>(`/api/rooms?page=${page}`)) // 1 minute

export async function updateRoom(id: number, changes: Partial<Room>) {
  await api(`/api/rooms/${id}`, { method: 'PATCH', body: JSON.stringify(changes) })
  invalidate('rooms:')   // every cached page of rooms is now out of date
}
```

Two details make this work well:

- It stores the **promise**, not the result. If three components ask for the tags at the same moment, they share **one** request.
- A failed request is **removed**, so one network blip isn't remembered for an hour.

> **Gotcha:** Put everything that changes the result into the key: page, filters, sort order, language. One `rooms` key for page 1 and page 2 is a bug waiting to happen.

## Show cached data straight away and refresh it

Users prefer seeing **something** straight away. **Stale-while-revalidate** means: show the cached copy immediately, fetch a fresh one in the background, then swap it in:

```ts
// src/composables/useRooms.ts
import { ref } from 'vue'
import { getRoomsFresh } from '@/api/rooms'

const lastKnown: { rooms?: Room[] } = {}   // module level: shared by every component

export function useRooms() {
  const rooms = ref<Room[]>(lastKnown.rooms ?? [])   // instant, possibly old
  const refreshing = ref(true)

  getRoomsFresh()
    .then((fresh) => {
      rooms.value = fresh
      lastKnown.rooms = fresh
    })
    .finally(() => (refreshing.value = false))

  return { rooms, refreshing }
}
```

## Let a library handle caching

**TanStack Query** (Vue Query) does all of the above: caching by key, sharing requests, stale-while-revalidate, retries, and refetching when the tab regains focus.

```bash
npm install @tanstack/vue-query
```

```ts
// src/main.ts
import { VueQueryPlugin } from '@tanstack/vue-query'
app.use(VueQueryPlugin)
```

```ts
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'

const page = ref(1)

const { data: rooms, isPending, error } = useQuery({
  queryKey: ['rooms', { page }],         // the cache key (refs inside are tracked)
  queryFn: () => getRooms(page.value),
  staleTime: 60_000,                     // treat data as fresh for 1 minute
  gcTime: 5 * 60_000,                    // forget unused data after 5 minutes
})

const queryClient = useQueryClient()
const { mutate: save } = useMutation({
  mutationFn: (room: Room) => updateRoom(room.id, room),
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ['rooms'] }),   // refetch the lists
})
```

| Option | Meaning |
|---|---|
| `staleTime` | How long data counts as fresh; no refetch during this time (default `0`) |
| `gcTime` | How long **unused** data stays in memory before it's removed (default 5 minutes) |
| `invalidateQueries` | Mark matching data as stale and refetch anything on screen |

> **Tip:** Use **Pinia** for state that belongs to the app (the open sidebar, a draft form) and a query library for **server data**. Copying API data into Pinia by hand means you also have to write the caching and invalidation yourself.

## Keep a page's state when switching pages

**`<KeepAlive>`** caches **component instances**, so switching away and back keeps their state (scroll position, form input, loaded data) instead of building them again:

```vue
<!-- src/App.vue -->
<RouterView v-slot="{ Component }">
  <KeepAlive :include="['RoomsView']" :max="5">
    <component :is="Component" />
  </KeepAlive>
</RouterView>
```

`include` matches the component's **name**, which `<script setup>` takes from the file name (`RoomsView.vue` → `RoomsView`). Use **`onActivated`** to refresh data when a kept-alive component is shown again, and `onDeactivated` to pause timers.

## Save data between visits

Memory is cleared when the tab closes. To keep data **between visits**, save it to `localStorage` (small, simple, strings only) or **IndexedDB** (larger, structured, async). Save a version and a time with it:

```ts
// src/services/storage.ts
interface Saved<T> {
  version: number
  savedAt: number
  data: T
}
const VERSION = 2   // bump when the shape of the data changes

export function saveToStorage<T>(key: string, data: T) {
  const saved: Saved<T> = { version: VERSION, savedAt: Date.now(), data }
  localStorage.setItem(key, JSON.stringify(saved))
}

export function loadFromStorage<T>(key: string, maxAgeMs: number): T | null {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null') as Saved<T> | null
    if (!saved || saved.version !== VERSION || Date.now() - saved.savedAt > maxAgeMs) return null
    return saved.data
  } catch {
    return null     // corrupted, or written by an old version of the app
  }
}
```

The **version** stops a new release reading old, differently shaped data, and the **timestamp** stops week-old data being shown as current. `JSON` has its own gotchas with dates and `Map`s: see [Calling APIs](/notes/vue/calling-apis#what-json-cant-hold).

> **Warning:** `localStorage` can be read by **any script on your page**, including one injected by an XSS attack. Never store tokens or sensitive personal data there.

**Service workers** can cache whole pages and API responses for **offline** use (a Progressive Web App). `vite-plugin-pwa` (built on Workbox) generates one for you.

## Clear caches on sign-out

If Ann signs out and Ben signs in on the same computer, Ben must not see Ann's bookings from the cache:

```ts
async function signOut() {
  await api('/api/auth/sign-out', { method: 'POST' })
  clearCache()                  // our in-memory cache
  queryClient.clear()           // TanStack Query
  localStorage.removeItem('recently-viewed')
  await router.push({ name: 'sign-in' })
}
```

## Load pages and heavy components only when needed

The less JavaScript the first page needs, the faster it appears. Split code so each part downloads when it's used:

```ts
// Routes: one file per page
{ path: '/reports', component: () => import('@/views/ReportsView.vue') }
```

```vue
<script setup lang="ts">
import { defineAsyncComponent, ref } from 'vue'

// A heavy component (a chart, a rich-text editor) downloaded the first time it's shown
const RoomChart = defineAsyncComponent(() => import('@/components/RoomChart.vue'))
const showChart = ref(false)
</script>

<template>
  <button @click="showChart = true">Show usage chart</button>
  <RoomChart v-if="showChart" />
</template>
```

Also check what you import: a whole utility library for one function, or a date library with every locale, can double the bundle. `rollup-plugin-visualizer` shows what's inside.

## Show long lists quickly

Rendering 10,000 rows creates 10,000 sets of elements. Options, from simplest:

- **Paginate** or "load more": show 50 at a time.
- **Virtual scrolling**: render only the rows on screen (`useVirtualList` from VueUse, `vue-virtual-scroller`).
- **`shallowRef`** for the data: Vue then doesn't make every row reactive, which saves memory and time when the list is replaced as a whole.
- **`v-memo="[row.id, row.selected]"`** on each row: Vue skips re-rendering it unless those values change.
- **`v-once`** for content that never changes after the first render.

```ts
import { markRaw, shallowRef } from 'vue'

const rows = shallowRef<Row[]>([])   // replace rows.value to update
const map = markRaw(new MapLibrary.Map(el))   // a third-party object Vue should never make reactive
```

## Find out what's slow

- **Measure first.** The browser's **Performance** tab and the **Vue DevTools** timeline show which components render and how long they take.
- **Lighthouse** (in Chrome DevTools) scores load speed and Core Web Vitals and suggests fixes.
- `npm run build` prints each file's size, and warns about chunks over 500 kB.

Common culprits: big images (use WebP/AVIF at the right size), large libraries, too many requests on first load, and watchers or computeds doing heavy work on every keystroke (debounce them).

## How it works

### Layers of caching

| Layer | Holds | Lasts | You configure it in |
|---|---|---|---|
| Browser HTTP cache | Files and API responses, by URL | Per the `Cache-Control` header | The server or host |
| In-memory (a `Map`, TanStack Query, Pinia) | API data | Until the tab closes | Your code |
| `localStorage` / IndexedDB | Anything you save | Until removed | Your code |
| Service worker | Pages, files, API responses | Until updated | A PWA plugin |

The **HTTP cache** needs no Vue code: built files have hashes in their names, so the host can cache them for a year, while `index.html` must not be cached long. See [Build & Deploy](/notes/vue/build-and-deploy#set-caching-headers).

### How stale is OK?

| Data | How stale is OK? | Approach |
|---|---|---|
| JS, CSS, images with a hash in the name | For ever (the name changes) | HTTP cache, 1 year, `immutable` |
| A list of countries or tags | Hours | In-memory cache, long expiry |
| A list of rooms | A minute or so | In-memory cache or TanStack Query, short expiry |
| Bookings, account balance | Not at all | Always fetch (or update the cache yourself after each change) |

## Quick recap

- An in-memory cache: store the promise, key by everything that matters, drop failures, expire entries.
- Stale-while-revalidate: show the cached copy, then refresh in the background.
- TanStack Query does caching, sharing, `staleTime`/`gcTime` and `invalidateQueries` for you.
- Invalidate after changes, and clear every cache on sign-out.
- `<KeepAlive>` keeps component state (`onActivated` to refresh); `localStorage`/IndexedDB keep data between visits (with a version and an age).
- Lazy-load routes and heavy components; paginate or virtualise long lists; `shallowRef`, `markRaw`, `v-memo`, `v-once`.
- Measure with DevTools, Lighthouse and a bundle visualiser before optimising.
