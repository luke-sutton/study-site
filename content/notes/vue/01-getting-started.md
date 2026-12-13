# Getting Started

> **Remember:** Vue is a JavaScript framework for building user interfaces. It's **declarative** (you describe what the UI should look like for the current state) and **reactive** (Vue updates the page when the state changes). Apps are built from **Single-File Components** (`.vue` files) and created with Vite.

## What Vue does

Without a framework you find elements and update them by hand (`document.querySelector(...).textContent = ...`), which gets messy fast. With Vue you keep **state** in variables and write a **template** that uses them; when the state changes, Vue works out what to update.

```text
state (count = 3)  ──►  template ("Clicked {{ count }} times")  ──►  DOM
        ▲                                                            │
        └──────────────── user clicks the button ◄───────────────────┘
```

## Creating a project

```bash
npm create vue@latest my-app     # answer the prompts: TypeScript, Router, Pinia, Vitest…
cd my-app
npm install
npm run dev                      # development server with hot reload
```

You need **Node.js** installed. `npm run build` creates the production files in `dist/`.

## Project structure

```text
my-app/
  index.html          the single HTML page; loads src/main.ts
  src/
    main.ts           creates the app and mounts it
    App.vue           the root component
    components/       reusable components
    views/            one component per page (with Vue Router)
    stores/           Pinia stores
  vite.config.ts      build tool settings
  package.json        dependencies and scripts
```

[Folder Structure](/notes/vue/folder-structure) explains what each folder is for and where new code goes as the app grows.

## A Single-File Component (SFC)

```vue
<script setup lang="ts">
import { ref } from 'vue'
const count = ref(0)
</script>

<template>
  <button @click="count++">Clicked {{ count }} times</button>
</template>

<style scoped>
button { font-weight: bold; }
</style>
```

- `<script setup>` — component logic (Composition API). Everything declared is usable in the template.
- `<template>` — HTML with Vue syntax.
- `<style scoped>` — CSS that only applies to this component.

## Creating an app

```ts
// main.ts
import { createApp } from 'vue'
import App from './App.vue'
import router from './router'

createApp(App).use(router).mount('#app')
```

## Tools

- **Vue DevTools** browser extension: inspect components, their props and state, Pinia stores and router.
- An editor with the **Vue (Volar)** extension for highlighting and type checking in `.vue` files.
- The official docs at **vuejs.org** are excellent; use the **Composition API** examples.

## Quick recap

- Vue = declarative templates + reactive state.
- `npm create vue@latest`, then `npm run dev`; `npm run build` makes `dist/`.
- A `.vue` file has `<script setup>`, `<template>` and `<style scoped>`.
- `createApp(App).mount('#app')` starts it; install the Vue DevTools extension.
