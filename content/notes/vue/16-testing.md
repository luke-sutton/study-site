# Testing

> **Remember:** Use **Vitest** for functions, composables and stores; **Vue Test Utils** (`mount`) or **Testing Library** to test components the way a user sees them; and **Playwright** for a few end-to-end journeys through the real app. `await` every interaction, because Vue updates the page asynchronously, and fake the API rather than calling it.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Add Vitest to a project | Tick it in `npm create vue@latest`, or `npm install -D vitest @vue/test-utils jsdom` |
| Run tests while I work | `npm run test:unit` (watch mode) |
| Run them once (CI) | `npx vitest run` |
| Test a function | `expect(overlaps(a, b)).toBe(true)` in `bookingRules.spec.ts` next to the file |
| Test a composable | Call it in the test; use a host component if it uses lifecycle hooks |
| Render a component | `const wrapper = mount(RoomCard, { props: { name: 'Oak' } })` |
| Click / type | `await wrapper.find('button').trigger('click')`, `await input.setValue('oak')` |
| Check an emitted event | `expect(wrapper.emitted('book')).toEqual([[1]])` |
| Test like a user | `render()` + `screen.getByRole('button', { name: 'Book' })` (Testing Library) |
| Component with a store | `global: { plugins: [createTestingPinia()] }` |
| Component with links | `global: { stubs: { RouterLink: true } }` or a real router |
| Test a store | `setActivePinia(createPinia())` in `beforeEach` |
| Fake an API call | `vi.mock('@/api/rooms', …)` or `vi.spyOn(globalThis, 'fetch')`; then `await flushPromises()` |
| An end-to-end test | Playwright: `npx playwright test` |

## Set up Vitest

If you ticked **Vitest** in `npm create vue@latest`, it's ready: the template adds `vitest.config.ts`, an example test and the `test:unit` script. Otherwise:

```bash
npm install -D vitest @vue/test-utils jsdom
```

```ts
// vitest.config.ts
import { fileURLToPath } from 'node:url'
import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config'

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',   // a fake browser DOM for component tests
      root: fileURLToPath(new URL('./', import.meta.url)),
    },
  }),
)
```

```bash
npm run test:unit     # watch mode: re-runs tests as you save
npx vitest run        # once, for CI
```

Vitest finds every file ending in `.spec.ts` or `.test.ts`. Keep each test next to the file it tests.

## Test a function or composable

Plain functions are the easiest and fastest things to test:

```ts
// src/services/bookingRules.spec.ts
import { describe, expect, it } from 'vitest'
import { overlaps } from './bookingRules'

const at = (h: number) => new Date(2026, 2, 1, h)

describe('overlaps', () => {
  it('is true when the slots share time', () => {
    expect(overlaps({ start: at(9), end: at(11) }, { start: at(10), end: at(12) })).toBe(true)
  })

  it('is false when one ends as the other starts', () => {
    expect(overlaps({ start: at(9), end: at(10) }, { start: at(10), end: at(11) })).toBe(false)
  })
})
```

A composable that only uses refs and `computed` can be called directly:

```ts
// src/composables/useCounter.spec.ts
import { expect, it } from 'vitest'
import { useCounter } from './useCounter'

it('starts at the given value and increments', () => {
  const { count, increment } = useCounter(5)
  increment()
  expect(count.value).toBe(6)
})
```

Composables that use lifecycle hooks (`onMounted`) need a component to attach to: mount a tiny host component that calls them (the Vue docs show a small `withSetup` helper that does this).

## Test a component

**Vue Test Utils** renders a component into a fake DOM and lets you interact with it:

```vue
<!-- src/components/RoomCard.vue -->
<script setup lang="ts">
const { id, name } = defineProps<{ id: number; name: string }>()
const emit = defineEmits<{ book: [id: number] }>()
</script>

<template>
  <article>
    <h2>{{ name }}</h2>
    <button @click="emit('book', id)">Book</button>
  </article>
</template>
```

```ts
// src/components/RoomCard.spec.ts
import { mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import RoomCard from './RoomCard.vue'

it('shows the name and emits book with the id', async () => {
  const wrapper = mount(RoomCard, { props: { id: 3, name: 'Oak Room' } })

  expect(wrapper.text()).toContain('Oak Room')
  await wrapper.find('button').trigger('click')   // await: the DOM updates asynchronously
  expect(wrapper.emitted('book')).toEqual([[3]])  // one event, with the argument 3
})
```

| Vue Test Utils | Does |
|---|---|
| `mount(Comp, { props, slots, global })` | Render it with its children |
| `shallowMount(Comp)` | Render it with child components stubbed |
| `wrapper.find(selector)` / `findAll` / `findComponent(Child)` | Find elements or child components |
| `await el.trigger('click')` / `await el.setValue('x')` | Interact (always `await`) |
| `wrapper.emitted('event')` | The events it emitted, with their arguments |
| `wrapper.text()` / `html()` / `classes()` / `attributes()` | Inspect the output |
| `await wrapper.setProps({ … })` | Change props |

## Test a component the way a user uses it

**Testing Library** finds elements by what users see (labels, roles, text) rather than CSS selectors, so tests break less when the markup changes:

```bash
npm install -D @testing-library/vue @testing-library/user-event
```

```ts
import { render, screen } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { expect, it } from 'vitest'
import RoomSearch from './RoomSearch.vue'

it('searches for rooms', async () => {
  render(RoomSearch)
  await userEvent.type(screen.getByLabelText('Search rooms'), 'oak')
  await userEvent.click(screen.getByRole('button', { name: 'Search' }))
  expect(screen.getByText('Oak Room')).toBeTruthy()
})
```

## Test a component that uses a store or the router

**`createTestingPinia`** (from `@pinia/testing`) gives the component real stores with starting state you choose. Actions are replaced with spies, so you can check they were called:

```ts
import { mount } from '@vue/test-utils'
import { createTestingPinia } from '@pinia/testing'
import { expect, it, vi } from 'vitest'
import BasketSummary from './BasketSummary.vue'
import { useBasketStore } from '@/stores/basket'

it('removes an item', async () => {
  const wrapper = mount(BasketSummary, {
    global: {
      plugins: [createTestingPinia({
        createSpy: vi.fn,
        initialState: { basket: { items: [{ id: 1, name: 'Pen', price: 2, quantity: 1 }] } },
      })],
      stubs: { RouterLink: true },   // replace components you don't care about
    },
  })

  await wrapper.find('button').trigger('click')
  expect(useBasketStore().remove).toHaveBeenCalledWith(1)
})
```

For a component that reads the route, pass a real router made with `createRouter({ history: createMemoryHistory(), routes })` in `global.plugins`, and `await router.push('/rooms/3')` before mounting.

## Test a store

Each test gets a fresh, empty Pinia:

```ts
import { beforeEach, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useBasketStore } from './basket'

beforeEach(() => setActivePinia(createPinia()))

it('totals the basket', () => {
  const basket = useBasketStore()
  basket.add({ id: 1, name: 'Pen', price: 2 })
  basket.add({ id: 1, name: 'Pen', price: 2 })
  expect(basket.total).toBe(4)
})
```

[Pinia Stores](/notes/vue/pinia-stores#test-a-store) has the full example.

## Fake an API call

Tests shouldn't call the real API: it's slow, changes, and may not be running. Replace your API module, or `fetch` itself:

```ts
import { flushPromises, mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import RoomsView from './RoomsView.vue'

vi.mock('@/api/rooms', () => ({
  getRooms: vi.fn().mockResolvedValue([{ id: 1, name: 'Oak Room' }]),
}))

it('lists the rooms from the API', async () => {
  const wrapper = mount(RoomsView)
  await flushPromises()   // wait for the pending promises (the fake request) to finish
  expect(wrapper.text()).toContain('Oak Room')
})
```

```ts
// Or fake fetch directly
vi.spyOn(globalThis, 'fetch').mockResolvedValue(
  new Response(JSON.stringify([{ id: 1, name: 'Oak Room' }]), { status: 200 }),
)
```

**Mock Service Worker (MSW)** intercepts requests at the network level, so the same fake API works in tests and in the browser during development.

## Write an end-to-end test

**Playwright** drives a real browser through the real app. Keep these for the most important journeys (sign in, book a room), because they're slower:

```bash
npm init playwright@latest   # or tick it in npm create vue@latest
```

```ts
// e2e/booking.spec.ts
import { expect, test } from '@playwright/test'

test('a user can book a room', async ({ page }) => {
  await page.goto('/rooms')
  await page.getByRole('link', { name: 'Oak Room' }).click()
  await page.getByLabel('Meeting title').fill('Stand-up')
  await page.getByRole('button', { name: 'Book' }).click()
  await expect(page.getByText('Booking confirmed')).toBeVisible()
})
```

```bash
npx playwright test          # headless, all browsers
npx playwright test --ui     # an interactive runner, good for debugging
```

## How it works

### Which kind of test?

| Level | What you test | Tools | How many |
|---|---|---|---|
| Unit | Functions, composables, stores | **Vitest** | Lots: fast and precise |
| Component | One component in a fake DOM: props, events, slots, clicks | **Vue Test Utils** or **Testing Library**, with Vitest + jsdom | Plenty |
| End-to-end | The real app in a real browser | **Playwright** (or Cypress) | A few key journeys |

### Why `await`?

Vue batches DOM updates and applies them a moment later ([State & Reactivity](/notes/vue/state-and-reactivity#wait-for-the-page-to-update)). `trigger`, `setValue` and `setProps` return a promise that resolves once the DOM has updated, so `await` them before checking the output. `flushPromises()` waits for other pending promises, such as a faked request.

### Good practice

- Test **behaviour users see** (text, events, what's enabled), not internal state or private functions.
- One reason to fail per test, with a name that says what should happen.
- Fake the edges (API, time, random numbers), not your own components.
- Run `vitest run`, the type-check and Playwright in CI on every pull request ([Build & Deploy](/notes/vue/build-and-deploy#run-checks-on-every-push)).

## Quick recap

- Vitest for functions, composables and stores; tests live next to their files as `.spec.ts`.
- `mount` + `find` + `await trigger`/`setValue` + `emitted` (Vue Test Utils), or `render` + `screen.getByRole` (Testing Library).
- `createTestingPinia` for components with stores; `setActivePinia(createPinia())` for store tests; stub `RouterLink` or use a memory-history router.
- `vi.mock` your API module (or spy on `fetch`, or use MSW), then `await flushPromises()`.
- Playwright for a few end-to-end journeys.
