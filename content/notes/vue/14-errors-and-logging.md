# Errors & Logging

> **Remember:** Front-end errors happen on **your users' devices**, where you can't see the console. Catch them with **`app.config.errorHandler`**, the window `error` and `unhandledrejection` events and `router.onError`; wrap risky parts of a page in an **error boundary** (`onErrorCaptured`); show the user a short, calm message; and send the details to an **error-tracking service** such as Sentry. Never log tokens or personal data.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Catch errors from any component | `app.config.errorHandler = (err, instance, info) => …` in `main.ts` |
| Catch errors outside components | `window.addEventListener('unhandledrejection', …)` and `'error'` |
| Recover when a lazy page fails to download | `router.onError` → reload the page |
| Stop one broken widget breaking the page | An `ErrorBoundary` component with `onErrorCaptured` → `return false` |
| Show the right message for an API error | `try`/`catch` where you call it; check `e.status` (400, 401, 409…) |
| Show a message from anywhere | A toast store or composable |
| Debug logs only in development | A `logger` with `if (import.meta.env.DEV)` |
| Find leftover `console.log`s | ESLint's `no-console` rule |
| See errors from real users | Sentry (`@sentry/vue`) with source maps uploaded |

## Catch every error in one place

**`app.config.errorHandler`** receives any error thrown in a component's setup, render, lifecycle hooks, watchers or event handlers:

```ts
// src/main.ts
import { createApp } from 'vue'
import App from './App.vue'
import { reportError } from './services/reportError'
import { useToast } from './composables/useToast'

const app = createApp(App)

app.config.errorHandler = (err, instance, info) => {
  // info says where it happened, e.g. "setup function" or "component event handler"
  reportError(err, { component: instance?.$options.name, info })
  useToast().error('Something went wrong. Please try again.')
}

app.mount('#app')
```

Without a handler, Vue logs the error to the console and carries on. With one, **you** decide what happens.

> **Note:** In development, Vue also shows **warnings** (a missing prop, an unknown component). They're removed from production builds, so fix them while you can see them.

## Catch errors outside components

Some errors happen outside a component, so `errorHandler` never hears about them:

```ts
// src/main.ts
// A rejected promise nobody caught (a forgotten await, a fetch in a plain module)
window.addEventListener('unhandledrejection', (event) => {
  reportError(event.reason)
})

// Errors in plain scripts, timers and third-party code
window.addEventListener('error', (event) => {
  reportError(event.error ?? event.message)
})
```

## Recover when a lazy-loaded page fails to download

After you deploy a new version, users with the app already open still ask for the **old** page files, which no longer exist. The import fails. Reload to pick up the new release:

```ts
// src/router/index.ts
router.onError((err, to) => {
  // the wording differs between browsers
  if (/dynamically imported module|Importing a module script failed/.test(err.message)) {
    window.location.assign(to.fullPath)   // a full reload gets the new files
  }
})
```

## Stop one broken part from breaking the page

**`onErrorCaptured`** lets a **parent** catch errors from the components inside it, so one broken widget doesn't take down the whole page. An **error boundary** component wraps the risky part:

```vue
<!-- src/components/ErrorBoundary.vue -->
<script setup lang="ts">
import { onErrorCaptured, ref } from 'vue'
import { reportError } from '@/services/reportError'

const failed = ref(false)

onErrorCaptured((err) => {
  failed.value = true
  reportError(err)
  return false   // stop the error going further up (and to app.config.errorHandler)
})
</script>

<template>
  <p v-if="failed" role="alert">This section couldn't load.</p>
  <slot v-else />
</template>
```

```vue
<ErrorBoundary>
  <RecommendationsPanel />
</ErrorBoundary>
```

## Show the right message for API errors

Most real-world errors are failed requests. Handle them **where they happen**, so you can show the right message. With the `ApiError` from [Calling APIs](/notes/vue/calling-apis#put-all-api-calls-in-one-place):

```ts
import { ApiError } from '@/api/client'
import { toFieldErrors } from '@/services/fieldErrors'

try {
  await saveProfile(form)
  toast.success('Saved')
} catch (e) {
  if (e instanceof ApiError && e.status === 400) {
    fieldErrors.value = toFieldErrors(e.body as { errors?: Record<string, string[]> })   // next to the fields
  } else if (e instanceof ApiError && e.status === 409) {
    toast.error('Someone else changed this. Reload and try again.')
  } else {
    reportError(e)
    toast.error("We couldn't save your changes. Please try again.")
  }
}
```

| Error | Report it? | Tell the user |
|---|---|---|
| 400 validation errors | No: it's normal | Which fields to fix |
| 401 / 403 | No | Sign in again / not allowed |
| 404 | Sometimes | A "not found" message or page |
| 409 conflict | No | Reload and try again |
| 5xx or network failure | **Yes** | Friendly "try again" message |
| A bug in your code (`TypeError`) | **Yes** | Friendly message |

> **Tip:** Show users a short, calm message, not `TypeError: Cannot read properties of undefined`. Keep the technical detail for your error report.

## Show a message from anywhere

A **toast** (a short message in a corner) is the usual way to report success or failure. A module-level composable is enough:

```ts
// src/composables/useToast.ts
import { ref } from 'vue'

interface Toast { id: number; text: string; kind: 'success' | 'error' }
const toasts = ref<Toast[]>([])   // shared by every caller

export function useToast() {
  function show(text: string, kind: Toast['kind']) {
    const id = Date.now() + Math.random()
    toasts.value.push({ id, text, kind })
    setTimeout(() => (toasts.value = toasts.value.filter((t) => t.id !== id)), 5000)
  }
  return {
    toasts,
    success: (text: string) => show(text, 'success'),
    error: (text: string) => show(text, 'error'),
  }
}
```

```vue
<!-- src/components/AppToasts.vue, placed once in App.vue -->
<script setup lang="ts">
import { useToast } from '@/composables/useToast'
const { toasts } = useToast()
</script>

<template>
  <Teleport to="body">
    <div class="toasts" role="status" aria-live="polite">
      <p v-for="t in toasts" :key="t.id" :class="t.kind">{{ t.text }}</p>
    </div>
  </Teleport>
</template>
```

`aria-live="polite"` makes screen readers announce new messages.

## Add a logger that's quiet in production

Wrap `console` so debug messages disappear in production and errors are always reported:

```ts
// src/services/logger.ts
import { reportError } from './reportError'

export const logger = {
  debug: (...args: unknown[]) => {
    if (import.meta.env.DEV) console.debug(...args)
  },
  warn: (...args: unknown[]) => console.warn(...args),
  error: (err: unknown, context?: Record<string, unknown>) => {
    console.error(err, context)
    reportError(err, context)
  },
}
```

Then write `logger.debug('Bookings loaded', bookings)` instead of `console.log`. ESLint's `no-console` rule flags leftover `console.log` calls.

## Send errors to an error-tracking service

A service such as **Sentry** (or Bugsnag, Datadog, Application Insights) collects errors from every user's browser, groups identical ones, and shows the stack trace, browser, page and the steps before the error:

```ts
// src/main.ts
import * as Sentry from '@sentry/vue'

Sentry.init({
  app,
  dsn: import.meta.env.VITE_SENTRY_DSN,       // a DSN is public: fine in the front end
  environment: import.meta.env.MODE,
  release: import.meta.env.VITE_APP_VERSION,
  tracesSampleRate: 0.1,                      // performance tracing for 10% of visits
})
```

The Sentry Vue SDK hooks into `app.config.errorHandler` and the window events for you, so `reportError` can just call `Sentry.captureException(err)`.

**Source maps** turn the minified stack trace (`index-3f9a.js:1:20345`) back into your real file and line. Upload them to the service as part of the build, but don't serve them publicly if you'd rather keep your source private.

## How it works

### Why front-end logging is different

On a server, logs go to a file or a log service you control. In a browser, `console.log` writes to the **user's** DevTools, which nobody reads. If a button crashes for one customer on an old phone, you'll never know unless the app **reports** it. So front-end logging has two jobs:

1. **During development:** helpful `console` messages and Vue's warnings.
2. **In production:** catch every error, tell the user something useful, and **send** the error to a service you can search.

### Where each error ends up

```text
error in a component ──► nearest onErrorCaptured (returns false? stop)
                     ──► parent's onErrorCaptured … ──► app.config.errorHandler

rejected promise outside Vue ──► window 'unhandledrejection'
error in plain script/timer  ──► window 'error'
lazy route failed to load    ──► router.onError
```

### What not to log

The same rules as on a server (see [Errors & Logging](/notes/dotnet-api/errors-and-logging) in .NET):

- **No tokens, passwords or full card numbers**, not even in `console.log` during development (it's easy to forget one).
- **No unnecessary personal data.** Send a user **id** with an error report, not their name, email and address. Most error trackers can scrub fields such as `password` automatically.
- **Mind the URL.** Query strings end up in error reports, so don't put tokens in them.

## Quick recap

- `app.config.errorHandler` for component errors; `unhandledrejection` and `error` window events for the rest; `router.onError` to reload after a deploy.
- `onErrorCaptured` + `return false` makes an error boundary around part of the page.
- Handle expected API errors (400, 401, 409) where they happen; report unexpected ones; show calm messages (toasts).
- Debug logging only in development; `no-console` catches leftovers.
- Sentry (or similar) with source maps for real users' errors; never log tokens or personal data.
