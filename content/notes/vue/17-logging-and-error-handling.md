# Logging & Error Handling

> **Remember:** Errors in a front end happen on **your users' devices**, where you can't see the console. Catch them with **`app.config.errorHandler`**, `onErrorCaptured` and the browser's `unhandledrejection` event, show the user a **friendly message**, and send the details to an **error-tracking service** such as Sentry. Keep `console.log` for development, and never log tokens or personal data.

## Why front-end logging is different

On a server, logs go to a file or a log service you control. In a browser, `console.log` writes to the **user's** DevTools, which nobody reads. If a button crashes for one customer on an old phone, you'll never know unless the app **reports** it.

So front-end logging has two jobs:

1. **During development:** helpful `console` messages and Vue's warnings.
2. **In production:** catch every error, tell the user something useful, and **send** the error to a service you can search.

## Vue's global error handler

`app.config.errorHandler` receives any error thrown in a component's render, setup, lifecycle hooks, watchers or event handlers.

```ts
// src/main.ts
const app = createApp(App)

app.config.errorHandler = (err, instance, info) => {
  // info says where it happened, e.g. "setup function" or "component event handler"
  reportError(err, { component: instance?.$options.name, info })
  toast.error('Something went wrong. Please try again.')
}

app.mount('#app')
```

Without a handler, Vue logs the error to the console and carries on. With one, **you** decide what happens.

> **Note:** In development, Vue also shows **warnings** (a missing prop, an unknown component). They're removed from production builds, so fix them while you can see them.

## Errors Vue can't see

Some errors happen outside a component, so `errorHandler` never hears about them:

```ts
// A rejected promise nobody caught (a forgotten await, a fetch in a plain module)
window.addEventListener('unhandledrejection', (event) => {
  reportError(event.reason)
})

// Errors in plain scripts, timers and third-party code
window.addEventListener('error', (event) => {
  reportError(event.error ?? event.message)
})

// A lazy-loaded route chunk that failed to download (often after a new deploy)
router.onError((err, to) => {
  // the wording differs between browsers
  if (/dynamically imported module|Importing a module script failed/.test(err.message)) {
    window.location.assign(to.fullPath)   // reload to get the new files
  }
})
```

## Error boundaries with `onErrorCaptured`

`onErrorCaptured` lets a **parent** component catch errors from the components inside it, so one broken widget doesn't take down the whole page.

```vue
<!-- ErrorBoundary.vue -->
<script setup lang="ts">
import { onErrorCaptured, ref } from 'vue'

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

## Handling API errors

Most real-world errors are failed requests. Handle them **where they happen**, so you can show the right message:

```ts
try {
  await saveProfile(form)
  toast.success('Saved')
} catch (e) {
  if (e instanceof ApiError && e.status === 400) {
    fieldErrors.value = e.errors          // show next to the fields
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
| 404 | Sometimes | "Not found" page |
| 409 conflict | No | Reload and try again |
| 5xx or network failure | **Yes** | Friendly "try again" message |
| A bug in your code (`TypeError`) | **Yes** | Friendly message |

> **Tip:** Show users a short, calm message, not `TypeError: Cannot read properties of undefined`. Keep the technical detail for your error report.

## A tiny logger

Wrap `console` so debug messages disappear in production and errors are always reported:

```ts
// src/lib/logger.ts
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

Then write `logger.debug('Basket loaded', basket)` instead of `console.log`. Linters can flag leftover `console.log` calls with ESLint's `no-console` rule.

## Error tracking services

A service such as **Sentry** (or Bugsnag, Datadog, Application Insights) collects errors from every user's browser, groups identical ones, and shows the stack trace, browser, page and the steps before the error.

```ts
// src/main.ts
import * as Sentry from '@sentry/vue'

Sentry.init({
  app,
  dsn: import.meta.env.VITE_SENTRY_DSN,     // a public DSN is fine in the front end
  environment: import.meta.env.MODE,
  release: import.meta.env.VITE_APP_VERSION,
  tracesSampleRate: 0.1,                    // performance tracing for 10% of visits
})
```

The Sentry Vue SDK hooks into `app.config.errorHandler` and the window events for you.

**Source maps** turn the minified stack trace (`a.js:1:20345`) back into your real file and line. Upload them to the service as part of the build, but don't serve them publicly if you'd rather keep your source private.

## What not to log

The same rules as on the server (see [Logging](/notes/dotnet-api/logging) in .NET):

- **No tokens, passwords or full card numbers**, not even in `console.log` during development (it's easy to forget one).
- **No unnecessary personal data.** Send a user **ID** with an error report, not their name, email and address. Most error trackers can scrub fields such as `password` automatically.
- **Mind the URL.** Query strings end up in error reports; don't put tokens in them.

## Quick recap

- Use `app.config.errorHandler` for component errors, plus `unhandledrejection` and `error` window events and `router.onError` for the rest.
- `onErrorCaptured` + `return false` builds an error boundary around part of the page.
- Handle expected API errors (400, 401, 409) where they happen; report unexpected ones.
- Friendly messages for users; details for your error tracker (Sentry) with source maps.
- Debug logging only in development; never log tokens or personal data.
