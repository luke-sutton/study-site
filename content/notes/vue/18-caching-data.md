# Caching Data

> **Remember:** Caching in the browser means **not asking the server again** for data you already have. Use **HTTP caching** for files, a small **in-memory cache** (or **TanStack Query**) for API data, and `localStorage` only for data that's safe to keep. Every cache needs an **expiry**, must be **cleared after changes** (invalidation), and must be **wiped on logout**.

## Why cache in the front end?

Without caching, every visit to the Products page fetches the product list again, even if the user was there ten seconds ago. Caching makes the app feel **instant**, uses less mobile data, and takes load off the API.

The catch is the same as on the server (see [Caching](/notes/dotnet-api/caching) in .NET): a cached copy can be **out of date**. Decide how stale each kind of data is allowed to be.

| Data | How stale is OK? | Approach |
|---|---|---|
| JS, CSS, images with a hash in the name | For ever (the name changes) | HTTP cache, 1 year, `immutable` |
| Country list, categories | Hours | In-memory cache, long expiry |
| Product list | A minute or so | In-memory cache or TanStack Query, short expiry |
| Basket, account balance | Not at all | Always fetch (or update the cache yourself after each change) |

## Layer 1: the browser's HTTP cache

The browser caches responses on its own when the server sends `Cache-Control` headers. You don't write any Vue code for this:

- **Built files** (`/assets/index-3f9a.js`): `Cache-Control: max-age=31536000, immutable`. A new build makes new file names, so users never get stale code.
- **`index.html`**: `Cache-Control: no-cache`, so users always get the latest release (see [Deployment & DevOps](/notes/vue/deployment-and-devops)).
- **API responses**: up to the API. Many APIs send `no-store` for personal data.

## Layer 2: an in-memory cache for API calls

A small module-level `Map` keeps results for as long as the tab is open:

```ts
// src/lib/cache.ts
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
// src/api/products.ts
export const getCategories = () =>
  cached('categories', 60 * 60_000, () => api<Category[]>('/api/categories'))   // 1 hour

export const getProducts = (page: number) =>
  cached(`products:page:${page}`, 60_000, () => api<Product[]>(`/api/products?page=${page}`))

export async function updateProduct(id: number, changes: Partial<Product>) {
  await api(`/api/products/${id}`, { method: 'PATCH', body: JSON.stringify(changes) })
  invalidate('products:')   // every cached product page is now out of date
}
```

Two details make this work well:

- It stores the **promise**, not the result. If three components ask for categories at the same moment, they share **one** request.
- A failed request is **removed**, so one network blip isn't remembered for an hour.

> **Gotcha:** Put everything that changes the result into the key: page, filters, sort order, language. `products` for page 1 and page 2 is a bug waiting to happen.

## Stale-while-revalidate

Users prefer seeing **something** straight away. **Stale-while-revalidate** means: show the cached copy immediately, fetch a fresh one in the background, then swap it in.

```ts
const lastKnown: { products?: Product[] } = {}   // module level: shared by every component

export function useProducts() {
  const products = ref<Product[]>(lastKnown.products ?? [])   // instant, possibly old
  const refreshing = ref(true)

  api<Product[]>('/api/products')
    .then((fresh) => {
      products.value = fresh
      lastKnown.products = fresh
    })
    .finally(() => (refreshing.value = false))

  return { products, refreshing }
}
```

## Layer 2, done for you: TanStack Query

**TanStack Query** (Vue Query) is a library that does all of the above: caching by key, sharing requests, stale-while-revalidate, retries, and refetching when the tab regains focus.

```ts
const { data: products, isPending } = useQuery({
  queryKey: ['products', { page }],      // the cache key
  queryFn: () => getProducts(page.value),
  staleTime: 60_000,                     // treat data as fresh for 1 minute
  gcTime: 5 * 60_000,                    // forget unused data after 5 minutes
})

const queryClient = useQueryClient()
const { mutate: save } = useMutation({
  mutationFn: updateProduct,
  onSuccess: () => queryClient.invalidateQueries({ queryKey: ['products'] }),
})
```

| Option | Meaning |
|---|---|
| `staleTime` | How long data counts as fresh; no refetch during this time (default `0`) |
| `gcTime` | How long **unused** data stays in memory before it's removed (default 5 minutes) |
| `invalidateQueries` | Mark matching data as stale and refetch anything on screen |

> **Tip:** Use **Pinia** for state that belongs to the app (the open sidebar, a draft form) and a query library for **server data**. Copying API data into Pinia by hand means you also have to write the caching and invalidation yourself.

## Keeping components alive

`<KeepAlive>` caches **component instances**, so switching between tabs keeps their state (scroll position, form input, loaded data) instead of building them again:

```vue
<RouterView v-slot="{ Component }">
  <KeepAlive :include="['ProductList']" :max="5">
    <component :is="Component" />
  </KeepAlive>
</RouterView>
```

Use `onActivated` to refresh data when a kept-alive component is shown again.

## Layer 3: `localStorage` and IndexedDB

Memory is cleared when the tab closes. To keep data **between visits**, save it to `localStorage` (small, simple, strings only) or **IndexedDB** (larger, structured, async).

```ts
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

Saving a **version** and a **timestamp** stops a new release from reading old, differently shaped data, and stops week-old data being shown as current. `JSON.stringify` has its own gotchas with dates and `Map`s; see [Serialisation & Deserialisation](/notes/vue/serialisation-and-deserialisation).

> **Warning:** `localStorage` can be read by **any script on your page**, including one injected by an XSS attack. Never store tokens or sensitive personal data there (see [Security & Authentication](/notes/vue/security-and-authentication)).

**Service workers** can cache whole pages and API responses for **offline** use (a Progressive Web App). Libraries such as Workbox (`vite-plugin-pwa`) generate one for you.

## Clear caches on logout

If Ann logs out and Ben logs in on the same computer, Ben must not see Ann's orders from the cache.

```ts
async function logout() {
  await api('/api/auth/logout', { method: 'POST' })
  clearCache()                  // our in-memory cache
  queryClient.clear()           // TanStack Query
  localStorage.removeItem('recently-viewed')
  router.push('/login')
}
```

## Quick recap

- HTTP caching handles built files: long cache for hashed assets, `no-cache` for `index.html`.
- An in-memory cache (store the promise, key by everything that matters, drop failures) avoids repeat API calls.
- Stale-while-revalidate: show the cached copy, then refresh in the background.
- TanStack Query does caching, sharing, `staleTime`/`gcTime` and `invalidateQueries` for you.
- `<KeepAlive>` keeps component state; `localStorage`/IndexedDB keep data between visits (with a version and an age).
- Invalidate after changes, and clear every cache on logout.
