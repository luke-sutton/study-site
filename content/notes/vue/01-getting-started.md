# Getting Started

> **Remember:** `npm create vue@latest` makes a new app, `npm run dev` runs it and `npm run build` makes the production files in `dist/`. A component is a `.vue` file with `<script setup>`, `<template>` and `<style scoped>`. `main.ts` creates the app, adds plugins with `app.use()` and mounts it on `#app`.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Make a new app | `npm create vue@latest my-app`, then `cd my-app` and `npm install` |
| Run it while I work | `npm run dev` (opens on `http://localhost:5173`, reloads as you save) |
| Make the production files | `npm run build` → `dist/` |
| Check the production build | `npm run preview` |
| Type-check, lint, test | `npm run type-check`, `npm run lint`, `npm run test:unit` |
| Write a component | A `.vue` file: `<script setup lang="ts">`, `<template>`, `<style scoped>` |
| See where the app starts | `src/main.ts`: `createApp(App)` → `app.use(…)` → `app.mount('#app')` |
| Add a library | `npm install <name>`; if it's a Vue plugin, `app.use(plugin)` in `main.ts` |
| Inspect a running app | The **Vue DevTools** browser extension, or the DevTools panel `npm run dev` adds |

## Create a project

You need **Node.js** (an LTS version) installed. Then:

```bash
npm create vue@latest my-app     # asks which features you want
cd my-app
npm install
npm run dev                      # http://localhost:5173
```

The prompts ask which extras to set up. For a typical app, tick:

| Option | What it adds | Explained in |
|---|---|---|
| TypeScript | Types in `.vue` and `.ts` files, `vue-tsc` type-checking | All these notes use it |
| Router | Vue Router: pages with their own URLs | [Pages & Routing](/notes/vue/pages-and-routing) |
| Pinia | Stores for data many pages share | [Pinia Stores](/notes/vue/pinia-stores) |
| Vitest | Unit and component tests | [Testing](/notes/vue/testing) |
| End-to-end testing | Playwright (or Cypress) | [Testing](/notes/vue/testing) |
| ESLint (+ Prettier) | Linting and formatting | Below |

[Folder Structure](/notes/vue/folder-structure) explains every file it creates and which ones are demo code to delete.

## Run, build and preview the app

The template adds these scripts to `package.json`:

| Command | What it does |
|---|---|
| `npm run dev` | Starts the **Vite** dev server with hot reload: saved changes appear without a full refresh |
| `npm run build` | Type-checks with `vue-tsc`, then builds optimised files into `dist/` |
| `npm run preview` | Serves `dist/` locally, so you can check the real build before deploying |
| `npm run type-check` | Just the TypeScript check |
| `npm run lint` | Lints and fixes what it can (oxlint, then ESLint) |
| `npm run test:unit` | Runs Vitest in watch mode |

> **Gotcha:** `npm run dev` doesn't type-check. Your app can run fine in the browser and still fail `npm run build` with type errors, so run `npm run type-check` (or rely on your editor) as you go.

## Set up your editor and browser

- **VS Code** with the **Vue (Official)** extension (it used to be called Volar). It gives highlighting, autocomplete and type errors inside `.vue` files. The template's `.vscode/extensions.json` recommends it, so VS Code offers to install it. JetBrains WebStorm supports Vue out of the box.
- **Vue DevTools**: install the browser extension, or use the panel the template adds to `npm run dev` (press `Alt+Shift+D`, or click the Vue logo at the bottom of the page). It shows the component tree with each component's props and state, Pinia stores, routes and a timeline of events.
- **ESLint** with `eslint-plugin-vue` catches mistakes such as a `v-for` without a `:key`. **Prettier** formats the code.
- The official docs at **vuejs.org**: pick **Composition** in the API switch at the top left, because that's the style these notes use.

## Write your first component

A **Single-File Component** (SFC) keeps a component's logic, HTML and CSS in one `.vue` file:

```vue
<!-- src/components/ClickCounter.vue -->
<script setup lang="ts">
import { ref } from 'vue'

const count = ref(0)
</script>

<template>
  <button @click="count++">Clicked {{ count }} times</button>
</template>

<style scoped>
button {
  font-weight: bold;
}
</style>
```

| Block | What it's for |
|---|---|
| `<script setup lang="ts">` | The component's logic, written with the **Composition API**. Everything declared at the top level (variables, functions, imports) can be used in the template |
| `<template>` | HTML plus Vue syntax: `{{ }}` shows a value, `@click` listens to an event |
| `<style scoped>` | CSS that only applies to this component's elements |

To use it, import it in another component and write it as a tag:

```vue
<!-- src/App.vue -->
<script setup lang="ts">
import ClickCounter from './components/ClickCounter.vue'
</script>

<template>
  <h1>My first Vue app</h1>
  <ClickCounter />
</template>
```

`ref(0)` makes `count` **reactive**: when it changes, Vue updates the button. [State & Reactivity](/notes/vue/state-and-reactivity) explains how.

## See how the app starts

`index.html` has an empty `<div id="app"></div>` and loads `src/main.ts`, which builds the app and puts it in that `div`:

```ts
// src/main.ts (as the template creates it)
import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'

const app = createApp(App)   // App.vue is the root component

app.use(createPinia())       // add plugins…
app.use(router)

app.mount('#app')            // …then show it inside <div id="app">
```

Everything app-wide happens here, before `mount`: plugins, global CSS, a global error handler ([Errors & Logging](/notes/vue/errors-and-logging)).

## Add a library

```bash
npm install dayjs            # a normal library: just import it where you need it
npm install -D @types/xyz    # types or tools you only need while developing
```

Some libraries are **Vue plugins**, such as Pinia, Vue Router or a UI component kit. Those also need registering once in `main.ts`:

```ts
import { createApp } from 'vue'
import PrimeVue from 'primevue/config'
import App from './App.vue'

const app = createApp(App)
app.use(PrimeVue)            // the library's docs tell you what to pass
app.mount('#app')
```

> **Tip:** Check a library supports **Vue 3** before installing it. Many older ones were written for Vue 2 and don't work.

## How it works

Without a framework you find elements and change them by hand (`document.querySelector(…).textContent = …`), which gets messy fast. Vue is **declarative**: you keep **state** in variables and write a **template** that uses them. It's also **reactive**: when the state changes, Vue works out which parts of the page to update.

```text
state (count = 3)  ──►  template ("Clicked {{ count }} times")  ──►  page
        ▲                                                              │
        └──────────────── the user clicks the button ◄─────────────────┘
```

### The tools underneath

- **Vite** is the dev server and build tool. In development it serves files almost instantly and swaps changed modules in place (**hot module replacement**). For production it bundles, minifies and splits the code.
- **create-vue** is the project generator behind `npm create vue@latest`.
- **vue-tsc** type-checks `.vue` files (plain `tsc` can't read them).
- **Vitest** runs tests with the same setup as Vite.
- **Nuxt** is a separate framework built on Vue, for when you need server-side rendering or file-based routing. These notes cover plain Vue.

## Quick recap

- `npm create vue@latest` → `npm install` → `npm run dev`; `npm run build` makes `dist/` and `npm run preview` serves it.
- `npm run dev` doesn't type-check: run `npm run type-check` too.
- Use VS Code with the Vue (Official) extension, plus Vue DevTools in the browser.
- A `.vue` file has `<script setup lang="ts">`, `<template>` and `<style scoped>`; import a component and use it as a tag.
- `main.ts`: `createApp(App)`, `app.use()` for plugins, `app.mount('#app')`.
- Vue is declarative and reactive; Vite builds it.
