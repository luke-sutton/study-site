# Components

> **Remember:** Components are reusable pieces of UI. Data flows **down** through **props** and events flow **up** through **emits**. Never change a prop inside the child; emit an event and let the parent change its state. `defineModel` makes `v-model` work on your own components.

## Using a component

```vue
<script setup lang="ts">
import ProductCard from '@/components/ProductCard.vue'
</script>

<template>
  <ProductCard :product="pen" @add-to-basket="addToBasket" />
</template>
```

Import it in `<script setup>` and it's ready to use in the template. Name components in `PascalCase` with at least two words (`ProductCard`, not `Card`).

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

## Quick recap

- Import a component and use it as a tag.
- Props down (`defineProps`), events up (`defineEmits`); props are read-only.
- `defineModel()` for `v-model` on custom components.
