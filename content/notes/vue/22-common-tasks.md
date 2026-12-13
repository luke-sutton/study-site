# Common Tasks

> **Remember:** Most everyday Vue work is a handful of tools: `v-if`/`v-for`/`v-model` in templates, `computed` and `watch` for state, **props down and emits up** between components, `onMounted` for start-up code, Vue Router for pages, Pinia for shared state and composables for reusable logic. This page is a quick "how do I…?" reference; each task links to the page that explains it properly.

## Find the task

| I want to… | Vue feature |
|---|---|
| Show or hide something | `v-if` / `v-show` |
| Show a list of items | `v-for` with `:key` |
| Add or remove a CSS class | `:class` |
| Keep a form field in sync with a variable | `v-model` |
| Work out a value from other values | `computed` |
| Do something when a value changes | `watch` |
| Pass data down to a child component | props |
| Send data back up to a parent | emits |
| Put my own content inside a component | slots |
| Run code when a page first loads | `onMounted` |
| Call an API and show the result | `fetch` + loading/error refs |
| Go to another page | `<RouterLink>` / `router.push` |
| Read a value from the URL | `useRoute()` |
| Share data between pages | a Pinia store |
| Reuse logic in several components | a composable |

The examples use the RoomBook app from [Folder Structure](/notes/vue/folder-structure): rooms that people can book.

## Show or hide something

Showing something only when a condition is true is done with **`v-if`** (adds or removes the element) or **`v-show`** (hides it with CSS). Use `v-show` for things that toggle often.

```vue
<script setup lang="ts">
import { ref } from 'vue'

const showDetails = ref(false)
const isAdmin = ref(false)
</script>

<template>
  <button @click="showDetails = !showDetails">{{ showDetails ? 'Hide' : 'Show' }} details</button>
  <p v-show="showDetails">Projector, whiteboard and video calling.</p>

  <button v-if="isAdmin">Delete room</button>
  <p v-else>Ask an admin to change this room.</p>
</template>
```

> **Gotcha:** `v-else` (and `v-else-if`) must be on the element **straight after** the `v-if` one, with nothing in between.

More: [Templates & Directives](/notes/vue/templates-and-directives).

## Show a list of items

Repeating an element for each item in an array is done with **`v-for`**. Give each item a unique `:key`.

```vue
<script setup lang="ts">
import { ref } from 'vue'

const rooms = ref([
  { id: 1, name: 'Oak Room', capacity: 8 },
  { id: 2, name: 'Pine Room', capacity: 4 },
])
</script>

<template>
  <ul v-if="rooms.length">
    <li v-for="room in rooms" :key="room.id">{{ room.name }} ({{ room.capacity }} seats)</li>
  </ul>
  <p v-else>No rooms yet.</p>
</template>
```

> **Gotcha:** Use a stable id for `:key`, not the index, or Vue can mix up items when the list is reordered. Don't put `v-if` on the same element as `v-for`: filter the list with a `computed` instead.

More: [Templates & Directives](/notes/vue/templates-and-directives).

## Add or remove a CSS class

Adding a class depending on state is done with a **class binding**, `:class`. In the object form, each class is added when its value is truthy.

```vue
<script setup lang="ts">
defineProps<{ name: string; isBooked: boolean; isSelected: boolean }>()
</script>

<template>
  <div class="room" :class="{ booked: isBooked, selected: isSelected }">{{ name }}</div>
</template>
```

With `isBooked` true and `isSelected` false, this renders `<div class="room booked">`. A plain `class` and a `:class` on the same element are merged.

More: [Templates & Directives](/notes/vue/templates-and-directives).

## Keep a form field in sync with a variable

Linking an input to a variable both ways is done with **`v-model`**: typing updates the ref, and changing the ref updates the input.

```vue
<script setup lang="ts">
import { ref } from 'vue'

const title = ref('')
const attendees = ref(1)
</script>

<template>
  <label>Meeting title <input v-model.trim="title" /></label>
  <label>Attendees <input v-model.number="attendees" type="number" min="1" /></label>
  <p>{{ title || 'Untitled' }} for {{ attendees }}</p>
</template>
```

> **Gotcha:** Inputs hold **text**. A plain `<input v-model="x">` always gives a string, even if you type `5`. Vue converts `type="number"` inputs for you; add `.number` anywhere else you need a number, and `.trim` to drop spaces.

More: [Templates & Directives](/notes/vue/templates-and-directives); `v-model` on your own components is in [Components](/notes/vue/components).

## Work out a value from other values

A value calculated from other state is a **computed** property. It updates when its inputs change and is cached in between.

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'

const rooms = ref([
  { id: 1, name: 'Oak Room', capacity: 8 },
  { id: 2, name: 'Pine Room', capacity: 4 },
])
const minSeats = ref(6)

const bigEnough = computed(() => rooms.value.filter((r) => r.capacity >= minSeats.value))
</script>

<template>
  <label>At least <input v-model.number="minSeats" type="number" /> seats</label>
  <p>{{ bigEnough.length }} room(s) match</p>
</template>
```

> **Gotcha:** A computed should only **return** a value: no API calls or changes to other state inside it. In script, read it with `.value` (`bigEnough.value.length`); in the template you don't need `.value`.

More: [Computed & Watchers](/notes/vue/computed-and-watchers).

## Do something when a value changes

Running code whenever a value changes, such as saving it or fetching data, is done with a **watcher**, `watch`.

```vue
<script setup lang="ts">
import { ref, watch } from 'vue'

const search = ref(localStorage.getItem('room-search') ?? '')

watch(search, (value) => {
  localStorage.setItem('room-search', value)
})
</script>

<template>
  <input v-model="search" placeholder="Search rooms" />
</template>
```

> **Gotcha:** A watcher doesn't run at the start unless you pass `{ immediate: true }`. To watch one property of a `reactive` object, pass a **getter**: `watch(() => filters.sort, …)`. `watch(filters.sort, …)` passes a plain string, and Vue warns "Invalid watch source".

More: [Computed & Watchers](/notes/vue/computed-and-watchers).

## Pass data down to a child component

Passing data down in Vue is done with **props**. The child declares them with `defineProps`; the parent sets them like attributes.

```vue
<!-- src/components/RoomCard.vue -->
<script setup lang="ts">
defineProps<{ name: string; capacity: number }>()
</script>

<template>
  <article>
    <h2>{{ name }}</h2>
    <p>Seats {{ capacity }}</p>
  </article>
</template>
```

```vue
<!-- src/views/RoomListView.vue -->
<script setup lang="ts">
import RoomCard from '@/components/RoomCard.vue'
</script>

<template>
  <RoomCard name="Oak Room" :capacity="8" />
</template>
```

> **Gotcha:** Without a colon a prop is always a string: `capacity="8"` passes `"8"`, while `:capacity="8"` passes the number 8. Props are **read-only** in the child; to change one, send an event up (next task).

More: [Components](/notes/vue/components).

## Send data back up to a parent

Sending data back up to a parent is done with **emits** (custom events). The child declares its events with `defineEmits` and calls `emit`; the parent listens with `@event-name`.

```vue
<!-- src/components/RoomCard.vue -->
<script setup lang="ts">
defineProps<{ id: number; name: string }>()
const emit = defineEmits<{ book: [id: number] }>()
</script>

<template>
  <article>
    <h2>{{ name }}</h2>
    <button @click="emit('book', id)">Book</button>
  </article>
</template>
```

```vue
<!-- src/views/RoomListView.vue -->
<script setup lang="ts">
import RoomCard from '@/components/RoomCard.vue'

function startBooking(roomId: number) {
  console.log('Booking room', roomId)
}
</script>

<template>
  <RoomCard :id="1" name="Oak Room" @book="startBooking" />
</template>
```

> **Gotcha:** Component events don't **bubble** like DOM events. Only the direct parent hears `book`; a grandparent needs the parent to emit it again, or use a Pinia store instead.

More: [Components](/notes/vue/components).

## Put your own content inside a component

Passing HTML into a component, the way you put text inside a `<button>`, is done with **slots**. `<slot />` marks where the content goes; named slots allow several areas.

```vue
<!-- src/components/BaseCard.vue -->
<template>
  <section class="card">
    <header><slot name="title">Untitled</slot></header>
    <slot />
  </section>
</template>
```

```vue
<BaseCard>
  <template #title>Oak Room</template>
  <p>Seats 8. Has a projector.</p>
</BaseCard>
```

Text inside `<slot>` is the fallback: a card with no `#title` shows "Untitled".

> **Gotcha:** Slot content belongs to the **parent**: it can use the parent's variables but not the child's. To hand child data to the slot, use a scoped slot (`<slot :room="room" />`).

More: [Slots & Provide/Inject](/notes/vue/slots-and-provide-inject).

## Run code when a page first loads

Running code once the component is on the page is done with the **`onMounted`** lifecycle hook. Undo anything it starts in **`onUnmounted`**.

```vue
<script setup lang="ts">
import { onMounted, onUnmounted, useTemplateRef } from 'vue'

const search = useTemplateRef<HTMLInputElement>('search')

function onKeydown(e: KeyboardEvent) {
  if (e.key === '/') {
    e.preventDefault()
    search.value?.focus()
  }
}

onMounted(() => {
  search.value?.focus()
  window.addEventListener('keydown', onKeydown)
})
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <input ref="search" placeholder="Search rooms (press /)" />
</template>
```

> **Gotcha:** Code at the top of `<script setup>` runs **before** the DOM exists, so template refs are still `null` there. Fetching data doesn't need the DOM and can start straight away (next task). Listeners and timers started in `onMounted` keep running after the user leaves the page unless you remove them in `onUnmounted`.

More: [Lifecycle & Template Refs](/notes/vue/lifecycle-and-template-refs).

## Call an API and show the result

Loading data from an API is done with **`fetch`** (or an API module) plus refs for the data, the **loading** state and any **error**, so the template can show each one.

```vue
<script setup lang="ts">
import { ref } from 'vue'

interface Room {
  id: number
  name: string
}

const rooms = ref<Room[]>([])
const loading = ref(true)
const error = ref('')

async function loadRooms() {
  loading.value = true
  error.value = ''
  try {
    const res = await fetch('/api/rooms')
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    rooms.value = await res.json()
  } catch {
    error.value = "Couldn't load the rooms."
  } finally {
    loading.value = false
  }
}

loadRooms()
</script>

<template>
  <p v-if="loading">Loading…</p>
  <p v-else-if="error" role="alert">{{ error }} <button @click="loadRooms">Try again</button></p>
  <p v-else-if="rooms.length === 0">No rooms yet.</p>
  <ul v-else>
    <li v-for="room in rooms" :key="room.id">{{ room.name }}</li>
  </ul>
</template>
```

> **Gotcha:** `fetch` only rejects when the network fails. A 404 or 500 still **resolves**, so check `res.ok` yourself, as above.

In a real app, move the `fetch` into `src/api/` and the refs into a `useFetch` composable. More: [APIs & Real-time](/notes/vue/apis-and-real-time).

## Go to another page

Moving between pages is done with **Vue Router**: a **`<RouterLink>`** for links the user clicks, and **`router.push`** to navigate from code, for example after saving.

```ts
// src/router/index.ts (the route used below)
{ path: '/rooms/:id', name: 'room', component: RoomDetailView }
```

```vue
<script setup lang="ts">
import { useRouter } from 'vue-router'

const props = defineProps<{ roomId: number }>()
const router = useRouter()

async function save() {
  // …save the booking first
  await router.push({ name: 'room', params: { id: props.roomId } })
}
</script>

<template>
  <RouterLink :to="{ name: 'room', params: { id: roomId } }">Back to the room</RouterLink>
  <button @click="save">Save booking</button>
</template>
```

> **Gotcha:** Don't use a plain `<a href="/rooms/1">` for pages inside your app: it reloads the whole page and loses the app's state. Linking by route **name** means the URL can change later without breaking links.

More: [Vue Router](/notes/vue/vue-router).

## Read a value from the URL

Reading the id in `/rooms/3` or the `?date=` part of the URL is done with **`useRoute()`**: `route.params` holds the path parameters and `route.query` the query string.

```vue
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const roomId = computed(() => Number(route.params.id)) // /rooms/:id
const date = computed(() => route.query.date ?? 'today') // ?date=2026-03-01
</script>

<template>
  <h1>Room {{ roomId }}</h1>
  <p>Bookings for {{ date }}</p>
</template>
```

> **Gotcha:** URL values are always **strings**, so convert numbers yourself. Going from `/rooms/3` to `/rooms/4` **reuses** the same component, so code that ran once at the top of `<script setup>` doesn't run again. Use `computed`, as here, or `watch(() => route.params.id, …)` to reload data.

More: [Vue Router](/notes/vue/vue-router).

## Share data between pages

Data that several pages need, such as the signed-in user or the user's bookings, goes in a **Pinia store**. Every component that calls the store gets the same state.

```ts
// src/stores/bookings.ts
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export interface Booking {
  id: number
  roomId: number
  title: string
}

export const useBookingsStore = defineStore('bookings', () => {
  const bookings = ref<Booking[]>([])
  const count = computed(() => bookings.value.length)

  function add(booking: Booking) {
    bookings.value.push(booking)
  }

  return { bookings, count, add }
})
```

```vue
<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useBookingsStore } from '@/stores/bookings'

const store = useBookingsStore()
const { count } = storeToRefs(store)
</script>

<template>
  <p>You have {{ count }} booking(s)</p>
  <button @click="store.add({ id: Date.now(), roomId: 1, title: 'Stand-up' })">Quick book</button>
</template>
```

> **Gotcha:** `const { count } = store` gives a value that **never updates**; destructure state and getters with `storeToRefs`. A store lives in memory, so a full page reload empties it: load the data again from the API (or save it to `localStorage`).

More: [Pinia](/notes/vue/pinia).

## Reuse logic in several components

Sharing stateful logic (refs, watchers, lifecycle hooks) between components is done with a **composable**: a `useSomething` function that sets it up and returns the refs.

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

This is the watcher from earlier, now reusable in one line.

> **Gotcha:** Each call creates **its own** refs, so two components using a composable don't share state (use a store for that). Call composables while the component is being set up (in `<script setup>` itself), not later inside a click handler, `setTimeout` or `.then` callback, where hooks such as `onUnmounted` have no component to attach to.

More: [Composables](/notes/vue/composables).

## Quick recap

- Templates: `v-if`/`v-show` to show or hide, `v-for` with `:key` for lists, `:class` for classes, `v-model` for form fields.
- State: `computed` for derived values, `watch` for side effects (getter for one property of a `reactive` object).
- Components: props down, emits up, slots for content; props are read-only and events don't bubble.
- `onMounted` for DOM work, `onUnmounted` to clean up; fetch data straight away and handle loading, error and empty states.
- `<RouterLink>` and `router.push` to navigate; `useRoute()` to read params and query (always strings).
- A Pinia store for data several pages share (`storeToRefs` to destructure); a composable to reuse logic.
