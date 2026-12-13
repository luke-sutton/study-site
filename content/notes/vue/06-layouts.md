# Layouts

> **Remember:** A **layout** is the frame around your pages: header, menu, footer. Put the frame in `App.vue` around `<RouterView />` when every page shares it. When some pages need a different frame, make layout components in `src/layouts/`, each with its own `<RouterView />`, and give them **child routes**. Global CSS goes in `main.css`; component CSS stays `scoped`.

## Cheat sheet

| I want to… | Do this |
|---|---|
| The same header and footer on every page | Put them in `App.vue` around `<RouterView />` |
| Highlight the current menu item | Style `.router-link-active` (or `.router-link-exact-active`) |
| A different layout for some pages | A layout component with `<RouterView />`, used as a parent route with `children` |
| A section with its own sub-menu | Nested routes: `/account` → `AccountLayout`, children `profile`, `bookings` |
| A page with no layout (sign-in) | A top-level route outside the layout route |
| Pick the layout per route | `meta: { layout: 'admin' }` + `<component :is>` in `App.vue` |
| Show a loading bar between pages | A ref set in `beforeEach` and cleared in `afterEach` |
| Add global CSS | `src/assets/main.css`, imported once in `main.ts` |
| Style a child component from its parent | `:deep(.child-class)` inside `<style scoped>` |

## Put the same header and footer on every page

`App.vue` is the root component, so whatever surrounds `<RouterView />` appears on every page:

```vue
<!-- src/App.vue -->
<script setup lang="ts">
import AppHeader from '@/components/AppHeader.vue'
import AppFooter from '@/components/AppFooter.vue'
</script>

<template>
  <AppHeader />
  <main class="container">
    <RouterView />
  </main>
  <AppFooter />
</template>
```

```vue
<!-- src/components/AppHeader.vue -->
<template>
  <header class="site-header">
    <RouterLink to="/" class="logo">RoomBook</RouterLink>
    <nav>
      <RouterLink :to="{ name: 'rooms' }">Rooms</RouterLink>
      <RouterLink :to="{ name: 'my-bookings' }">My bookings</RouterLink>
    </nav>
  </header>
</template>
```

This is all many apps need.

## Highlight the current page in the menu

Vue Router adds classes to every `<RouterLink>` that matches the current URL:

| Class | Added when |
|---|---|
| `router-link-active` | The link's route is the current route **or a parent of it** in nested routes (an `/account` link while on the `/account/profile` child) |
| `router-link-exact-active` | The link's route is **exactly** the current route |

```css
/* src/components/AppHeader.vue <style scoped> */
nav a.router-link-active {
  font-weight: bold;
  border-bottom: 2px solid currentColor;
}
```

> **Gotcha:** "Parent" means a parent **route** with `children`, not a URL that starts the same way. If `/rooms` and `/rooms/:id` are separate top-level routes, the Rooms link isn't active on `/rooms/3`. Nest them, or check `route.path.startsWith('/rooms')` yourself.

`RouterLink` also sets `aria-current="page"` on the exact match, which screen readers announce.

## Use a different layout for some pages

When the admin area needs a sidebar and the sign-in page needs no menu at all, give each **layout** its own component with a `<RouterView />`, and make the pages its **child routes**:

```vue
<!-- src/layouts/DefaultLayout.vue -->
<script setup lang="ts">
import AppHeader from '@/components/AppHeader.vue'
import AppFooter from '@/components/AppFooter.vue'
</script>

<template>
  <AppHeader />
  <main class="container"><RouterView /></main>
  <AppFooter />
</template>
```

```vue
<!-- src/layouts/AdminLayout.vue -->
<template>
  <div class="admin">
    <aside>
      <RouterLink :to="{ name: 'admin-rooms' }">Rooms</RouterLink>
      <RouterLink :to="{ name: 'admin-users' }">Users</RouterLink>
    </aside>
    <main><RouterView /></main>
  </div>
</template>
```

```ts
// src/router/index.ts
import DefaultLayout from '@/layouts/DefaultLayout.vue'

const routes = [
  {
    path: '/',
    component: DefaultLayout,
    children: [
      { path: '', name: 'home', component: () => import('@/views/HomeView.vue') },
      { path: 'rooms', name: 'rooms', component: () => import('@/views/RoomsView.vue') },
    ],
  },
  {
    path: '/admin',
    component: () => import('@/layouts/AdminLayout.vue'),
    meta: { requiresAuth: true },              // children inherit this check
    children: [
      { path: 'rooms', name: 'admin-rooms', component: () => import('@/views/admin/RoomsAdminView.vue') },
      { path: 'users', name: 'admin-users', component: () => import('@/views/admin/UsersAdminView.vue') },
    ],
  },
  // No layout: a top-level route of its own
  { path: '/sign-in', name: 'sign-in', component: () => import('@/views/SignInView.vue') },
]
```

`App.vue` then holds only `<RouterView />`. The layout stays on screen while you move between its children; only the inner `<RouterView />` changes.

> **Gotcha:** Child paths **without** a leading `/` are added to the parent's path: `'rooms'` under `/admin` is `/admin/rooms`. A child path starting with `/` ignores the parent's path.

`to.meta` includes the `meta` of every parent route, so `meta: { requiresAuth: true }` on `/admin` protects all its children with the guard from [Pages & Routing](/notes/vue/pages-and-routing#only-let-signed-in-users-see-a-page).

## Add a section with its own sub-menu

The same idea works for a smaller part of a page. An account area with tabs is a layout nested **inside** the main one:

```ts
{
  path: '/',
  component: DefaultLayout,
  children: [
    {
      path: 'account',
      component: () => import('@/layouts/AccountLayout.vue'),   // tabs + <RouterView />
      children: [
        { path: '', redirect: { name: 'account-profile' } },     // /account → first tab
        { path: 'profile', name: 'account-profile', component: () => import('@/views/account/ProfileView.vue') },
        { path: 'bookings', name: 'account-bookings', component: () => import('@/views/account/BookingsView.vue') },
      ],
    },
  ],
},
```

Each level of nesting has its own `<RouterView />`: `App.vue` → `DefaultLayout` → `AccountLayout` → the tab.

## Choose the layout from the route

An alternative to layout routes is to name the layout in `meta` and let `App.vue` pick it. Routes stay flat, which some teams find easier to read:

```ts
// src/router/index.ts
{ path: '/rooms', name: 'rooms', component: RoomsView },                         // default layout
{ path: '/sign-in', name: 'sign-in', component: SignInView, meta: { layout: 'blank' } },
```

```vue
<!-- src/App.vue -->
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import DefaultLayout from '@/layouts/DefaultLayout.vue'
import BlankLayout from '@/layouts/BlankLayout.vue'

const route = useRoute()
const layouts = { default: DefaultLayout, blank: BlankLayout }
const layout = computed(() => layouts[(route.meta.layout as keyof typeof layouts) ?? 'default'])
</script>

<template>
  <component :is="layout">
    <RouterView />
  </component>
</template>
```

Here each layout uses a `<slot />` where the page goes, instead of its own `<RouterView />`.

## Show a loading bar between pages

Lazy-loaded pages take a moment to download. Show that something is happening:

```ts
// src/composables/usePageLoading.ts
import { ref } from 'vue'
import router from '@/router'

const loading = ref(false)   // module level: one value shared by the app

router.beforeEach(() => { loading.value = true })
router.afterEach(() => { loading.value = false })
router.onError(() => { loading.value = false })

export function usePageLoading() {
  return loading
}
```

```vue
<!-- In a layout -->
<script setup lang="ts">
import { usePageLoading } from '@/composables/usePageLoading'
const loading = usePageLoading()
</script>

<template>
  <div v-if="loading" class="loading-bar" role="progressbar" aria-label="Loading page"></div>
</template>
```

## Add global styles

Styles for the whole site (fonts, colours, resets, utility classes) go in one CSS file imported in `main.ts`. The template already does this:

```ts
// src/main.ts
import './assets/main.css'
```

```css
/* src/assets/main.css */
:root {
  --colour-brand: #2563eb;
  --space: 1rem;
}
body {
  font-family: system-ui, sans-serif;
  margin: 0;
}
```

Use **CSS custom properties** (`var(--colour-brand)`) for colours and spacing, so components' scoped styles can share them and a dark theme can change them in one place.

## Style a child component from its parent

`<style scoped>` only reaches the component's **own** elements, plus the outer element of each child. To style something inside a child, use **`:deep()`**:

```vue
<style scoped>
.room-list :deep(.room-card h2) {
  font-size: 1rem;
}
</style>
```

Prefer giving the child a prop (`size="sm"`) when you own it; `:deep` is for third-party components you can't change.

## How it works

### How nested router views work

```text
URL /admin/users

App.vue            <RouterView />  →  AdminLayout     (matches /admin)
AdminLayout.vue    <RouterView />  →  UsersAdminView  (matches users)
```

Each `<RouterView />` shows the route matched at **its** depth. A route with `children` is a frame; its children fill the frame's `<RouterView />`. Moving between children re-renders only the inner part, so the layout keeps its state (an open sidebar, a scroll position).

### How `scoped` works

Vue adds a unique attribute such as `data-v-7ba5bd90` to every element in the component and rewrites its CSS selectors to match (`.title[data-v-7ba5bd90]`). That's why scoped styles can't leak out, why they can't reach into children (whose elements don't have the attribute), and why `:deep()` works: it moves the attribute to the part of the selector before it.

| Style kind | Where | Reaches |
|---|---|---|
| Global | `src/assets/main.css`, or `<style>` without `scoped` | The whole page |
| Scoped | `<style scoped>` | This component's elements (and children's outer elements) |
| CSS modules | `<style module>` → `:class="$style.title"` | This component, through generated class names |

## Quick recap

- One shared frame: put header, menu and footer around `<RouterView />` in `App.vue`.
- `router-link-active` / `router-link-exact-active` style the current menu item.
- Different frames: layout components in `src/layouts/` with their own `<RouterView />`, used as parent routes with `children`; pages with no layout are top-level routes.
- Child paths without `/` add to the parent's path; `meta` on a parent applies to its children.
- Or name the layout in `meta` and pick it with `<component :is>` in `App.vue`.
- Global CSS in `main.css` (imported in `main.ts`) with custom properties; `scoped` for components; `:deep()` to reach into children.
