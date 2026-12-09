# Vue Router, Pinia & Tooling

> **Remember:** **Vue Router** maps URLs to components. **Pinia** is the official store for state shared across many components.

## Vue Router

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

### History modes

| Mode | URL | Server config needed? |
|---|---|---|
| `createWebHistory` | `/users/5` | Yes — fallback all paths to `index.html` |
| `createWebHashHistory` | `/#/users/5` | No |
| `createMemoryHistory` | none | For SSR/tests |

### Navigation guards

```ts
router.beforeEach((to) => {
  if (to.meta.requiresAuth && !auth.isLoggedIn) return { path: '/login', query: { redirect: to.fullPath } }
})
```

Also per-route `beforeEnter` and in-component `onBeforeRouteLeave` (e.g. "unsaved changes?").

## Pinia

```ts
// stores/cart.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useCartStore = defineStore('cart', () => {
  const items = ref<{ id: number; price: number }[]>([])         // state
  const total = computed(() => items.value.reduce((s, i) => s + i.price, 0))  // getter
  function add(item: { id: number; price: number }) { items.value.push(item) } // action
  return { items, total, add }
})
```

```ts
const cart = useCartStore()
cart.add({ id: 1, price: 10 })
cart.total

import { storeToRefs } from 'pinia'
const { items, total } = storeToRefs(cart)   // destructure without losing reactivity
```

| Pinia concept | Like… |
|---|---|
| state | `ref` / data |
| getters | `computed` |
| actions | methods (can be async) |

Pinia replaced **Vuex**: no mutations, simpler API, full TypeScript support, devtools integration.

> **Tip:** Not everything belongs in a store. Keep state local unless several unrelated components need it.

## Options API vs Composition API

```ts
// Options API
export default {
  data() { return { count: 0 } },
  computed: { double() { return this.count * 2 } },
  methods: { inc() { this.count++ } },
  mounted() { console.log('ready') },
}
```

| | Options API | Composition API |
|---|---|---|
| Organised by | Option type (data, methods…) | Logical concern |
| Reuse | Mixins | Composables |
| TypeScript | OK | Excellent |
| `this` | Yes | No |

Both are supported in Vue 3. `<script setup>` is the recommended Composition API syntax.

## Tooling

- **Vite** — dev server and build tool (very fast HMR).
- **create-vue** — `npm create vue@latest` scaffolds a project.
- **Vue DevTools** — inspect components, state, Pinia and routes.
- **vue-tsc** — type-check `.vue` files.
- **Vitest** + **Vue Test Utils** — unit/component testing.
- **Nuxt** — full-stack framework on top of Vue (SSR, file-based routing).

## Performance tips

- Lazy-load routes with `() => import(...)`.
- `v-once` for static content; `v-memo` for expensive lists.
- `shallowRef` for large objects you replace wholesale.
- Use `computed` over methods in templates.
- Virtualise very long lists.

## Quick recap

- Router: routes array, `<RouterView>`, `<RouterLink>`, `useRoute` (read) vs `useRouter` (navigate), guards.
- Pinia: `defineStore` with state/getters/actions; `storeToRefs` to destructure.
- Composition API + `<script setup>` is the modern default.
