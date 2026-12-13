# Lifecycle & Template Refs

> **Remember:** Lifecycle hooks run code at points in a component's life: `onMounted` once it's in the DOM, `onUnmounted` to clean up. **Template refs** give you the actual DOM element (or child component) when you need it, for example to focus an input.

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

### Parent and child order

A parent isn't mounted until all its children are in the DOM, so **children's `onMounted` runs first**, then the parent's.

```ts
// Child.vue
onMounted(() => console.log('child mounted'))
// Parent.vue (renders <Child />)
onMounted(() => console.log('parent mounted'))

// child mounted
// parent mounted
```

This means a parent's `onMounted` can safely use template refs to its children.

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

## Other built-ins

| Component | Purpose |
|---|---|
| `<KeepAlive>` | Cache component instances when switching |
| `<Teleport to="body">` | Render content elsewhere in the DOM (modals) |
| `<Transition>` / `<TransitionGroup>` | Enter/leave animations |
| `<Suspense>` | Wait for async components (experimental) |
| `<component :is="x">` | Dynamic component |

## Quick recap

- `onMounted` for DOM work and starting timers/listeners; `onUnmounted` to clean them up.
- Children's `onMounted` runs before the parent's.
- `useTemplateRef('name')` (or a matching `ref`) to reach an element after mount.
- Built-ins: `<Transition>`, `<KeepAlive>`, `<Teleport>`, `<Suspense>`.
