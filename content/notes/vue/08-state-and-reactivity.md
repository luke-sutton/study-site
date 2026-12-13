# State & Reactivity

> **Remember:** Reactive state is what makes Vue update the page. Use `ref()` for any value (`.value` in script, not in templates) and `reactive()` only for objects (don't destructure it). Use `computed` for values **worked out** from state (cached, no side effects) and `watch` / `watchEffect` to **do something** when state changes, such as fetching or saving.

## Cheat sheet

| I want to… | Do this |
|---|---|
| A value the page reacts to | `const count = ref(0)`; `count.value++` in script, `{{ count }}` in the template |
| An object the page reacts to | `const form = reactive({ name: '' })`; `form.name = 'Ann'` |
| Destructure a `reactive` object | `const { name } = toRefs(form)` |
| A value worked out from others | `const total = computed(() => price.value * qty.value)` |
| Run code when a value changes | `watch(search, (value, old) => …)` |
| …and straight away too | `watch(search, fn, { immediate: true })` |
| Watch one property of an object | `watch(() => form.sort, fn)` |
| Watch inside a `ref` holding an object | `watch(user, fn, { deep: true })` |
| Watch several things | `watch([page, () => form.sort], ([p, s]) => …)` |
| Run an effect that tracks what it reads | `watchEffect(() => { document.title = … })` |
| Stop a watcher | `const stop = watch(…)`, later `stop()` |
| Cancel stale async work in a watcher | `onWatcherCleanup(() => controller.abort())` |
| Wait for the page to update | `await nextTick()` |
| A big object you replace whole | `shallowRef(bigData)` |
| A read-only view of state | `readonly(state)` |

## Add state to a component

**`ref()`** wraps a value so Vue can track it. In script you read and write it with **`.value`**; in the template Vue unwraps it for you:

```vue
<script setup lang="ts">
import { ref } from 'vue'

const count = ref(0)
const name = ref<string | null>(null)   // give a type when the start value doesn't show it

function increment() {
  count.value++                          // .value in script
}
</script>

<template>
  <button @click="increment">Clicked {{ count }} times</button>   <!-- no .value here -->
</template>
```

A plain `let count = 0` would change, but the page wouldn't update: Vue can't see changes to ordinary variables.

> **Tip:** The Vue docs recommend `ref()` as the main way to declare state. It works for every kind of value, including objects and arrays (`ref([])`), and `count.value = …` can replace the whole value.

## Keep an object's fields together

**`reactive()`** makes an object deeply reactive, with no `.value`:

```ts
import { reactive } from 'vue'

const filters = reactive({ search: '', minSeats: 1, tags: [] as string[] })

filters.search = 'oak'      // reactive
filters.tags.push('quiet')  // reactive (it's deep)
```

It's handy for forms and groups of settings, but has two gotchas:

```ts
const { search } = filters           // ❌ a plain copy: no longer reactive
const { search: s } = toRefs(filters) // ✅ s is a ref linked to filters.search

let state = reactive({ count: 0 })
state = reactive({ count: 1 })       // ❌ the template still watches the old object
Object.assign(state, { count: 1 })   // ✅ change the properties instead
```

It also only works with objects, arrays, `Map`s and `Set`s, not strings or numbers.

## Work out a value from other values

A **`computed`** is a value calculated from other state. It updates by itself and is **cached** until something it reads changes:

```ts
import { computed, ref } from 'vue'

const rooms = ref([
  { id: 1, name: 'Oak Room', capacity: 8 },
  { id: 2, name: 'Pine Room', capacity: 4 },
])
const minSeats = ref(6)

const bigEnough = computed(() => rooms.value.filter((r) => r.capacity >= minSeats.value))
const summary = computed(() => `${bigEnough.value.length} of ${rooms.value.length} rooms`)
```

Read it with `.value` in script (`bigEnough.value.length`) and without it in the template, like a `ref`.

> **Gotcha:** A computed should only **return** a value. No API calls, no changing other state inside it: that's what `watch` is for.

A computed is read-only. In the rare case you need to **set** it, give it a `get` and a `set`:

```ts
const firstName = ref('Ann')
const lastName = ref('Lee')

const fullName = computed({
  get: () => `${firstName.value} ${lastName.value}`,
  set: (value: string) => {
    const [first = '', last = ''] = value.split(' ')
    firstName.value = first
    lastName.value = last
  },
})

fullName.value = 'Bo Chen'   // sets firstName and lastName
```

## Do something when a value changes

A **watcher** runs a function whenever its source changes. Use it for **side effects**: fetching data, saving, logging, touching the DOM.

```ts
import { ref, watch } from 'vue'

const search = ref(localStorage.getItem('room-search') ?? '')

watch(search, (value, oldValue) => {
  localStorage.setItem('room-search', value)
})
```

What you can watch:

```ts
watch(search, fn)                              // a ref (or computed)
watch(() => filters.sort, fn)                  // one property: use a getter
watch(filters, fn)                             // a whole reactive object (deep)
watch([page, () => filters.sort], ([p, sort], [oldP, oldSort]) => load(p, sort))  // several
```

Useful options:

| Option | Does |
|---|---|
| `immediate: true` | Also run once straight away |
| `deep: true` | Fire when anything inside an object changes |
| `once: true` | Run only for the first change |

> **Gotcha:** To watch one property of a `reactive` object, pass a **getter**: `watch(() => filters.sort, …)`. `watch(filters.sort, …)` passes the current string, and Vue warns "Invalid watch source".

## Watch changes inside an object

Watching a `ref` directly only fires when `.value` is **replaced**. Changing a property inside the object doesn't trigger it. Watching a `reactive` object is deep automatically:

```ts
const user = ref({ name: 'Ann' })
const form = reactive({ name: 'Ann' })

watch(user, () => console.log('user changed'))
watch(form, () => console.log('form changed'))

user.value.name = 'Bea'      // nothing logged
form.name = 'Bea'            // form changed
user.value = { name: 'Cy' }  // user changed (the whole value was replaced)
```

To react to changes inside the `ref`'s object, add `{ deep: true }`, or watch the property with a getter: `watch(() => user.value.name, …)`.

## Run an effect that tracks whatever it reads

**`watchEffect`** runs straight away and re-runs whenever anything it **read** changes. You don't list the sources:

```ts
import { watchEffect } from 'vue'

watchEffect(() => {
  document.title = `${unread.value} unread · RoomBook`
})
```

It's shorter when the sources are obvious from the code. Use `watch` when you need the old value, want to control exactly what triggers it, or don't want it to run at the start.

## Cancel stale work when a value changes again

If a watcher starts a request and the value changes before it finishes, the old response can arrive **after** the new one and overwrite it. Cancel the old one with **`onWatcherCleanup`** (Vue 3.5+), which runs just before the next run:

```ts
import { onWatcherCleanup, ref, watch } from 'vue'

const results = ref<{ id: number; name: string }[]>([])

watch(search, async (term) => {
  const controller = new AbortController()
  onWatcherCleanup(() => controller.abort())   // call before any await

  const res = await fetch(`/api/rooms?search=${encodeURIComponent(term)}`, { signal: controller.signal })
  results.value = await res.json()
})
```

`onWatcherCleanup` must be called **before** the first `await`. The callback's third argument, `onCleanup`, does the same job and works in older versions.

## Stop a watcher

Watchers created in `<script setup>` stop by themselves when the component is removed. To stop one sooner, call the function `watch` returns:

```ts
const stop = watch(search, fn)
// later
stop()
```

## Wait for the page to update

Vue doesn't update the page the moment you change state; it **batches** changes and updates once, a moment later. If you need the updated DOM (to scroll to a new item, or measure it), wait for **`nextTick()`**:

```ts
import { nextTick } from 'vue'

async function addMessage(text: string) {
  messages.value.push(text)
  await nextTick()   // the new <li> is on the page now
  list.value?.lastElementChild?.scrollIntoView()
}
```

## Keep a large object fast or read-only

```ts
import { readonly, shallowRef } from 'vue'

const chartData = shallowRef(hugeArray)   // only .value itself is tracked, not every item
chartData.value = newHugeArray            // ✅ triggers an update
chartData.value.push(point)               // ❌ doesn't: replace the array instead

const settings = reactive({ theme: 'dark' })
export const publicSettings = readonly(settings)   // other code can read but not change it
```

`shallowRef` is worth it for large lists or API results you always replace as a whole. Vue doesn't have to wrap every nested object.

## How it works

Vue 3 wraps reactive state in JavaScript **Proxies**. When an **effect** (rendering a component, a `computed`, a watcher) **reads** a reactive property, Vue **tracks** that the effect depends on it. When the property is **written**, Vue **triggers** every effect that depends on it.

```text
render reads count.value  →  Vue records "this component depends on count"
count.value++             →  Vue re-runs that component's render (once, at the end of the tick)
```

Updates are **batched**: change state ten times in one function and the page updates once. That's why the DOM isn't updated straight after a change, and why `nextTick()` exists.

### `ref` or `reactive`?

| | `ref` | `reactive` |
|---|---|---|
| Works with | Any value (strings, numbers too) | Objects, arrays, `Map`, `Set` only |
| Access in script | `.value` | Directly |
| Replace the whole value | ✅ `x.value = newObj` | ❌ (change its properties) |
| Destructure | Fine | Loses reactivity (use `toRefs`) |

### `computed` or a method?

| | `computed` | Function called in the template |
|---|---|---|
| Cached? | Yes, until its inputs change | No, runs on every render |
| Side effects? | Should have **none** | Can |
| Takes arguments? | No | Yes |

### `watch` or `watchEffect`?

| | `watch` | `watchEffect` |
|---|---|---|
| Sources | Listed by you | Whatever it reads |
| Runs at the start | No (unless `immediate: true`) | Yes |
| Old value available | Yes | No |

### Which one?

| Need | Use |
|---|---|
| A value calculated from state (totals, filtered lists, labels) | `computed` |
| Do something when state changes (fetch, save, log) | `watch` |
| A side effect that should track whatever it reads | `watchEffect` |

> **Tip:** If you're writing a `watch` that only sets another ref, it should probably be a `computed`.

### The old value on an immediate first run

With `immediate: true` the callback runs once straight away, before anything has changed. There's no previous value yet, so `oldValue` is `undefined` on that first run:

```ts
const query = ref('a')
watch(query, (value, oldValue) => console.log(oldValue, value), { immediate: true })
// undefined a   (runs straight away)

query.value = 'b'
// a b           (after the change)
```

### Other reactivity helpers

| Helper | Purpose |
|---|---|
| `toRef(obj, 'key')` / `toRefs(obj)` | Turn reactive properties into refs (safe destructuring) |
| `readonly(obj)` | A read-only proxy of reactive state |
| `shallowRef` / `shallowReactive` | Only track the top level (performance) |
| `isRef(x)`, `unref(x)`, `toValue(x)` | Check for a ref / unwrap a ref / unwrap a ref or getter |
| `toRaw(obj)` | The original object behind a proxy |
| `nextTick()` | Wait until the DOM has updated |

## Quick recap

- `ref()` for anything (`.value` in script, unwrapped in templates); `reactive()` for objects, but don't destructure it (use `toRefs`) or reassign it.
- `computed` derives and caches; keep it free of side effects.
- `watch(source, callback)` for side effects; `immediate`, `deep` and `once` options; a getter for one property of a `reactive` object.
- Watching a `ref` holding an object only fires when `.value` is replaced; a `reactive` object (or `deep: true`) is watched deeply.
- On an `immediate` first run, the old value is `undefined`.
- `watchEffect` tracks whatever it reads; `onWatcherCleanup` cancels stale requests.
- Vue tracks reads and triggers writes through Proxies, and batches updates: `await nextTick()` for the new DOM.
- `shallowRef` for big data you replace whole; `readonly` to share state safely.
