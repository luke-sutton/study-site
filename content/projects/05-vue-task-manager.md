---
level: 2
time: 2 weekends
stack: Vue 3, TypeScript, Pinia, Vue Router, Vitest
summary: A typed Vue task manager with projects, filters, routing, a Pinia store and component tests.
---
# Vue Task Manager

> **Remember:** This project is about **structuring a front-end app**: components that do one job, state in a **Pinia store**, URLs that reflect what's on screen, and **tests** that prove it works.

## Overview

A task manager with multiple projects. Users add tasks with due dates and priorities, filter and sort them, drag to reorder, and see an overview of what's due. Data is saved in `localStorage` (a real API comes in the next project).

**User stories**

- As a user, I can create projects and add tasks to them.
- As a user, I can mark tasks complete, edit them and delete them.
- As a user, I can filter tasks (all / active / done / overdue) and the filter is in the URL so I can share or bookmark it.
- As a user, my tasks are still there after a reload.

## What you'll learn

- Components, props, emits and `v-model` — [Components](/notes/vue/components)
- Reactivity, `computed` and `watch` — [Reactivity](/notes/vue/reactivity)
- Pinia and Vue Router — [Router, Pinia & Tooling](/notes/vue/router-pinia-and-tooling)
- Typing your code — [Interfaces & Type Aliases](/notes/typescript/interfaces-and-type-aliases)
- Component and store tests — [Testing](/notes/vue/testing)

## Core features

- [ ] Create, rename and delete projects
- [ ] Add, edit, complete and delete tasks (title, due date, priority)
- [ ] Filter (all / active / completed / overdue) via the URL query string
- [ ] Sort by due date or priority
- [ ] Counts per project in a sidebar
- [ ] Persist to `localStorage`
- [ ] Empty states and form validation
- [ ] Unit tests for the store and component tests for the task item and form

## Step-by-step plan

### Step 1 — Scaffold

```bash
npm create vue@latest task-manager   # choose TypeScript, Router, Pinia, Vitest, ESLint
cd task-manager && npm install && npm run dev
```

### Step 2 — Define types

```ts
export type Priority = 'low' | 'medium' | 'high'
export interface Task {
  id: string
  projectId: string
  title: string
  dueDate?: string          // ISO date
  priority: Priority
  done: boolean
  createdAt: string
}
export interface Project { id: string; name: string }
```

### Step 3 — Build the store

A setup-style Pinia store with `projects` and `tasks` refs, getters (`tasksForProject`, `overdueCount`) and actions (`addTask`, `toggleTask`, `deleteProject`…). Persist with a `watch(..., { deep: true })` that writes to `localStorage`.

### Step 4 — Routes

```text
/                        → redirect to the first project
/projects/:projectId     → task list (filter in ?filter=active&sort=due)
/:pathMatch(.*)*         → not found
```

Read the filter with `useRoute().query` and change it with `router.replace({ query: { ...route.query, filter } })`.

### Step 5 — Components

`ProjectSidebar`, `TaskList`, `TaskItem` (props in, `toggle`/`delete` events out), `TaskForm` (uses `defineModel` or emits `submit`), `FilterBar`. Keep components small; keep logic in the store or composables.

### Step 6 — Tests

- Store: add a task, toggle it, check `overdueCount`.
- `TaskItem`: renders the title, emits `toggle` when the checkbox changes.
- `TaskForm`: shows a validation error when the title is empty.

### Step 7 — Deploy

`npm run build` and deploy `dist/` to Netlify with an SPA fallback.

## Tips & gotchas

> **Tip:** Derive, don't duplicate. "Overdue count" and "filtered tasks" should be `computed` values, not extra state you have to keep in sync.

> **Gotcha:** Don't use the array index as the `:key` in `v-for` — reordering or deleting tasks will confuse Vue's DOM updates. Use `task.id`.

- Dates: store ISO strings, compare with `new Date()`; beware time zones when checking "due today".
- Keep `localStorage` logic in one place (the store) so swapping to an API later is easy.

## Stretch goals

- Drag-and-drop reordering.
- Keyboard shortcuts and an "undo delete" toast (Command pattern!).
- Dark mode with CSS custom properties.
- An end-to-end test with Playwright.

## Show it off

- Talking points: why Pinia, URL-driven filters, derived state with `computed`, typed models, what you tested and why.
