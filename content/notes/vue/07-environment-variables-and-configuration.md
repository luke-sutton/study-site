# Environment Variables & Configuration

> **Remember:** Vite reads `.env` files and exposes variables that start with **`VITE_`** as `import.meta.env.VITE_…`. They're copied into the JavaScript **at build time**, so they're **public**: never put a secret in one. Use a **mode** (`--mode staging`) per environment, or load a **runtime `config.json`** when one build must run in several places.

## Why a front end needs configuration

The same Vue app talks to `http://localhost:5001` on your laptop, a staging API in testing, and the real API in production. It might also need a public analytics ID or a feature switch. Those values shouldn't be typed into components; they belong in **configuration**.

The big difference from a server: a front end runs in the **user's browser**. Everything you give it can be read by anyone who opens DevTools.

## `.env` files

Vite loads these files from the project root:

```text
.env                    # every mode
.env.local              # every mode, your machine only (gitignored)
.env.development        # npm run dev
.env.production         # npm run build
.env.staging            # vite build --mode staging
.env.[mode].local       # one mode, your machine only (gitignored)
```

More specific files win: `.env.production.local` beats `.env.production`, which beats `.env`. A variable that's already set in the shell (for example in CI) beats them all.

```bash
# .env.development
VITE_API_URL=http://localhost:5001
VITE_FEATURE_NEW_CHECKOUT=true

# .env.production
VITE_API_URL=https://api.example.com
VITE_FEATURE_NEW_CHECKOUT=false
```

## Reading variables in code

```ts
const apiUrl = import.meta.env.VITE_API_URL   // "http://localhost:5001" in dev

import.meta.env.MODE   // "development", "production", "staging"…
import.meta.env.DEV    // true when running the dev server
import.meta.env.PROD   // true in a production build
import.meta.env.BASE_URL
```

Only variables starting with **`VITE_`** are exposed. `DATABASE_PASSWORD` in a `.env` file is **not** visible to your code, which protects you from leaking server variables by accident.

> **Gotcha:** Every value is a **string**. `VITE_FEATURE_NEW_CHECKOUT=false` gives `"false"`, and `"false"` is **truthy**. Compare explicitly: `import.meta.env.VITE_FEATURE_NEW_CHECKOUT === 'true'`.

### Types for your variables

Declare them once so TypeScript autocompletes them and catches typos:

```ts
// src/env.d.ts
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string
  readonly VITE_FEATURE_NEW_CHECKOUT?: 'true' | 'false'
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
```

### One place for config

Read the variables in **one module** and export typed, checked values. The rest of the app imports from there.

```ts
// src/config.ts
function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable ${name}`)
  return value
}

export const config = {
  apiUrl: required('VITE_API_URL', import.meta.env.VITE_API_URL),
  newCheckout: import.meta.env.VITE_FEATURE_NEW_CHECKOUT === 'true',
}
```

A missing variable now fails **loudly on start-up** instead of producing requests to `undefined/api/todos`.

## Build time, not run time

When you run `npm run build`, Vite **replaces** `import.meta.env.VITE_API_URL` with the actual text, for example `"https://api.example.com"`, inside the bundled JavaScript. Two consequences:

1. **Changing a value means rebuilding.** Editing `.env.production` on the server does nothing; the old value is already inside `dist/assets/index-3f9a.js`.
2. **Each environment needs its own build**, or a runtime config (below).

```bash
npm run build                    # uses .env.production
npx vite build --mode staging    # uses .env.staging
```

## Secrets don't belong in the front end

> **Warning:** Anything in a `VITE_` variable ends up in a file that every visitor downloads. **Never** put API secret keys, database passwords or private tokens there.

| Fine in a `VITE_` variable | Never in the front end |
|---|---|
| The API's base URL | A secret API key (Stripe secret key, OpenAI key) |
| A **publishable** key (Stripe `pk_…`, Google Maps key restricted by domain) | Database connection strings |
| An analytics or Sentry DSN | Signing keys, client secrets for OAuth |
| Feature switches | Anything you'd be upset to see on a public forum |

If the front end needs to use a secret, **call your own back end**, which keeps the secret and makes the request for it (see [Secrets & Configuration](/notes/security/secrets-and-configuration)).

## Runtime configuration: build once, deploy anywhere

Some teams want **one** `dist/` folder that's promoted from staging to production unchanged. Then the settings can't be baked in; load them when the app starts instead:

```json
// public/config.json  (replaced per environment by the deployment)
{ "apiUrl": "https://api.example.com", "newCheckout": false }
```

```ts
// src/main.ts
import { createApp } from 'vue'
import App from './App.vue'

interface AppConfig {
  apiUrl: string
  newCheckout: boolean
}

const res = await fetch('/config.json', { cache: 'no-store' })
const config: AppConfig = await res.json()

createApp(App).provide('config', config).mount('#app')
```

Each environment's server (or container start-up script) writes its own `config.json`. The trade-off is one extra request before the app appears.

## Configuration in `vite.config.ts`

`import.meta.env` isn't available in the config file itself. Use `loadEnv` there, for example to set the dev proxy target:

```ts
// vite.config.ts
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd())   // only VITE_ variables by default
  return {
    plugins: [vue()],
    server: { proxy: { '/api': env.VITE_API_URL } },
  }
})
```

## Quick recap

- `.env`, `.env.[mode]` and `.local` files; only `VITE_` variables reach your code via `import.meta.env`.
- Values are **strings**; compare booleans with `=== 'true'`.
- Type them in `env.d.ts` and read them in one `config.ts` that checks required values.
- They're replaced at **build time**: rebuild to change them, or use a runtime `config.json`.
- Everything in the bundle is public. Secrets stay on the server.
