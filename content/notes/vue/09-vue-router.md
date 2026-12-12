# Vue Router

> **Remember:** Vue Router maps **URLs to components**, so a single-page app can have real pages, links and a working back button. Define routes, show the current one with `<RouterView>`, link with `<RouterLink>`, read parameters with `useRoute()` and navigate with `useRouter()`.

## Setting up routes

```ts
// router.ts
import { createRouter, createWebHistory } from 'vue-router'

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: () => import('./views/Home.vue') },  // lazy-loaded
    { path: '/users/:id', name: 'user', component: UserView, props: true },
    {
      path: '/admin',
      component: AdminLayout,
      meta: { requiresAuth: true },
      children: [{ path: 'settings', component: Settings }],    // nested route
    },
    { path: '/:pathMatch(.*)*', component: NotFound },          // catch-all 404
  ],
})
```

```vue
<RouterLink :to="{ name: 'user', params: { id: 5 } }">Profile</RouterLink>
<RouterView />   <!-- where the matched component renders -->
```

In a component:

```ts
import { useRoute, useRouter } from 'vue-router'
const route = useRoute()     // current location: route.params.id, route.query.q
const router = useRouter()   // navigation: router.push('/'), router.back()
```

## History modes

| Mode | URL | Server config needed? |
|---|---|---|
| `createWebHistory` | `/users/5` | Yes — fallback all paths to `index.html` |
| `createWebHashHistory` | `/#/users/5` | No |
| `createMemoryHistory` | none | For SSR/tests |

## Navigation guards

```ts
router.beforeEach((to) => {
  if (to.meta.requiresAuth && !auth.isLoggedIn) return { path: '/login', query: { redirect: to.fullPath } }
})
```

Also per-route `beforeEnter` and in-component `onBeforeRouteLeave` (e.g. "unsaved changes?").

## Quick recap

- Routes map paths to components; `<RouterView>` renders the match; `<RouterLink>` links.
- `useRoute()` reads params and query; `useRouter().push()` navigates.
- Lazy-load route components with `() => import(...)`.
- HTML5 history mode needs a server fallback to `index.html`.
- Navigation guards (`beforeEach`) for login checks.
