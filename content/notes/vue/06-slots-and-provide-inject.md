# Slots & Provide/Inject

> **Remember:** **Slots** let a parent pass **template content** into a child (like the content of an HTML element). **Provide/inject** passes data from an ancestor to any descendant without threading props through every level.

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

## Quick recap

- Default slot for "the content"; named slots (`#header`) for several areas.
- Scoped slots pass data back from child to parent's template.
- `provide`/`inject` for deep trees (themes, form context); use Pinia for app-wide state.
