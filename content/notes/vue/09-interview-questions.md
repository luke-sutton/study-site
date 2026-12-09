# Interview Questions

> **Remember:** Vue interviews focus on the **reactivity system**, **component communication**, **Composition vs Options API**, and **performance**.

### How does Vue's reactivity work?
Vue 3 wraps state in JavaScript **Proxies**. When an effect (render, computed, watcher) reads a property, Vue tracks it; when the property changes, Vue re-runs those effects. Updates are **batched** per tick. → [Reactivity](/notes/vue/reactivity)

### `ref` vs `reactive`?
`ref` works with any value and uses `.value` in script; `reactive` only works with objects and loses reactivity if you destructure it or replace the whole object. The docs recommend `ref` as the default.

### `computed` vs `watch`?
`computed` derives a **cached** value from other state with no side effects. `watch` runs **side effects** (API calls, logging) when state changes.

### `v-if` vs `v-show`?
`v-if` adds/removes elements from the DOM (cheap when false, expensive to toggle). `v-show` toggles CSS `display` (always rendered, cheap to toggle). → [Basics & Templates](/notes/vue/basics-and-templates)

### Why does `v-for` need a `key`?
So Vue can track each item's identity and reuse DOM elements correctly when the list changes. Use a stable unique id, not the index.

### How do components communicate?
**Props down, events up**: parents pass props; children `emit` events. `v-model` combines both. For deep trees use `provide`/`inject`; for app-wide state use **Pinia**. → [Components](/notes/vue/components)

### What are slots?
Placeholders for parent-provided template content. Named slots target specific areas; scoped slots pass data back from the child to the slot content.

### Composition API vs Options API?
Options API organises code by option type (`data`, `methods`); Composition API organises it by **feature** and reuses logic with **composables**, with better TypeScript support. Both are supported.

### What is a composable?
A function (named `useX`) that uses Composition API features to package reusable stateful logic, replacing mixins.

### Which lifecycle hook do you use to fetch data or access the DOM?
`onMounted` for DOM access (template refs). Data can be fetched in `setup` or `onMounted`; clean up timers and listeners in `onUnmounted`.

### What is `nextTick`?
A function that waits until Vue has applied pending DOM updates — useful when you need to measure or focus an element after changing state.

### How does Vue Router handle navigation?
Routes map paths to components rendered in `<RouterView>`. `useRoute` reads the current location; `useRouter` navigates. Guards like `beforeEach` handle auth. History mode needs a server fallback to `index.html`. → [Router, Pinia & Tooling](/notes/vue/router-pinia-and-tooling)

### How would you improve performance in a Vue app?
Lazy-load routes, use `computed` over methods, `v-once`/`v-memo` for static or expensive parts, `shallowRef` for large objects, virtualise long lists, and keep state local unless it must be shared.

### How do you test Vue components?
Vitest as the runner; Vue Test Utils (`mount`, `trigger`, `emitted`) or Testing Library (`getByRole`) to render components and interact like a user; `createTestingPinia` and `vi.mock` for dependencies; Playwright for end-to-end journeys. → [Testing](/notes/vue/testing)

### How do you handle API calls in a Vue app?
Keep requests in an API module, expose them through composables (or TanStack Query) that track `data`, `loading` and `error`, cancel stale requests with `AbortController`, and design loading, error, empty and success states. → [APIs & Real-time](/notes/vue/apis-and-real-time)

### How would you add real-time updates?
Server-Sent Events for one-way pushes, WebSockets or SignalR for two-way communication — opened in `onMounted` and closed in `onUnmounted`.

### Where should a SPA store authentication tokens?
Ideally not in JavaScript at all: use `HttpOnly` cookies or a Backend-for-Frontend. If tokens must live in the SPA, keep them in memory and use OIDC with PKCE — avoid `localStorage`, which any XSS can read. → [Security & Authentication](/notes/vue/security-and-authentication)

### Do route guards secure an app?
No — they only control what users see. The API must check authentication and permissions on every request.

### Is `v-html` safe?
Only with trusted or sanitised HTML (e.g. DOMPurify). `{{ }}` interpolation is escaped automatically.

### How do you deploy a Vue app?
`npm run build` produces static files in `dist/`; host them on Netlify/Vercel/Static Web Apps, Nginx or ASP.NET Core, with an SPA fallback to `index.html`. `VITE_` env vars are set at build time and are public. CI runs type-checks, tests and the build. → [Deployment & DevOps](/notes/vue/deployment-and-devops)

## Quick recap

- Proxies, tracking and batching; `ref` vs `reactive`; `computed` vs `watch`.
- Props down, events up; slots; provide/inject; Pinia.
- Composition API + composables; lifecycle hooks; `nextTick`.
- Vitest + Vue Test Utils; API composables with loading/error; SSE/SignalR.
- Tokens in HttpOnly cookies or memory; guards are UX; sanitise `v-html`; static deployment with SPA fallback.
