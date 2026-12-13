# Tooling & Performance

> **Remember:** Vite builds and serves Vue apps; Vue DevTools, ESLint, Prettier, `vue-tsc` and Vitest keep them healthy. For speed: lazy-load routes, keep big lists virtualised, avoid unnecessary deep reactivity and measure before optimising.

## Tooling

- **Vite** — dev server and build tool (very fast HMR).
- **create-vue** — `npm create vue@latest` scaffolds a project.
- **Vue DevTools** — inspect components, state, Pinia and routes.
- **vue-tsc** — type-check `.vue` files.
- **Vitest** + **Vue Test Utils** — unit/component testing.
- **ESLint** + **Prettier** — lint and format code (`eslint-plugin-vue`).
- **Nuxt** — full-stack framework on top of Vue (SSR, file-based routing).

## Performance tips

- Lazy-load routes with `() => import(...)`.
- `v-once` for static content; `v-memo` for expensive lists.
- `shallowRef` for large objects you replace wholesale.
- Use `computed` over methods in templates.
- Virtualise very long lists.

## Quick recap

- Vite for dev server and builds; `vue-tsc` for type checks; ESLint + Prettier; Vitest for tests.
- Lazy-load routes and heavy components; use `shallowRef` for large data.
- `v-once`/`v-memo` and virtual scrolling for very large lists.
- Measure with Vue DevTools and the browser's Performance tab.
