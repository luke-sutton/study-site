# Composables

> **Remember:** A **composable** is a `useSomething()` function in `src/composables/` that packages reusable logic built from refs, `computed`, watchers and lifecycle hooks, and returns what the component needs. Each call gets its **own** state unless the refs are created outside the function. Call composables at the top of `<script setup>`, never later in a callback.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Reuse logic in several components | `src/composables/useThing.ts` → `export function useThing() { …; return { … } }` |
| Use it | `const { x, y } = useMouse()` at the top of `<script setup>` |
| Accept a value that can change | Parameter type `MaybeRefOrGetter<T>`, read it with `toValue()` inside a `watch` / `watchEffect` |
| Clean up listeners and timers | `onUnmounted` inside the composable |
| Share one state between every caller | Create the refs **outside** the function (module level) |
| Save a value to `localStorage` automatically | A `useLocalStorage(key, initial)` composable (below) |
| Avoid writing common ones | **VueUse**: `useLocalStorage`, `useDebounceFn`, `useIntervalFn`, `useMediaQuery`… |
| Logic with no Vue in it | A plain function in `src/services/`, not a composable |

## Move logic out of a component

When two components need the same stateful logic, or one component's `<script setup>` gets long, move the logic into a **composable**: a function that sets up refs, watchers and hooks, and returns them.

```ts
// src/composables/useMouse.ts
import { onMounted, onUnmounted, ref } from 'vue'

export function useMouse() {
  const x = ref(0)
  const y = ref(0)

  function update(e: MouseEvent) {
    x.value = e.pageX
    y.value = e.pageY
  }

  onMounted(() => window.addEventListener('mousemove', update))
  onUnmounted(() => window.removeEventListener('mousemove', update))

  return { x, y }
}
```

```vue
<script setup lang="ts">
import { useMouse } from '@/composables/useMouse'

const { x, y } = useMouse()
</script>

<template>
  <p>Mouse at {{ x }}, {{ y }}</p>
</template>
```

Lifecycle hooks inside a composable attach to the component that called it, so the listener is removed when **that** component goes away.

> **Tip:** Return an object of **refs** (not a `reactive` object), so callers can destructure it and stay reactive.

## Save a value to `localStorage` automatically

A small, real composable: a ref that loads from `localStorage` and saves on every change.

```ts
// src/composables/useLocalStorage.ts
import { ref, watch } from 'vue'

export function useLocalStorage(key: string, initial: string) {
  const value = ref(localStorage.getItem(key) ?? initial)
  watch(value, (v) => localStorage.setItem(key, v))
  return value
}
```

```vue
<script setup lang="ts">
import { useLocalStorage } from '@/composables/useLocalStorage'

const search = useLocalStorage('room-search', '')
</script>

<template>
  <input v-model="search" placeholder="Search rooms" />
</template>
```

## Accept values that can change

A composable often needs an input, such as an id. If the caller passes a plain value, the composable can't see it change. Accept a **`MaybeRefOrGetter`** and read it with **`toValue()`** inside a `watch` or `watchEffect`, so it re-runs when the input changes:

```ts
// src/composables/useRoom.ts
import { ref, toValue, watchEffect, type MaybeRefOrGetter } from 'vue'

interface Room {
  id: number
  name: string
}

export function useRoom(id: MaybeRefOrGetter<number>) {
  const room = ref<Room | null>(null)

  watchEffect(async () => {
    const res = await fetch(`/api/rooms/${toValue(id)}`)   // toValue unwraps a ref, a getter or a plain value
    room.value = await res.json()
  })

  return { room }
}
```

```ts
useRoom(3)                          // a plain value
useRoom(roomIdRef)                  // a ref
useRoom(() => props.id)             // a getter: follows the prop
```

[Calling APIs](/notes/vue/calling-apis#reuse-loading-and-error-logic) builds a full `useFetch` composable this way, with loading, errors and cancelling.

## Share one state between every component

Where you create the refs decides whether components share them:

- **Inside the function:** every call creates new refs, so each component gets its **own** state.
- **Outside the function (module level):** the refs are created once, when the file is first imported, so every caller gets the **same** state.

```ts
// Each caller gets its own count
export function useCounter() {
  const count = ref(0)
  return { count, inc: () => count.value++ }
}

// Every caller shares one count
const shared = ref(0)
export function useSharedCounter() {
  return { count: shared, inc: () => shared.value++ }
}

const a = useCounter(), b = useCounter()
a.inc()   // a.count = 1, b.count = 0

const c = useSharedCounter(), d = useSharedCounter()
c.inc()   // c.count = 1, d.count = 1
```

Module-level state is a quick way to share a little global state (a toast list, a loading flag). For anything bigger, use a [Pinia store](/notes/vue/pinia-stores): it adds DevTools support, a clear structure and safe use with server-side rendering.

## Use ready-made composables

**VueUse** (`npm install @vueuse/core`) has well over 200 composables for everyday jobs, so check it before writing your own:

```ts
import { useDebounceFn, useLocalStorage, useMediaQuery, useOnline } from '@vueuse/core'

const search = useLocalStorage('room-search', '')               // like ours, for any JSON type
const isWide = useMediaQuery('(min-width: 1024px)')
const online = useOnline()
const saveDraft = useDebounceFn(() => api.saveDraft(form), 500)  // at most once per 500 ms of typing
```

## How it works

### The rules

- Name it `useSomething` and put it in `src/composables/useSomething.ts`.
- Call it **at the top of `<script setup>`** (or inside another composable), not inside a click handler, `setTimeout` or `.then` callback. Hooks such as `onUnmounted` need a component that's being set up, and there isn't one later.
- Return refs (and functions), not a `reactive` object.
- If it starts something (a listener, a timer, a connection), stop it in `onUnmounted`.

### Composable, store or plain function?

| You have… | Use |
|---|---|
| Logic with no Vue in it (calculations, formatting, rules) | A plain function in `src/services/` |
| Stateful logic each component needs its own copy of | A composable |
| State the whole app shares (the user, a basket) | A [Pinia store](/notes/vue/pinia-stores) |

Composables replaced Vue 2's **mixins**, which merged options into a component invisibly: you couldn't tell where a property came from, and two mixins could use the same name. A composable is just a function call, so you can see what it returns and rename it when you destructure.

### Options API or Composition API?

Vue has two ways to write a component. These notes use the **Composition API** with `<script setup>`; older code and some tutorials use the **Options API**:

```ts
// Options API
export default {
  data() { return { count: 0 } },
  computed: { double() { return this.count * 2 } },
  methods: { inc() { this.count++ } },
  mounted() { console.log('ready') },
}
```

```vue
<!-- The same with the Composition API -->
<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'

const count = ref(0)
const double = computed(() => count.value * 2)
const inc = () => count.value++
onMounted(() => console.log('ready'))
</script>
```

| | Options API | Composition API |
|---|---|---|
| Organised by | Kind of option (`data`, `methods`…) | Feature: related code sits together |
| Reusing logic | Mixins | Composables |
| TypeScript | OK | Excellent |
| `this` | Yes | No |

Both are fully supported in Vue 3, and you can mix them in one app. `<script setup>` is the recommended choice for new code.

## Quick recap

- A composable is a `useX()` function that uses refs, watchers and hooks and returns refs and functions.
- Each call gets its own state; refs created outside the function are shared by every caller.
- Accept inputs as `MaybeRefOrGetter` and read them with `toValue()` inside a watcher.
- Call composables at the top of `<script setup>`; clean up what they start in `onUnmounted`.
- Check VueUse before writing your own; plain functions for logic without Vue; Pinia for app-wide state.
- Composables replaced mixins; the Composition API with `<script setup>` is recommended over the Options API.
