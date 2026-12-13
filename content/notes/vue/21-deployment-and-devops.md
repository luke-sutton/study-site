# Deployment & DevOps

> **Remember:** `npm run build` turns a Vue app into **static files** (`dist/`) that any static host or CDN can serve. Configure **environment variables at build time**, add an **SPA fallback** to `index.html` for history-mode routing, and run type-checks, tests and the build in **CI** on every push.

## Building

```bash
npm run build        # vue-tsc type-check + vite build → dist/
npm run preview      # serve dist/ locally to check the production build
```

What `vite build` does: bundles and **tree-shakes** modules, minifies JS/CSS, **code-splits** lazy routes, and adds **content hashes** to filenames (`index-3f9a1c.js`) so they can be cached forever.

## Environment variables

```text
.env                  # all modes
.env.development      # npm run dev
.env.production       # npm run build
.env.local            # local overrides — gitignored
```

```bash
VITE_API_URL=https://api.example.com
```

```ts
const apiUrl = import.meta.env.VITE_API_URL
import.meta.env.MODE        // 'development' | 'production'
import.meta.env.DEV         // boolean
```

- Only variables prefixed with **`VITE_`** reach the browser — and they're **baked into the build** and **public**.
- Values are fixed at **build time**: to change the API URL, rebuild (or load a `config.json` at runtime). See [Environment Variables & Configuration](/notes/vue/environment-variables-and-configuration).

## SPA routing on the server

With `createWebHistory`, refreshing `/users/5` asks the server for that path. The host must serve `index.html` for any unknown path:

| Host | Fallback config |
|---|---|
| **Netlify** | `public/_redirects`: `/*  /index.html  200` (or `netlify.toml`) |
| **Vercel** | `vercel.json` rewrites |
| **Azure Static Web Apps** | `staticwebapp.config.json` → `navigationFallback` |
| **Nginx** | `try_files $uri $uri/ /index.html;` |
| **IIS** | URL Rewrite rule to `/index.html` |

(This study site uses the Netlify `_redirects` approach.)

## Hosting options

| Option | Good for |
|---|---|
| **Netlify / Vercel / Cloudflare Pages** | Easiest: connect a repo, automatic builds, preview deploys for PRs, global CDN |
| **Azure Static Web Apps** | Static front end + Azure Functions API, built-in auth |
| **AWS S3 + CloudFront** | Static hosting on AWS |
| **Served by your ASP.NET Core app** | Copy `dist/` into `wwwroot` and use `MapFallbackToFile("index.html")` — one deployment, same origin (no CORS) |
| **Docker + Nginx** | Containers on any platform |

### Docker + Nginx

```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
```

```nginx
server {
  listen 80;
  root /usr/share/nginx/html;
  location / { try_files $uri $uri/ /index.html; }
  location /assets/ { add_header Cache-Control "public, max-age=31536000, immutable"; }
}
```

## Caching strategy

- `index.html` — **no long caching** (`Cache-Control: no-cache`) so users get new releases.
- Hashed assets (`/assets/*.js`, `*.css`) — cache for a year with `immutable`; a new build produces new filenames.

Caching **API data** in the app is covered in [Caching Data](/notes/vue/caching-data).

## CI with GitHub Actions

```yaml
# .github/workflows/ci.yml
name: CI
on: [push, pull_request]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci
      - run: npm run lint --if-present
      - run: npx vue-tsc --noEmit
      - run: npx vitest run
      - run: npm run build
      - run: npx playwright install --with-deps && npx playwright test
```

`npm ci` installs exactly what's in `package-lock.json` — faster and reproducible.

Netlify/Vercel can then deploy automatically from `main`, with **preview URLs** for every pull request.

## Performance checks before release

- Lazy-load routes: `component: () => import('./views/Admin.vue')`.
- Inspect bundle size (`rollup-plugin-visualizer`) and remove heavy dependencies.
- Run **Lighthouse** for Core Web Vitals, accessibility and SEO.
- Optimise images (WebP/AVIF, correct sizes).

## Monitoring in production

- **Error tracking**: Sentry (or similar) captures JavaScript errors with source maps.
- Global handler: `app.config.errorHandler = (err, instance, info) => report(err)`. See [Logging & Error Handling](/notes/vue/logging-and-error-handling).
- **Real User Monitoring** for Core Web Vitals; uptime checks on the site.

## Quick recap

- `npm run build` → static `dist/` with hashed, code-split, minified files.
- `VITE_` env vars are build-time and public.
- SPA fallback to `index.html` on every host.
- Netlify/Vercel/Static Web Apps, or serve `dist/` from ASP.NET Core / Nginx.
- CI: `npm ci` → lint → `vue-tsc` → Vitest → build → Playwright.
