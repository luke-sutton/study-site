# Folder Structure

> **Remember:** `npm create vue@latest` gives you `src/` with `views/` (pages), `components/` (reusable UI), `router/`, `stores/` and `assets/`. As the app grows, add `composables/`, `api/` (every HTTP call), `services/` (plain TypeScript rules) and `types/`. Keep tests next to the code they test, and once the app has several features, group feature code into **feature folders**.

## Cheat sheet

| I want to add… | Put it in… |
|---|---|
| A new page (something with its own URL) | `src/views/RoomDetailView.vue`, plus a route in `src/router/index.ts` |
| A piece of UI used on several pages | `src/components/RoomCard.vue` |
| A page layout (header, sidebar, footer) shared by several pages | `src/layouts/DefaultLayout.vue` |
| A piece of UI only one page uses | Next to that page in a feature folder, or `src/components/` named after its parent (`RoomDetailHeader.vue`) |
| State several pages share (the signed-in user, my bookings) | A Pinia store in `src/stores/` |
| Logic with refs or lifecycle hooks that several components reuse | A composable in `src/composables/useSomething.ts` |
| Business rules (calculations, checks, formatting) | Plain functions in `src/services/` |
| Database code | Nowhere in the front end: it calls your API, so put the call in `src/api/` |
| A type used in several files | `src/types/` |
| A setting that changes per environment (the API URL) | `.env.development` / `.env.production`, read once in `src/config.ts` |
| CSS, images or fonts your code imports | `src/assets/` |
| A file that must keep its exact name and URL (`favicon.ico`, `robots.txt`) | `public/` |
| A route guard (must be signed in) | `src/router/index.ts` |
| A global error handler or a plugin | `src/main.ts` |
| A unit or component test | Next to the file it tests: `RoomCard.spec.ts` |
| An end-to-end test | `e2e/` |

## A realistic small app

Here's **RoomBook**, a small meeting-room booking app, built with TypeScript, Vue Router, Pinia and Vitest. Each line says what goes there:

```text
roombook/
  index.html                 the one HTML page; loads src/main.ts
  package.json               dependencies and npm scripts (dev, build, test:unit…)
  vite.config.ts             Vite settings: plugins, the @ alias, the dev proxy
  vitest.config.ts           test settings: environment, which files to skip
  tsconfig.json              TypeScript settings (points at tsconfig.app/node/vitest.json)
  eslint.config.ts           lint rules
  env.d.ts                   types for Vite and import.meta.env
  .env.development           settings for npm run dev (VITE_API_URL…)
  .env.production            settings for npm run build
  public/                    copied to dist/ untouched: favicon.ico, robots.txt
  e2e/                       Playwright end-to-end tests
    bookings.spec.ts
  src/
    main.ts                  creates the app, adds Pinia and the router, mounts it
    App.vue                  the root component: header + <RouterView />
    config.ts                reads import.meta.env once and exports checked values
    assets/                  CSS, images and fonts that Vite bundles
      main.css
      logo.svg
    components/              pieces of UI used on more than one page
      AppHeader.vue
      BaseButton.vue
      RoomCard.vue
      RoomCard.spec.ts       a component test, next to its component
    views/                   one component per route (a "page")
      HomeView.vue
      RoomListView.vue
      RoomDetailView.vue
      NotFoundView.vue
    layouts/                 page frames: header, nav, footer around <RouterView />
      DefaultLayout.vue
      AdminLayout.vue
    router/
      index.ts               the routes and navigation guards
    stores/                  Pinia stores: state that several pages share
      auth.ts
      bookings.ts
    composables/             reusable stateful logic: useSomething() functions
      useFetch.ts
    api/                     every HTTP call lives here
      client.ts              base URL, headers, error handling
      rooms.ts               getRooms(), getRoom(id)…
      bookings.ts            createBooking(), cancelBooking()…
    services/                plain TypeScript rules with no Vue imports
      bookingRules.ts        e.g. do two bookings overlap?
      bookingRules.spec.ts
    types/                   TypeScript types used in several places
      room.ts
      booking.ts
```

You won't need every folder on day one. Start with what the template gives you and add a folder when you have something to put in it.

## What the template creates

`npm create vue@latest` (with TypeScript, Router, Pinia, Vitest and Playwright ticked) creates the top-level files above (all except the `.env` files, which you add yourself), plus:

```text
src/
  main.ts  App.vue
  assets/        base.css, main.css, logo.svg
  components/    HelloWorld.vue, TheWelcome.vue, WelcomeItem.vue, icons/
    __tests__/   HelloWorld.spec.ts
  router/        index.ts (a home route and a lazy-loaded about route)
  stores/        counter.ts (an example store)
  views/         HomeView.vue, AboutView.vue
e2e/             vue.spec.ts
```

The welcome components, `icons/`, the counter store and `AboutView.vue` are **demo code**. Delete them once you've had a look, and keep the folders.

The template also sets up the **`@` alias**, so imports don't need long `../../` paths:

```ts
// vite.config.ts (created for you; tsconfig.app.json has a matching "paths" entry)
resolve: {
  alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
},
```

```ts
import RoomCard from '@/components/RoomCard.vue'   // instead of '../../components/RoomCard.vue'
```

## Business rules and data access

A browser can't safely talk to a database: anyone could read the connection string. So in a Vue app, "data access" means **calling your API**, and all of it goes in `src/api/`. Components and stores call `getRooms()`; they never build URLs or headers themselves.

The real business rules (who can book which room, no overlapping bookings) are enforced on the **server**. The front end repeats a few of them so users get quick feedback. Keep those as plain functions with no Vue imports, so they're easy to test:

```ts
// src/services/bookingRules.ts
export interface TimeSlot {
  start: Date
  end: Date
}

export function overlaps(a: TimeSlot, b: TimeSlot): boolean {
  return a.start < b.end && b.start < a.end
}
```

Some teams call this folder `utils/` or `lib/`; the name matters less than keeping Vue out of it.

## `src/assets/` or `public/`?

| | `src/assets/` | `public/` |
|---|---|---|
| How you use it | `import logo from '@/assets/logo.svg'` or a relative path in CSS | An absolute URL: `/favicon.ico` |
| What Vite does | Bundles it: adds a hash to the name (`photo-R6zpy6Os.png`) so browsers can cache it for a long time, or inlines very small files (under 4 KB) into the code | Copies it into `dist/` unchanged |
| Use for | Almost everything | Files that need a fixed name: favicons, `robots.txt`, a runtime `config.json` |

## Type folders or feature folders?

The template uses **type folders**: every component in `components/`, every store in `stores/`. That's easy to learn and fine for a small app.

As the app grows, one feature ends up spread across six folders, and `components/` holds forty files. **Feature folders** keep everything for one feature together:

```text
src/
  features/
    rooms/
      RoomListView.vue
      RoomDetailView.vue
      RoomCard.vue
      rooms.api.ts
      useRooms.ts
    bookings/
      BookingFormView.vue
      BookingSummary.vue
      bookings.api.ts
      bookings.store.ts
      bookingRules.ts
      bookingRules.spec.ts
  components/          shared UI only: BaseButton, AppHeader
  composables/         shared composables only: useFetch
  api/client.ts        the shared fetch wrapper every feature uses
  router/index.ts      imports the views from each feature
  stores/auth.ts       app-wide state
```

| | Type folders | Feature folders |
|---|---|---|
| Grouped by | What a file **is** (component, store) | What it's **for** (rooms, bookings) |
| Changing a feature | Touches many folders | Mostly one folder |
| Deleting a feature | Hunt for its files | Delete the folder |
| Best for | Small apps, learning | Growing apps, teams |

> **Tip:** These notes recommend starting with the template's type folders. Once you have several features and the folders are getting crowded, move feature code into `src/features/` and keep only genuinely shared pieces in the top-level folders. Features can use shared code, but try not to import another feature's internals.

## Naming conventions

These follow the official Vue style guide and what `create-vue` generates:

| Kind of file | Convention | Example |
|---|---|---|
| Component | PascalCase, at least two words | `RoomCard.vue` (not `Card.vue`) |
| Generic, app-wide component | `Base` or `App` prefix | `BaseButton.vue`, `AppHeader.vue` |
| Component used only once in the app | `The` prefix | `TheSidebar.vue` |
| Child of one parent component | Parent's name first | `RoomList.vue`, `RoomListItem.vue` |
| Page (routed component) | `View` suffix | `RoomDetailView.vue` |
| Composable | `use` + camelCase | `useFetch.ts` exports `useFetch()` |
| Store | Short file name; `use…Store` function | `stores/bookings.ts` exports `useBookingsStore` |
| Other TypeScript module | camelCase | `bookingRules.ts`, `client.ts` |
| Test | Same name + `.spec.ts` (or `.test.ts`) | `RoomCard.spec.ts` |
| URL path | lower-case kebab-case | `/meeting-rooms/:id` |

> **Note:** Vitest finds any file ending in `.spec.ts` or `.test.ts`, wherever it lives. The template puts its example test in a `__tests__/` folder; keeping tests right next to their file works just as well and makes them easy to find.

## Where each part is explained

| Folder or file | Page |
|---|---|
| `views/`, `router/` | [Pages & Routing](/notes/vue/pages-and-routing) |
| `components/` | [Components](/notes/vue/components), [Layouts](/notes/vue/layouts) |
| `stores/` | [Pinia Stores](/notes/vue/pinia-stores) |
| `composables/` | [Composables](/notes/vue/composables) |
| `.env` files, `config.ts` | [Configuration & Environments](/notes/vue/configuration-and-environments) |
| `api/` | [Calling APIs](/notes/vue/calling-apis) |
| `*.spec.ts`, `e2e/` | [Testing](/notes/vue/testing) |
| `public/`, `dist/` | [Build & Deploy](/notes/vue/build-and-deploy) |

## Quick recap

- The template gives you `views/`, `components/`, `router/`, `stores/` and `assets/`; delete its demo files.
- Add `composables/`, `api/`, `services/` and `types/` when you need them.
- Pages go in `views/` with a route; shared UI in `components/`; shared state in `stores/`.
- All HTTP calls go in `api/`; a front end never talks to a database directly.
- `src/assets/` is bundled and hashed; `public/` is copied as-is.
- Use `@/` imports; name components in PascalCase with two or more words, pages `…View.vue`, composables `useX.ts`.
- Start with type folders; move to feature folders as the app grows.
