# Configuration & Environments

> **Remember:** Vite reads `.env` files and exposes variables that start with **`VITE_`** as `import.meta.env.VITE_…`. They're copied into the JavaScript **at build time**, so they're **public** (never put a secret in one) and changing one means rebuilding. Every value is a **string**. Read them once in `src/config.ts`, use a **mode** per environment, or load a runtime `config.json` when one build must run in several places.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Set a value for local development | `.env.development`: `VITE_API_URL=http://localhost:5001` |
| Set a value for production | `.env.production` |
| Keep a value on my machine only | `.env.local` or `.env.development.local` (gitignored) |
| Read it | `import.meta.env.VITE_API_URL` |
| Know if I'm in dev or prod | `import.meta.env.DEV` / `PROD` / `MODE` |
| Get autocomplete and types | Declare `ImportMetaEnv` in `env.d.ts` |
| Read settings in one place | `src/config.ts` that checks and exports them |
| A true/false switch | `import.meta.env.VITE_NEW_CHECKOUT === 'true'` |
| Build for staging | `.env.staging` + `npx vite build --mode staging` |
| Change settings without rebuilding | Load `public/config.json` at start-up |
| Use a variable in `vite.config.ts` | `loadEnv(mode, process.cwd())` |
| Use a secret key | You can't in the browser: call your own API, which keeps the secret |

## Add settings for each environment

Create `.env` files in the project root (next to `package.json`):

```bash
# .env.development  (used by npm run dev)
VITE_API_URL=http://localhost:5001
VITE_NEW_CHECKOUT=true

# .env.production   (used by npm run build)
VITE_API_URL=https://api.roombook.example
VITE_NEW_CHECKOUT=false
```

Which files Vite loads:

| File | Used | Commit it? |
|---|---|---|
| `.env` | Every mode | Yes |
| `.env.local` | Every mode, your machine only | No (gitignored) |
| `.env.development` | `npm run dev` | Yes |
| `.env.production` | `npm run build` | Yes |
| `.env.staging` | `vite build --mode staging` | Yes |
| `.env.[mode].local` | One mode, your machine only | No |

More specific files win: `.env.production.local` beats `.env.production`, which beats `.env`. A variable that's already set in the shell (for example in CI) beats them all.

> **Tip:** If a value you've just changed doesn't show up, restart `npm run dev` and reload the page.

## Read a setting in code

```ts
const apiUrl = import.meta.env.VITE_API_URL   // "http://localhost:5001" in dev

import.meta.env.MODE       // "development", "production", "staging"…
import.meta.env.DEV        // true when running the dev server
import.meta.env.PROD       // true in a production build
import.meta.env.BASE_URL   // the base path the app is served from ("/")
```

Only variables starting with **`VITE_`** are exposed. `DATABASE_PASSWORD` in a `.env` file is **not** visible to your code, which protects you from leaking server variables by accident.

> **Gotcha:** Every value is a **string**. `VITE_NEW_CHECKOUT=false` gives `"false"`, and `"false"` is **truthy**. Compare explicitly: `import.meta.env.VITE_NEW_CHECKOUT === 'true'`. Numbers need `Number(…)`.

## Add types for your settings

Declare your variables once so TypeScript autocompletes them and catches typos. The template creates `env.d.ts`; add to it:

```ts
// env.d.ts
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_URL: string
  readonly VITE_NEW_CHECKOUT?: 'true' | 'false'
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
```

## Keep all settings in one file

Read the variables in **one module** and export typed, checked values. The rest of the app imports from there, never from `import.meta.env` directly:

```ts
// src/config.ts
function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable ${name}`)
  return value
}

export const config = {
  apiUrl: required('VITE_API_URL', import.meta.env.VITE_API_URL),
  newCheckout: import.meta.env.VITE_NEW_CHECKOUT === 'true',
}
```

```ts
// src/api/client.ts
import { config } from '@/config'

const res = await fetch(`${config.apiUrl}/api/rooms`)
```

A missing variable now fails **loudly on start-up** instead of producing requests to `undefined/api/rooms`.

## Turn a feature on or off

A **feature flag** lets you ship code that's switched off in production, or on only in staging:

```vue
<script setup lang="ts">
import { config } from '@/config'
import NewCheckout from '@/components/NewCheckout.vue'
import OldCheckout from '@/components/OldCheckout.vue'
</script>

<template>
  <NewCheckout v-if="config.newCheckout" />
  <OldCheckout v-else />
</template>
```

Build-time flags are fixed per build. To switch features for some users only, or without redeploying, use a feature-flag service or a setting from your API.

## Build for another environment

A **mode** is a name that chooses which `.env.[mode]` file is used. `dev` uses `development` and `build` uses `production` by default; pass `--mode` for others:

```bash
npm run build                     # .env.production
npx vite build --mode staging     # .env.staging
```

```json
// package.json
"scripts": {
  "build:staging": "vite build --mode staging"
}
```

## Change settings without rebuilding

Some teams want **one** `dist/` folder that's promoted from staging to production unchanged. Then the settings can't be baked in; load them when the app starts instead:

```json
// public/config.json  (replaced per environment by the deployment)
{ "apiUrl": "https://api.roombook.example", "newCheckout": false }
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

## Use settings in `vite.config.ts`

`import.meta.env` isn't available in the config file itself. Use **`loadEnv`** there, for example to point the dev proxy at your API:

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

## How it works

### Build time, not run time

When you run `npm run build`, Vite **replaces** `import.meta.env.VITE_API_URL` with the actual text, for example `"https://api.roombook.example"`, inside the bundled JavaScript. Two consequences:

1. **Changing a value means rebuilding.** Editing `.env.production` on the server does nothing; the old value is already inside `dist/assets/index-3f9a.js`.
2. **Each environment needs its own build**, or a runtime `config.json`.

A front end runs in the **user's browser**, so everything you give it can be read by anyone who opens DevTools.

### Secrets don't belong in the front end

> **Warning:** Anything in a `VITE_` variable ends up in a file that every visitor downloads. **Never** put API secret keys, database passwords or private tokens there.

| Fine in a `VITE_` variable | Never in the front end |
|---|---|
| The API's base URL | A secret API key (Stripe secret key, OpenAI key) |
| A **publishable** key (Stripe `pk_…`, a Maps key restricted by domain) | Database connection strings |
| An analytics ID or Sentry DSN | Signing keys, OAuth client secrets |
| Feature switches | Anything you'd be upset to see on a public forum |

If the front end needs something done with a secret, **call your own back end**, which keeps the secret and makes the request for it (see [Secrets & Configuration](/notes/security/secrets-and-configuration)).

## Quick recap

- `.env`, `.env.[mode]` and `.local` files; only `VITE_` variables reach your code via `import.meta.env`.
- Values are **strings**: compare booleans with `=== 'true'`, convert numbers.
- Type them in `env.d.ts` and read them in one `config.ts` that checks required values.
- `--mode staging` picks `.env.staging`; `loadEnv` in `vite.config.ts`.
- They're replaced at **build time**: rebuild to change them, or load a runtime `config.json`.
- Everything in the bundle is public. Secrets stay on the server.
