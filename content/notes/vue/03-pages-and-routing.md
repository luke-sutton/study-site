# Pages & Routing

> **Remember:** A page is a component in `src/views/` plus a **route** in `src/router/index.ts` that maps a URL to it. `<RouterView />` shows the current page, `<RouterLink>` links to one, `useRoute()` reads the URL (`params`, `query`) and `useRouter()` navigates from code. Guards in `router.beforeEach` decide whether a page may open.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Add routing to a project | `npm install vue-router`, create `src/router/index.ts`, `app.use(router)`, put `<RouterView />` in `App.vue` |
| Add a page | `src/views/RoomsView.vue` + `{ path: '/rooms', name: 'rooms', component: () => import('@/views/RoomsView.vue') }` |
| Link to a page | `<RouterLink :to="{ name: 'rooms' }">Rooms</RouterLink>` |
| Go to a page from code | `useRouter().push({ name: 'room', params: { id } })` |
| Put an id in the URL | `path: '/rooms/:id'`, then `useRoute().params.id` (a string) |
| Read `?search=…` | `useRoute().query.search` |
| Reload data when only the id changes | `watch(() => route.params.id, load, { immediate: true })` |
| Show a 404 page | Last route: `{ path: '/:pathMatch(.*)*', component: NotFoundView }` |
| Redirect an old URL | `{ path: '/old', redirect: '/new' }` |
| Only let signed-in users in | `meta: { requiresAuth: true }` + a `router.beforeEach` guard |
| Warn about unsaved changes | `onBeforeRouteLeave(() => confirm('Leave without saving?'))` |
| Set the browser tab title | `meta: { title: 'Rooms' }` + `router.afterEach` |
| Start each page at the top | `scrollBehavior` in `createRouter` |

## Add routing to a project

If you ticked **Router** in `npm create vue@latest`, this is done already. Otherwise:

```bash
npm install vue-router
```

```ts
// src/router/index.ts
import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomeView },
  ],
})

export default router
```

```ts
// src/main.ts
import { createApp } from 'vue'
import App from './App.vue'
import router from './router'

createApp(App).use(router).mount('#app')
```

```vue
<!-- src/App.vue -->
<template>
  <nav>
    <RouterLink to="/">Home</RouterLink>
  </nav>
  <RouterView />   <!-- the current page appears here -->
</template>
```

`RouterLink` and `RouterView` are registered globally by `app.use(router)`, so you don't need to import them.

## Add a new page

A **page** (also called a **view**) is an ordinary component that a route points at. Create the component, then add a route for it.

```vue
<!-- src/views/RoomsView.vue -->
<script setup lang="ts">
const rooms = [
  { id: 1, name: 'Oak Room' },
  { id: 2, name: 'Pine Room' },
]
</script>

<template>
  <h1>Meeting rooms</h1>
  <ul>
    <li v-for="room in rooms" :key="room.id">{{ room.name }}</li>
  </ul>
</template>
```

```ts
// src/router/index.ts — add to routes
{
  path: '/rooms',
  name: 'rooms',
  component: () => import('@/views/RoomsView.vue'),   // lazy-loaded
},
```

`() => import(…)` makes the page **lazy-loaded**: its code is split into its own file and only downloaded when someone visits it. Import the home page normally (it's needed straight away) and lazy-load the rest.

> **Tip:** Name pages `…View.vue` and keep them in `src/views/`, so it's clear which components are routes. Give every route a `name`.

## Link to a page

Links between pages of your app use **`<RouterLink>`**, which changes the page without reloading the browser:

```vue
<RouterLink to="/rooms">All rooms</RouterLink>
<RouterLink :to="{ name: 'rooms' }">All rooms</RouterLink>
<RouterLink :to="{ name: 'room', params: { id: 3 } }">Oak Room</RouterLink>
<RouterLink :to="{ name: 'rooms', query: { search: 'oak' } }">Search for oak</RouterLink>
```

Linking by **name** is safer than typing the path: if `/rooms` becomes `/meeting-rooms`, only the route changes.

> **Gotcha:** A plain `<a href="/rooms">` reloads the whole app and loses its state. Use `<a>` only for links to other sites.

The link to the current page gets the CSS classes `router-link-exact-active` (its route is the current one) and `router-link-active` (its route is the current one or a parent of it), so you can style the current menu item. See [Layouts](/notes/vue/layouts#highlight-the-current-page-in-the-menu).

## Go to another page from code

To change page after something happens, such as after saving a form, use **`useRouter()`**:

```vue
<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()

async function save() {
  // …save the booking
  await router.push({ name: 'rooms' })
}
</script>
```

| Call | Does |
|---|---|
| `router.push(to)` | Go to a page and add it to the history (Back returns here) |
| `router.replace(to)` | Go to a page **without** adding a history entry (good after sign-in) |
| `router.back()` | Same as the browser's Back button |

`to` takes the same forms as `RouterLink`: a path string or `{ name, params, query }`.

## Add a page with an id in the URL

A **route parameter** is a part of the path that starts with `:`. It matches any value, which you read with **`useRoute()`**:

```ts
// src/router/index.ts
{
  path: '/rooms/:id',
  name: 'room',
  component: () => import('@/views/RoomView.vue'),
},
```

```vue
<!-- src/views/RoomView.vue -->
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const roomId = computed(() => Number(route.params.id))   // /rooms/3 → 3
</script>

<template>
  <h1>Room {{ roomId }}</h1>
</template>
```

> **Gotcha:** URL values are always **strings**: `/rooms/3` gives `'3'`, so convert it with `Number()`.

### Receive the parameter as a prop

Add `props: true` to the route and the parameter arrives as a **prop** instead. The component no longer depends on the router, which makes it easier to reuse and test:

```ts
{ path: '/rooms/:id', name: 'room', component: RoomView, props: true }
```

```vue
<script setup lang="ts">
const props = defineProps<{ id: string }>()   // still a string
</script>
```

## Read the query string

The part after `?` is in **`route.query`**. Use it for things such as search terms, filters and page numbers, so the URL can be bookmarked and shared:

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

// /rooms?search=oak&page=2
const search = computed(() => String(route.query.search ?? ''))
const page = computed(() => Number(route.query.page ?? 1))

function setSearch(value: string) {
  router.replace({ query: { ...route.query, search: value, page: 1 } })
}
</script>
```

## Reload data when only the URL parameter changes

Going from `/rooms/3` to `/rooms/4` **reuses** the same component instead of building a new one, so code that ran once in `<script setup>` doesn't run again. Watch the parameter instead:

```vue
<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const room = ref<{ id: number; name: string } | null>(null)

async function load(id: string) {
  const res = await fetch(`/api/rooms/${id}`)
  room.value = await res.json()
}

watch(() => route.params.id as string, load, { immediate: true })   // runs now and on every change
</script>
```

`immediate: true` makes it run straight away for the first id, so you don't need a separate call.

## Add a "page not found" page

A route with the path `/:pathMatch(.*)*` matches **any** URL. Put it **last**, so it's only used when nothing else matches:

```ts
routes: [
  // …all your other routes
  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('@/views/NotFoundView.vue') },
],
```

For an id that doesn't exist (`/rooms/999`), the route matches, so show a "Room not found" message from the page itself when the API returns 404.

## Redirect an old URL

```ts
{ path: '/meeting-rooms', redirect: '/rooms' },
{ path: '/meeting-rooms/:id', redirect: (to) => ({ name: 'room', params: { id: to.params.id } }) },
```

## Only let signed-in users see a page

**Navigation guards** run before each page change and can cancel it or send the user somewhere else. Mark the routes that need a signed-in user with `meta`, then check it in `router.beforeEach`:

```ts
// src/router/index.ts
import { useAuthStore } from '@/stores/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/sign-in', name: 'sign-in', component: () => import('@/views/SignInView.vue') },
    {
      path: '/my-bookings',
      name: 'my-bookings',
      component: () => import('@/views/MyBookingsView.vue'),
      meta: { requiresAuth: true },
    },
  ],
})

router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isSignedIn) {
    return { name: 'sign-in', query: { redirect: to.fullPath } }   // go here instead
  }
  // returning nothing lets the navigation continue
})

export default router
```

| A guard returns… | Result |
|---|---|
| Nothing (`undefined`) or `true` | Carry on to the page |
| `false` | Cancel: stay on the current page |
| A route (`{ name: 'sign-in' }`) | Go there instead |

Guards can also be added to one route (`beforeEnter: (to) => …`) or inside a component (`onBeforeRouteLeave`, `onBeforeRouteUpdate`).

> **Warning:** A guard only stops people **seeing** the page. Anyone can still call your API directly, so the API must check permissions itself. [Sign-in & Security](/notes/vue/sign-in-and-security) covers the whole sign-in flow.

To get type-checking on `meta`, declare its fields once:

```ts
// src/router/meta.d.ts
import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    requiresAuth?: boolean
    title?: string
  }
}
```

## Warn before leaving a page with unsaved changes

**`onBeforeRouteLeave`** runs when the user tries to leave the current page through the router. Return `false` to stay:

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'

const hasChanges = ref(false)

onBeforeRouteLeave(() => {
  if (hasChanges.value && !confirm('You have unsaved changes. Leave anyway?')) return false
})
</script>
```

This doesn't catch closing the tab or typing a new address. For that, also listen for the browser's `beforeunload` event.

## Set the browser tab title for each page

```ts
// src/router/index.ts
{ path: '/rooms', name: 'rooms', component: RoomsView, meta: { title: 'Meeting rooms' } },

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} | RoomBook` : 'RoomBook'
})
```

`afterEach` runs once the page has changed, so it's the place for things that shouldn't block navigation: titles, analytics page views, closing a mobile menu.

## Start each new page at the top

By default the scroll position stays where it was. **`scrollBehavior`** fixes that:

```ts
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition                // Back/Forward: where you were
    if (to.hash) return { el: to.hash, behavior: 'smooth' } // /rooms#facilities
    return { top: 0 }                                      // otherwise, the top
  },
})
```

## How it works

A Vue app is a **single-page application** (SPA): the browser loads `index.html` once, and the router swaps components as the URL changes. It uses the browser's History API, so the address bar, Back button and bookmarks all work, but no new HTML page is requested.

### History modes

| Mode | URLs look like | Needs server setup? |
|---|---|---|
| `createWebHistory()` | `/rooms/5` | **Yes**: the server must send `index.html` for every path, or refreshing `/rooms/5` gives a 404 |
| `createWebHashHistory()` | `/#/rooms/5` | No (everything after `#` stays in the browser), but the URLs are uglier and worse for SEO |
| `createMemoryHistory()` | No URL changes | For tests and server-side rendering |

Use `createWebHistory` and set up the fallback on your host: [Build & Deploy](/notes/vue/build-and-deploy#make-page-refreshes-work-on-the-host).

### `useRoute` and `useRouter`

| | `useRoute()` | `useRouter()` |
|---|---|---|
| Gives you | The **current location** | The **router** itself |
| Use it to | Read `params`, `query`, `hash`, `meta`, `fullPath`, `name` | `push`, `replace`, `back`, add guards |
| Reactive? | Yes: it updates when the URL changes | Not needed |

Both must be called at the top of `<script setup>`, not inside a function that runs later.

### Nested routes

A route can have `children`, which appear in a `<RouterView />` inside the parent's component. That's how layouts and sections with their own sub-menu are built: see [Layouts](/notes/vue/layouts).

### The order guards run in

`beforeEach` (global) → `beforeEnter` (the route) → `onBeforeRouteUpdate` / `onBeforeRouteLeave` (components) → the page changes → `afterEach`. Any guard can be `async`, and the navigation waits for it.

## Quick recap

- A page = a component in `views/` + a route; lazy-load it with `() => import(…)`.
- `<RouterView />` shows the page; `<RouterLink :to="{ name }">` links (never a plain `<a>` inside the app).
- `useRoute()` reads `params` and `query` (always strings); `useRouter()` does `push`, `replace`, `back`.
- Changing only a parameter reuses the component: `watch` the parameter with `immediate: true`.
- The catch-all `/:pathMatch(.*)*` route goes last for 404s; `redirect` for old URLs.
- `meta` + `router.beforeEach` for sign-in checks (the API must check too); `onBeforeRouteLeave` for unsaved changes.
- `createWebHistory` needs the host to fall back to `index.html`.
