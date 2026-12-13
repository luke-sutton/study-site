# Pinia Stores

> **Remember:** A **store** holds data that many pages need, such as the signed-in user or a basket. Make one per subject in `src/stores/`, with `defineStore('name', () => { … return { … } })`. Inside it, `ref` = state, `computed` = getters and functions = actions. In a component, call `useXStore()`, and use `storeToRefs` if you destructure.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Add Pinia to a project | `npm install pinia`, then `app.use(createPinia())` in `main.ts` |
| Make a store | `src/stores/basket.ts` → `export const useBasketStore = defineStore('basket', () => {…})` |
| Use it in a component | `const basket = useBasketStore()` → `basket.items`, `basket.add(…)` |
| Destructure it | `const { items, total } = storeToRefs(basket)`; actions: `const { add } = basket` |
| Add a worked-out value | `const total = computed(() => …)` inside the store |
| Load data from an API | An `async function load()` in the store with `loading` / `error` refs |
| Use another store | Call `useUserStore()` inside the getter or action that needs it |
| Clear it | Write your own `$reset()` (setup stores don't have one) |
| Keep it after a refresh | Read `localStorage` for the starting value, `watch` and save |
| Use it outside a component | Call `useXStore()` inside the function (guard, helper), not at the top of the file |
| Test it | `setActivePinia(createPinia())` in `beforeEach` |

## Add Pinia to a project

If you ticked **Pinia** when running `npm create vue@latest`, this is already done. You'll have `src/stores/counter.ts`, which you can delete. Otherwise:

```bash
npm install pinia
```

```ts
// src/main.ts
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'

const app = createApp(App)
app.use(createPinia())   // before the router, so route guards can use stores
app.use(router)
app.mount('#app')
```

> **Gotcha:** "getActivePinia() was called but there was no active Pinia" means a store was used before `app.use(createPinia())` ran. Usually that's a `useXStore()` call at the top level of a file instead of inside a function.

## Add a store

Make one file per subject in `src/stores/`. Name the function `use` + name + `Store`.

```ts
// src/stores/basket.ts
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export interface BasketItem {
  id: number
  name: string
  price: number
  quantity: number
}

export const useBasketStore = defineStore('basket', () => {
  // State: refs
  const items = ref<BasketItem[]>([])

  // Getters: computeds
  const count = computed(() => items.value.reduce((sum, i) => sum + i.quantity, 0))
  const total = computed(() => items.value.reduce((sum, i) => sum + i.price * i.quantity, 0))

  // Actions: functions
  function add(product: { id: number; name: string; price: number }) {
    const existing = items.value.find(i => i.id === product.id)
    if (existing) existing.quantity++
    else items.value.push({ ...product, quantity: 1 })
  }

  function remove(id: number) {
    items.value = items.value.filter(i => i.id !== id)
  }

  return { items, count, total, add, remove }   // only what's returned is in the store
})
```

> **Gotcha:** Anything you forget to `return` isn't part of the store. It won't show in devtools and other code can't reach it.

## Use a store in a component

```vue
<!-- src/components/BasketSummary.vue -->
<script setup lang="ts">
import { useBasketStore } from '@/stores/basket'

const basket = useBasketStore()
</script>

<template>
  <p v-if="basket.count === 0">Your basket is empty.</p>
  <ul v-else>
    <li v-for="item in basket.items" :key="item.id">
      {{ item.name }} × {{ item.quantity }}
      <button @click="basket.remove(item.id)">Remove</button>
    </li>
  </ul>
  <p>Total: £{{ basket.total.toFixed(2) }}</p>
</template>
```

Every component that calls `useBasketStore()` gets the **same** store, so adding an item on one page updates the header count on every other page.

## Pull values out of a store

Destructuring a store directly breaks reactivity: the values are copied once and never update. Use `storeToRefs` for state and getters. Actions are plain functions, so you can take them straight from the store.

```ts
import { storeToRefs } from 'pinia'
import { useBasketStore } from '@/stores/basket'

const basket = useBasketStore()
const { items, total } = storeToRefs(basket)   // stay reactive
const { add, remove } = basket                  // functions: fine as they are

// ❌ const { total } = basket  → total is frozen at its first value
```

> **Tip:** If you're not sure, don't destructure: `basket.total` in the template always works.

## Add a value worked out from state

Use a `computed` inside the store (a **getter**). It updates on its own and is cached until the state it reads changes.

```ts
const isEmpty = computed(() => items.value.length === 0)
const freeDelivery = computed(() => total.value >= 50)

return { items, isEmpty, freeDelivery /* … */ }
```

Don't store a value you can work out. A `total` ref that you remember to update in every action will drift out of step.

## Load data from an API into a store

Make the action `async` and keep `loading` and `error` next to the data, so every page can show a spinner or a message.

```ts
const loading = ref(false)
const error = ref<string | null>(null)

async function load() {
  loading.value = true
  error.value = null
  try {
    const res = await fetch('/api/basket')
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    items.value = await res.json()
  } catch {
    error.value = 'Could not load your basket.'
  } finally {
    loading.value = false
  }
}

return { items, loading, error, load /* … */ }
```

```vue
<script setup lang="ts">
import { onMounted } from 'vue'
import { useBasketStore } from '@/stores/basket'

const basket = useBasketStore()
onMounted(() => basket.load())
</script>

<template>
  <p v-if="basket.loading">Loading…</p>
  <p v-else-if="basket.error" class="error">{{ basket.error }}</p>
  <BasketSummary v-else />
</template>
```

> **Tip:** In a real app, put the `fetch` call in your API client (`src/api/basket.ts`) and have the action call that. Then the store only deals with state. See [Calling APIs](/notes/vue/calling-apis#put-all-api-calls-in-one-place).

## Use one store inside another

Call the other store's `useXStore()` **inside** the getter or action that needs it.

```ts
// src/stores/basket.ts
import { useUserStore } from './user'

const canCheckOut = computed(() => useUserStore().isSignedIn && count.value > 0)
```

> **Gotcha:** Two stores that read each other at the top of their setup functions will loop forever. Read the other store inside a `computed` or function and it works.

## Clear a store

Options-style stores have a built-in `$reset()`, but setup stores (the style used here) don't. Write your own and call it on sign-out.

```ts
function $reset() {
  items.value = []
  loading.value = false
  error.value = null
}

return { /* … */ $reset }
```

```ts
// src/stores/user.ts — in signOut()
useBasketStore().$reset()
```

## Keep store data after a page refresh

Store state lives in memory, so a refresh empties it. To keep it, read `localStorage` for the starting value and save whenever it changes:

```ts
import { ref, watch } from 'vue'

const STORAGE_KEY = 'basket'

const saved = localStorage.getItem(STORAGE_KEY)
const items = ref<BasketItem[]>(saved ? JSON.parse(saved) : [])

watch(items, value => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
}, { deep: true })   // deep: also save when an item's quantity changes
```

> **Warning:** Don't keep tokens or personal data in `localStorage`, because any script on the page can read it. See [Sign-in & Security](/notes/vue/sign-in-and-security).

## Use a store outside a component

Router guards, API helpers and other plain `.ts` files can use stores too. Call `useXStore()` **inside** the function, so it runs after Pinia is installed.

```ts
// src/router/index.ts
import { useUserStore } from '@/stores/user'

router.beforeEach(to => {
  const user = useUserStore()   // ✅ inside the guard
  if (to.meta.requiresAuth && !user.isSignedIn) {
    return { name: 'sign-in', query: { redirect: to.fullPath } }
  }
})

// ❌ const user = useUserStore() at the top of the file runs before app.use(createPinia())
```

## Test a store

Each test gets a fresh, empty Pinia, so tests can't affect each other:

```ts
// src/stores/basket.spec.ts
import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useBasketStore } from './basket'

describe('basket store', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('adds up quantity and total', () => {
    const basket = useBasketStore()
    basket.add({ id: 1, name: 'Pen', price: 2 })
    basket.add({ id: 1, name: 'Pen', price: 2 })
    basket.add({ id: 2, name: 'Pad', price: 5 })

    expect(basket.count).toBe(3)
    expect(basket.total).toBe(9)
  })
})
```

To test a **component** that uses a store, `@pinia/testing`'s `createTestingPinia` gives you stores whose actions are stubbed. See [Testing](/notes/vue/testing).

## See what's in a store

Install the **Vue DevTools** browser extension (or use the DevTools panel built into `npm run dev`). The **Pinia** tab lists every store with its state and getters. You can edit values live, and the timeline shows each action as it runs.

## How it works

| In a setup store | Is the same as | In an options store |
|---|---|---|
| `ref()` | state | `state: () => ({…})` |
| `computed()` | getter | `getters: {…}` |
| `function` | action (can be `async`) | `actions: {…}` |

- **One instance per app:** the first `useXStore()` call runs the setup function, and every later call gets the same object back.
- **The store is reactive:** `basket.total` is unwrapped (no `.value`), like `reactive()`. That's why destructuring it loses the connection.
- **Pinia replaced Vuex** as Vue's official store: no mutations, less boilerplate, full TypeScript support.

### When do you need a store?

| Data used by… | Put it in |
|---|---|
| One component | A `ref` in that component |
| A parent and its children | Props and emits |
| A deep tree of components | `provide` / `inject` |
| Many unrelated pages, or it must survive changing page | A Pinia store |

## Quick recap

- Install: `npm install pinia` and `app.use(createPinia())` before the router.
- One file per store in `src/stores/`: `defineStore('id', () => { refs, computeds, functions; return {…} })`.
- Use: `const s = useXStore()`, then `storeToRefs(s)` to destructure state and getters.
- API data: an async action with `loading` and `error` refs.
- Setup stores need their own `$reset()`. Persist with `localStorage` and a deep `watch`.
- Outside components, call `useXStore()` inside the function. Tests use `setActivePinia(createPinia())`.
