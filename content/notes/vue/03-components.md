# Components: Props, Emits, Slots & Lifecycle

> **Remember:** **Props down, events up.** Parents pass data to children via props; children tell parents about changes by emitting events.

## Props

```vue
<!-- UserCard.vue -->
<script setup lang="ts">
const props = defineProps<{
  name: string
  age?: number
}>()

// With defaults
const { size = 'md' } = defineProps<{ size?: 'sm' | 'md' | 'lg' }>()  // Vue 3.5+
</script>

<template>
  <div>{{ name }} ({{ age ?? 'unknown' }})</div>
</template>
```

```vue
<UserCard name="Ann" :age="30" />
```

> **Warning:** Props are **read-only**. Never mutate a prop in the child — emit an event, or copy it into a local `ref`.

## Emits

```vue
<script setup lang="ts">
const emit = defineEmits<{
  (e: 'save', id: number): void
  (e: 'cancel'): void
}>()

function onSave() { emit('save', 42) }
</script>
```

```vue
<EditForm @save="handleSave" @cancel="close" />
```

## `v-model` on components

```vue
<!-- Child: SearchBox.vue -->
<script setup lang="ts">
const model = defineModel<string>()   // Vue 3.4+
</script>
<template><input v-model="model" /></template>
```

```vue
<SearchBox v-model="query" />
```

Under the hood: a `modelValue` prop plus an `update:modelValue` event. Named models work too: `v-model:title="t"` → `defineModel('title')`.

## Slots

Slots let a parent pass **template content** into a child.

```vue
<!-- Card.vue -->
<template>
  <div class="card">
    <header><slot name="header">Default title</slot></header>
    <slot />                                  <!-- default slot -->
    <footer><slot name="footer" /></footer>
  </div>
</template>
```

```vue
<Card>
  <template #header>My title</template>
  <p>Body content</p>
  <template #footer><button>OK</button></template>
</Card>
```

**Scoped slots** pass data from child to the slot content:

```vue
<!-- List.vue -->
<li v-for="item in items" :key="item.id"><slot :item="item" /></li>

<!-- Parent -->
<List :items="users" v-slot="{ item }">{{ item.name }}</List>
```

## Provide / inject

Pass data deep down the tree without "prop drilling":

```ts
// Ancestor
provide('theme', themeRef)

// Any descendant
const theme = inject('theme', ref('light'))   // second arg = default
```

## Lifecycle hooks

```ts
import { onMounted, onUpdated, onUnmounted, onBeforeMount } from 'vue'

onMounted(() => {
  // DOM is ready — fetch data, add listeners, access template refs
})
onUnmounted(() => {
  // clean up timers, listeners, subscriptions
})
```

Order: `setup` → `onBeforeMount` → `onMounted` → (`onBeforeUpdate` → `onUpdated`)* → `onBeforeUnmount` → `onUnmounted`.

## Template refs

```vue
<script setup lang="ts">
import { useTemplateRef, onMounted } from 'vue'
const input = useTemplateRef<HTMLInputElement>('search')
onMounted(() => input.value?.focus())
</script>
<template><input ref="search" /></template>
```

(Before Vue 3.5: `const search = ref<HTMLInputElement | null>(null)` with `ref="search"`.)

## Composables

A **composable** is a function that uses the Composition API to package reusable stateful logic. Name them `useSomething`.

```ts
// useMouse.ts
export function useMouse() {
  const x = ref(0), y = ref(0)
  const update = (e: MouseEvent) => { x.value = e.pageX; y.value = e.pageY }
  onMounted(() => window.addEventListener('mousemove', update))
  onUnmounted(() => window.removeEventListener('mousemove', update))
  return { x, y }
}

// In a component
const { x, y } = useMouse()
```

Composables replace Vue 2 **mixins**, which had unclear origins and naming collisions.

## Other built-ins

| Component | Purpose |
|---|---|
| `<KeepAlive>` | Cache component instances when switching |
| `<Teleport to="body">` | Render content elsewhere in the DOM (modals) |
| `<Transition>` / `<TransitionGroup>` | Enter/leave animations |
| `<Suspense>` | Wait for async components (experimental) |
| `<component :is="x">` | Dynamic component |

## Quick recap

- `defineProps` (read-only) / `defineEmits`; `defineModel` for `v-model`.
- Slots pass template content; scoped slots pass data back.
- `provide`/`inject` to avoid prop drilling.
- `onMounted` for DOM work; clean up in `onUnmounted`.
- Composables (`useX`) for reusable logic.
