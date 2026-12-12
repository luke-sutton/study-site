# Pinia

> **Remember:** Pinia is Vue's official **store** library for state shared across many components, such as the logged-in user or a basket. A store has **state**, **getters** (computed) and **actions** (functions). Keep state local to a component unless several unrelated components need it.

## Defining and using a store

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

## When to use a store

| State used by… | Put it in |
|---|---|
| One component | A `ref` in that component |
| A parent and its children | Props and emits |
| A deep subtree | `provide`/`inject` |
| Many unrelated components, or must survive route changes | A Pinia store |

## Quick recap

- `defineStore` with state, getters and actions (setup syntax: refs, computeds, functions).
- `storeToRefs` when destructuring state; actions can be destructured directly.
- Use stores for genuinely shared state, not everything.
