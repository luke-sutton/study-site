# Build & Deploy

> **Remember:** `npm run build` turns the app into **static files** in `dist/` that any static host or CDN can serve. Set `VITE_` variables **before** building, add an **SPA fallback** so every path serves `index.html`, cache hashed files for a year but never `index.html`, and run lint, type-check, tests and the build in **CI** on every push.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Make the production files | `npm run build` → `dist/` |
| Check them locally | `npm run preview` |
| Build for staging | `npx vite build --mode staging` (uses `.env.staging`) |
| Make refreshing `/rooms/3` work | An SPA fallback to `index.html` on the host (table below) |
| Deploy to Netlify | Drag `dist/` onto Netlify, or connect the repo; `public/_redirects` for the fallback |
| Serve it from ASP.NET Core | Copy `dist/` into `wwwroot`, `MapFallbackToFile("index.html")` |
| Run it in Docker | Build with Node, serve with Nginx (below) |
| Deploy under a sub-path (`/app/`) | `base: '/app/'` in `vite.config.ts` |
| Set caching headers | Hashed `/assets/*`: 1 year `immutable`; `index.html`: `no-cache` |
| Check every push | A GitHub Actions workflow: `npm ci` → lint → type-check → test → build |
| Check speed and accessibility | Lighthouse in Chrome DevTools |
| Know when it breaks | Error tracking (Sentry) and uptime checks |

## Build the app for production

```bash
npm run build        # vue-tsc type-check + vite build → dist/
npm run preview      # serve dist/ on http://localhost:4173 to check it
```

```text
dist/
  index.html
  favicon.ico                        copied from public/
  assets/
    index-B3fA9c1d.js                your code, minified, with a content hash
    index-Cq81pZ2e.css
    RoomsView-D9e2xK4a.js            a lazy-loaded page, in its own file
```

Everything is static: HTML, JavaScript, CSS and images. There's no Node server in production.

> **Gotcha:** `VITE_` variables are baked in **during the build**. Set them (in `.env.production` or the CI environment) **before** `npm run build`; changing them on the server afterwards does nothing. See [Configuration & Environments](/notes/vue/configuration-and-environments).

## Make page refreshes work on the host

With `createWebHistory`, the URL `/rooms/3` only exists inside the app. If a user refreshes or opens that link, the browser asks the **server** for `/rooms/3`, and a plain static host returns 404. The host must send `index.html` for every path that isn't a real file, and the router then shows the right page:

| Host | Fallback |
|---|---|
| **Netlify** | `public/_redirects`: `/*  /index.html  200` (or the same in `netlify.toml`) |
| **Vercel** | `vercel.json`: `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }` |
| **Cloudflare Pages** | Works automatically when there's no `404.html` |
| **Azure Static Web Apps** | `staticwebapp.config.json`: `"navigationFallback": { "rewrite": "/index.html" }` |
| **Nginx** | `try_files $uri $uri/ /index.html;` |
| **IIS** | A URL Rewrite rule to `/index.html` |
| **ASP.NET Core** | `app.MapFallbackToFile("index.html")` |

Files in `public/` are copied to `dist/` as they are, so `public/_redirects` ends up at `dist/_redirects` where Netlify looks for it.

## Deploy to Netlify

1. Add `public/_redirects` with `/*  /index.html  200`.
2. Either:
   - **Drag and drop:** run `npm run build` and drag the `dist/` folder onto the **Deploys** tab of your Netlify site, or
   - **Connect the repository:** build command `npm run build`, publish directory `dist`. Every push to `main` deploys, and every pull request gets a **preview URL**.
3. Set `VITE_` variables under **Site configuration → Environment variables** (for repository builds).

Vercel, Cloudflare Pages and Azure Static Web Apps work the same way: point them at the repo, give the build command and `dist`.

## Serve the app from ASP.NET Core

Serving the app from your API means one deployment and one origin, so there's no CORS to configure:

```csharp
// Program.cs (after building, copy dist/ into the API's wwwroot/)
app.UseDefaultFiles();
app.UseStaticFiles();
app.MapControllers();                    // or your Minimal API endpoints under /api
app.MapFallbackToFile("index.html");     // SPA fallback: anything else gets the app
```

## Run it in Docker with Nginx

A **multi-stage** build uses Node to build the app and a small Nginx image to serve it:

```dockerfile
# Dockerfile
FROM node:24-alpine AS build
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
# nginx.conf
server {
  listen 80;
  root /usr/share/nginx/html;

  location / {
    try_files $uri $uri/ /index.html;          # SPA fallback
    add_header Cache-Control "no-cache";
  }

  location /assets/ {
    add_header Cache-Control "public, max-age=31536000, immutable";
  }
}
```

The final image holds only Nginx and the built files, not Node or your source.

## Deploy under a sub-path

If the app lives at `https://example.com/roombook/` rather than the root, tell Vite so links to assets and the router's URLs include it:

```ts
// vite.config.ts
export default defineConfig({
  base: '/roombook/',
  plugins: [vue()],
})
```

The template's router already uses `createWebHistory(import.meta.env.BASE_URL)`, which picks this up.

## Set caching headers

- **Hashed files** (`/assets/*.js`, `*.css`): cache for a year with `Cache-Control: public, max-age=31536000, immutable`. A new build produces new file names, so users never get stale code.
- **`index.html`**: `Cache-Control: no-cache`, so the browser checks for a new version every time and users get new releases straight away.

```text
# public/_headers (Netlify)
/assets/*
  Cache-Control: public, max-age=31536000, immutable
```

Caching **API data** inside the app is covered in [Caching & Performance](/notes/vue/caching-and-performance).

## Run checks on every push

A **CI** workflow catches problems before they're deployed:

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
        with: { node-version: 24, cache: npm }
      - run: npm ci
      - run: npm run lint --if-present
      - run: npm run type-check
      - run: npx vitest run
      - run: npm run build
      - run: npx playwright install --with-deps && npx playwright test
```

`npm ci` installs exactly what's in `package-lock.json`: faster than `npm install` and the same every time. Netlify or Vercel can then deploy `main` automatically.

## Check performance before release

- Run **Lighthouse** (Chrome DevTools → Lighthouse) for load speed, Core Web Vitals, accessibility and SEO.
- Lazy-load routes and heavy components, and check the bundle with `rollup-plugin-visualizer` ([Caching & Performance](/notes/vue/caching-and-performance#load-pages-and-heavy-components-only-when-needed)).
- Optimise images: WebP or AVIF, at the size they're shown.

## Monitor the app after release

- **Error tracking** (Sentry or similar) with source maps: see [Errors & Logging](/notes/vue/errors-and-logging#send-errors-to-an-error-tracking-service).
- **Real user monitoring** of Core Web Vitals, if your error tracker or analytics offers it.
- An **uptime check** that loads the site every few minutes and alerts you if it fails.

## How it works

### What `vite build` does

- **Bundles** your modules and their imports into a few files, and **tree-shakes** them: code that's never imported is left out.
- **Minifies** JavaScript and CSS.
- **Code-splits**: each lazy-loaded route or `defineAsyncComponent` becomes its own file, downloaded when needed.
- Adds **content hashes** to file names (`index-B3fA9c1d.js`), which change only when the content does, so they can be cached for ever.
- Copies `public/` into `dist/` unchanged.

### Hosting options

| Option | Good for |
|---|---|
| **Netlify / Vercel / Cloudflare Pages** | The easiest: connect a repo, automatic builds, preview URLs for pull requests, a global CDN |
| **Azure Static Web Apps** | A static front end plus Azure Functions, with built-in sign-in |
| **AWS S3 + CloudFront** | Static hosting on AWS |
| **Your ASP.NET Core app** | One deployment, same origin as the API (no CORS) |
| **Docker + Nginx** | Containers on any platform |

## Quick recap

- `npm run build` → static `dist/` with hashed, code-split, minified files; `npm run preview` to check it.
- `VITE_` variables are fixed at build time; set them first.
- Every host needs an SPA fallback to `index.html` (`_redirects` on Netlify, `try_files` on Nginx, `MapFallbackToFile` in ASP.NET Core).
- `base` in `vite.config.ts` for a sub-path.
- Cache `/assets/*` for a year (`immutable`), never `index.html`.
- CI: `npm ci` → lint → type-check → Vitest → build → Playwright; then monitor errors and uptime.
