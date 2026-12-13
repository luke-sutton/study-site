# Components

> **Remember:** A component is a reusable `.vue` file you import and use as a tag. Data goes **down** through **props** and events go **up** through **emits**; never change a prop in the child. `defineModel` gives a component `v-model`, **slots** let the parent pass in content, `provide`/`inject` skips levels, and `onMounted`/`onUnmounted` run code when it appears and disappears.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Make a component | `src/components/RoomCard.vue`; import it and write `<RoomCard />` |
| Pass data in | Child: `defineProps<{ name: string }>()`; parent: `<RoomCard :name="room.name" />` |
| Give a prop a default | `const { size = 'md' } = defineProps<{ size?: 'sm' \| 'md' }>()` |
| Tell the parent something happened | Child: `const emit = defineEmits<{ book: [id: number] }>()`, `emit('book', id)`; parent: `@book="…"` |
| Use `v-model` on my component | Child: `const model = defineModel<string>()`; parent: `<SearchBox v-model="query" />` |
| Pass content in | Child: `<slot />`; parent puts content between the tags |
| Several content areas | Child: `<slot name="title" />`; parent: `<template #title>…</template>` |
| Let the parent render each item | Scoped slot: `<slot :room="room" />`, parent: `v-slot="{ room }"` |
| Skip passing props through many levels | `provide('key', value)` in an ancestor, `inject('key')` below |
| Run code when it appears | `onMounted(() => …)` |
| Clean up when it's removed | `onUnmounted(() => …)` |
| Reach a DOM element | `const el = useTemplateRef<HTMLInputElement>('name')` + `ref="name"` |
| Call a function on a child | Child: `defineExpose({ open })`; parent: template ref, then `child.value?.open()` |
| Show a modal over everything | `<Teleport to="body">` |

## Add a component

Create a `.vue` file in `src/components/`, then import it where you need it. In `<script setup>`, an imported component is ready to use in the template:

```vue
<!-- src/components/RoomCard.vue -->
<template>
  <article class="room-card">
    <h2>Oak Room</h2>
    <p>Seats 8</p>
  </article>
</template>
```

```vue
<!-- src/views/RoomsView.vue -->
<script setup lang="ts">
import RoomCard from '@/components/RoomCard.vue'
</script>

<template>
  <RoomCard />
  <RoomCard />
</template>
```

Each `<RoomCard />` is a separate **instance** with its own state. Name components in **PascalCase** with at least two words (`RoomCard`, not `Card`) so they can't clash with HTML elements.

## Pass data down to a child

**Props** are a component's inputs. The child declares them with `defineProps`, and the parent sets them like attributes:

```vue
<!-- src/components/RoomCard.vue -->
<script setup lang="ts">
const { name, capacity, size = 'md' } = defineProps<{
  name: string
  capacity: number
  size?: 'sm' | 'md' | 'lg'   // optional, with a default of 'md'
}>()
</script>

<template>
  <article :class="['room-card', size]">
    <h2>{{ name }}</h2>
    <p>Seats {{ capacity }}</p>
  </article>
</template>
```

```vue
<!-- src/views/RoomsView.vue -->
<RoomCard v-for="room in rooms" :key="room.id" :name="room.name" :capacity="room.capacity" />
<RoomCard name="Pine Room" :capacity="4" size="sm" />
```

Destructuring `defineProps` (Vue 3.5+) keeps the props reactive and is the easiest way to set defaults. You can also keep the object: `const props = defineProps<…>()`, then `props.name` in script.

### Static and bound props

Without a colon, a prop is a plain HTML attribute, so its value is always a **string**. With `:` (short for `v-bind`), the value is a JavaScript expression:

```vue
<RoomCard capacity="8" />          <!-- the string "8" -->
<RoomCard :capacity="8" />         <!-- the number 8 -->
<RoomCard :capacity="room.size" /> <!-- follows the parent's state -->
```

> **Gotcha:** TypeScript types on `defineProps` don't convert anything at run time. If you mean a number, boolean, object or variable, use `:`.

> **Warning:** Props are **read-only**. Changing one in the child gives a warning, and the parent would overwrite it anyway. Send an event up instead (next task), or copy the prop into a local `ref` if the child needs its own editable copy.

## Send data back up to the parent

**Emits** are a component's custom events. The child declares them with `defineEmits` and calls `emit`; the parent listens with `@event-name`:

```vue
<!-- src/components/RoomCard.vue -->
<script setup lang="ts">
const { id, name } = defineProps<{ id: number; name: string }>()
const emit = defineEmits<{
  book: [id: number]    // event name: [argument types]
  close: []
}>()
</script>

<template>
  <article>
    <h2>{{ name }}</h2>
    <button @click="emit('book', id)">Book</button>
  </article>
</template>
```

```vue
<!-- src/views/RoomsView.vue -->
<script setup lang="ts">
function startBooking(roomId: number) {
  console.log('Booking room', roomId)
}
</script>

<template>
  <RoomCard :id="1" name="Oak Room" @book="startBooking" />
</template>
```

> **Gotcha:** Component events don't **bubble** like DOM events. Only the direct parent hears `book`. If a grandparent needs it, the parent must emit it again, or the components should share a [Pinia store](/notes/vue/pinia-stores).

## Use `v-model` on your own component

**`defineModel`** (Vue 3.4+) gives a component a two-way binding, so the parent can use `v-model` on it like on an `<input>`:

```vue
<!-- src/components/SearchBox.vue -->
<script setup lang="ts">
const query = defineModel<string>({ required: true })
</script>

<template>
  <input v-model="query" type="search" placeholder="Search rooms" />
</template>
```

```vue
<!-- Parent -->
<SearchBox v-model="search" />
<p>Searching for {{ search }}</p>
```

Changing `query` in the child updates the parent's `search`. A component can have several **named** models: `v-model:start="from"` in the parent and `defineModel('start')` in the child.

## Put your own content inside a component

**Slots** let the parent pass content into a child, the way you put text inside a `<button>`. `<slot />` marks where it goes:

```vue
<!-- src/components/BaseCard.vue -->
<template>
  <section class="card">
    <header>
      <slot name="title">Untitled</slot>   <!-- text inside = the fallback -->
    </header>
    <slot />                                <!-- the default slot -->
    <footer v-if="$slots.footer">
      <slot name="footer" />
    </footer>
  </section>
</template>
```

```vue
<BaseCard>
  <template #title>Oak Room</template>
  <p>Seats 8. Has a projector.</p>               <!-- goes in the default slot -->
  <template #footer><button>Book</button></template>
</BaseCard>
```

`$slots.footer` is only set when the parent filled that slot, so the `<footer>` isn't rendered empty.

> **Gotcha:** Slot content is compiled in the **parent**, so it can use the parent's variables but not the child's. To hand child data to the slot, use a scoped slot (next task).

## Let the parent decide how each item looks

A **scoped slot** passes data from the child **back** to the slot content. It's how a list or table component lets the parent choose how to render each row:

```vue
<!-- src/components/RoomList.vue -->
<script setup lang="ts">
defineProps<{ rooms: { id: number; name: string; capacity: number }[] }>()
</script>

<template>
  <ul>
    <li v-for="room in rooms" :key="room.id">
      <slot :room="room">{{ room.name }}</slot>   <!-- props on <slot> go to the parent -->
    </li>
  </ul>
</template>
```

```vue
<RoomList :rooms="rooms" v-slot="{ room }">
  <strong>{{ room.name }}</strong> ({{ room.capacity }} seats)
</RoomList>
```

For a named scoped slot, write `<template #row="{ room }">`.

## Share data with deeply nested components

Passing a prop through five components that don't use it ("**prop drilling**") gets tedious. **`provide`** makes a value available to every component **below** this one, and **`inject`** reads it:

```ts
// src/keys.ts: a typed key, shared by both sides
import type { InjectionKey, Ref } from 'vue'
export const themeKey: InjectionKey<Ref<'light' | 'dark'>> = Symbol('theme')
```

```vue
<!-- An ancestor, e.g. App.vue -->
<script setup lang="ts">
import { provide, ref } from 'vue'
import { themeKey } from '@/keys'

const theme = ref<'light' | 'dark'>('dark')
provide(themeKey, theme)   // provide the ref, so changes reach every injector
</script>
```

```vue
<!-- Any descendant, however deep -->
<script setup lang="ts">
import { inject, ref } from 'vue'
import { themeKey } from '@/keys'

const theme = inject(themeKey, ref('light'))   // second argument = default if nothing provides it
</script>
```

Use `provide`/`inject` for things tied to one part of the tree, such as a form passing context to its fields, or a theme. For data the whole app shares, use a [Pinia store](/notes/vue/pinia-stores).

## Run code when a component appears or disappears

**Lifecycle hooks** run code at points in a component's life. `onMounted` runs once its elements are on the page; `onUnmounted` runs when it's removed. Anything you start in one, stop in the other:

```vue
<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'

const now = ref(new Date())
let timer: number | undefined

onMounted(() => {
  timer = window.setInterval(() => (now.value = new Date()), 1000)
})

onUnmounted(() => {
  window.clearInterval(timer)   // otherwise it keeps running after the user leaves the page
})
</script>

<template>
  <p>{{ now.toLocaleTimeString() }}</p>
</template>
```

Code at the top level of `<script setup>` runs **before** the component is on the page, which is fine for starting a data fetch. DOM work (measuring, focusing, third-party widgets) has to wait for `onMounted`.

## Get hold of a DOM element

A **template ref** gives you the real element, for example to focus an input. Add `ref="name"` in the template and read it with **`useTemplateRef`** (Vue 3.5+):

```vue
<script setup lang="ts">
import { onMounted, useTemplateRef } from 'vue'

const search = useTemplateRef<HTMLInputElement>('search')

onMounted(() => search.value?.focus())   // null until the component is mounted
</script>

<template>
  <input ref="search" type="search" />
</template>
```

Before Vue 3.5 you wrote `const search = ref<HTMLInputElement | null>(null)` with a matching `ref="search"`; that still works.

## Call a function on a child component

A template ref on a **component** gives you that component's instance, but `<script setup>` components are closed by default. The child chooses what to make public with **`defineExpose`**:

```vue
<!-- src/components/BookingDialog.vue -->
<script setup lang="ts">
import { ref } from 'vue'

const isOpen = ref(false)
function open() { isOpen.value = true }

defineExpose({ open })
</script>
```

```vue
<!-- Parent -->
<script setup lang="ts">
import { useTemplateRef } from 'vue'
import BookingDialog from '@/components/BookingDialog.vue'

const dialog = useTemplateRef<InstanceType<typeof BookingDialog>>('dialog')
</script>

<template>
  <button @click="dialog?.open()">Book</button>
  <BookingDialog ref="dialog" />
</template>
```

> **Tip:** Reach for this rarely. Props and events keep components independent; exposed functions tie the parent to the child's internals.

## Show a modal over the rest of the page

A modal written deep inside the page can be clipped by a parent's `overflow: hidden` or `z-index`. **`<Teleport>`** renders its content somewhere else in the DOM, while it stays part of your component:

```vue
<template>
  <button @click="open = true">Book</button>

  <Teleport to="body">
    <div v-if="open" class="overlay" @click.self="open = false">
      <div class="dialog" role="dialog" aria-modal="true">
        <slot />
        <button @click="open = false">Close</button>
      </div>
    </div>
  </Teleport>
</template>
```

## How it works

### Props down, events up

```text
          Parent (owns the state)
           │  ▲
     props │  │ emits
           ▼  │
          Child (shows it, reports what happened)
```

Data has one owner. The child never changes it directly; it emits an event, the parent changes its state, and the new value flows back down as a prop. That **one-way data flow** makes it easy to see where a value can change. `v-model` on a component is just a prop (`modelValue`) plus an event (`update:modelValue`).

| Need to share… | Use |
|---|---|
| Data from parent to child | Props |
| Something happened, from child to parent | Emits |
| Two-way value | `v-model` / `defineModel` |
| Template content | Slots |
| Data with a deep subtree | `provide` / `inject` |
| Data across unrelated pages | A [Pinia store](/notes/vue/pinia-stores) |

### Lifecycle hooks

```text
setup (<script setup> runs)
  → onBeforeMount → onMounted
  → (onBeforeUpdate → onUpdated)   each time it re-renders
  → onBeforeUnmount → onUnmounted
```

| Hook | Use it to |
|---|---|
| `onMounted` | Touch the DOM, start timers and listeners, set up third-party widgets |
| `onUpdated` | Rarely needed: react to the DOM after a re-render (prefer `watch`) |
| `onUnmounted` | Clear timers, remove listeners, close connections |
| `onActivated` / `onDeactivated` | A component kept alive by `<KeepAlive>` is shown or hidden |
| `onErrorCaptured` | Catch errors from children ([Errors & Logging](/notes/vue/errors-and-logging)) |

A parent isn't mounted until all its children are, so **children's `onMounted` runs first**:

```ts
// Child.vue
onMounted(() => console.log('child mounted'))
// Parent.vue (renders <Child />)
onMounted(() => console.log('parent mounted'))

// child mounted
// parent mounted
```

This means a parent's `onMounted` can safely use template refs to its children.

### Built-in components

| Component | Does |
|---|---|
| `<Transition>` / `<TransitionGroup>` | Enter and leave animations ([Showing Data](/notes/vue/showing-data#animate-something-appearing)) |
| `<KeepAlive>` | Keeps components' state when you switch away ([Caching & Performance](/notes/vue/caching-and-performance#keep-a-pages-state-when-switching-pages)) |
| `<Teleport>` | Renders content elsewhere in the DOM (modals, toasts) |
| `<Suspense>` | Shows a fallback while async components load (still experimental) |
| `<component :is>` | Renders a component chosen at run time |

## Quick recap

- Import a component and use it as a PascalCase, multi-word tag; each use is its own instance.
- Props down (`defineProps`, destructure for defaults), events up (`defineEmits`); props are read-only; events don't bubble.
- `name="8"` passes a string; `:name="8"` passes a JavaScript value.
- `defineModel()` for `v-model` on your own components.
- Slots for content (`#name` for named ones); scoped slots pass child data back to the parent's template.
- `provide`/`inject` for a deep subtree; Pinia for app-wide state.
- `onMounted` for DOM work and starting things, `onUnmounted` to stop them; children mount before parents.
- `useTemplateRef` for elements; `defineExpose` to make child functions callable; `<Teleport>` for modals.
