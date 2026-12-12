# Testing

> **Remember:** Use **Vitest** for unit tests (composables, stores, utilities), **Vue Test Utils** or **Testing Library** to test components the way a user sees them, and **Playwright** (or Cypress) for a few end-to-end journeys through the real app.

## Tools

| Level | What you test | Tools |
|---|---|---|
| Unit | Functions, composables, Pinia stores | **Vitest** |
| Component | A component rendered in a fake DOM: props, events, slots, user interaction | **Vue Test Utils** (`mount`) or **@testing-library/vue**, with Vitest + jsdom/happy-dom |
| End-to-end | The real app in a real browser | **Playwright** or Cypress |

```bash
npm create vue@latest     # choose Vitest and Playwright when scaffolding
npm install -D vitest @vue/test-utils jsdom
npx vitest                # watch mode
npx vitest run            # once (CI)
```

```ts
// vite.config.ts
export default defineConfig({
  plugins: [vue()],
  test: { environment: 'jsdom' },
})
```

## Unit testing a utility or composable

```ts
// useCounter.ts
export function useCounter(start = 0) {
  const count = ref(start)
  const increment = () => count.value++
  return { count, increment }
}

// useCounter.test.ts
import { describe, it, expect } from 'vitest'
import { useCounter } from './useCounter'

describe('useCounter', () => {
  it('starts at the given value and increments', () => {
    const { count, increment } = useCounter(5)
    increment()
    expect(count.value).toBe(6)
  })
})
```

Composables that use lifecycle hooks (`onMounted`) need a component context — test them through a small host component.

## Testing a component

```vue
<!-- TodoItem.vue -->
<script setup lang="ts">
defineProps<{ title: string; done: boolean }>()
const emit = defineEmits<{ toggle: [] }>()
</script>
<template>
  <li :class="{ done }">
    <label><input type="checkbox" :checked="done" @change="emit('toggle')" /> {{ title }}</label>
  </li>
</template>
```

```ts
// TodoItem.test.ts
import { mount } from '@vue/test-utils'
import TodoItem from './TodoItem.vue'

it('renders the title and emits toggle when clicked', async () => {
  const wrapper = mount(TodoItem, { props: { title: 'Write tests', done: false } })

  expect(wrapper.text()).toContain('Write tests')
  await wrapper.find('input[type="checkbox"]').setValue(true)   // await DOM updates
  expect(wrapper.emitted('toggle')).toHaveLength(1)
})
```

| Vue Test Utils | Does |
|---|---|
| `mount(Comp, { props, slots, global })` | Render with children |
| `shallowMount` | Render with child components stubbed |
| `wrapper.find(selector)` / `findAll` / `findComponent` | Query |
| `await trigger('click')` / `await setValue(x)` | Interact (await for re-render) |
| `wrapper.emitted('event')` | Check emitted events |
| `wrapper.text()` / `html()` / `classes()` | Inspect output |

### Testing Library style

Query by what users see — labels, roles, text — rather than CSS selectors:

```ts
import { render, screen } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'

it('adds a todo', async () => {
  render(TodoApp)
  await userEvent.type(screen.getByLabelText('New todo'), 'Buy milk')
  await userEvent.click(screen.getByRole('button', { name: 'Add' }))
  expect(screen.getByText('Buy milk')).toBeTruthy()
})
```

## Testing with Pinia and the router

```ts
import { createTestingPinia } from '@pinia/testing'

const wrapper = mount(CartSummary, {
  global: {
    plugins: [createTestingPinia({ initialState: { cart: { items: [{ id: 1, price: 10 }] } } })],
    stubs: { RouterLink: true },             // stub components you don't care about
  },
})
```

Test stores directly too:

```ts
beforeEach(() => setActivePinia(createPinia()))
it('totals the cart', () => {
  const cart = useCartStore()
  cart.add({ id: 1, price: 10 })
  expect(cart.total).toBe(10)
})
```

## Mocking API calls

```ts
import { vi } from 'vitest'

vi.spyOn(globalThis, 'fetch').mockResolvedValue(
  new Response(JSON.stringify([{ id: 1, name: 'Ann' }]), { status: 200 }),
)

// or mock a module
vi.mock('@/api/users', () => ({ getUsers: vi.fn().mockResolvedValue([{ id: 1, name: 'Ann' }]) }))
```

After triggering an async load, wait for it: `await flushPromises()` (from Vue Test Utils).

**Mock Service Worker (MSW)** intercepts requests at the network level, so the same mocks work in tests and in the browser.

## End-to-end with Playwright

```ts
// e2e/login.spec.ts
import { test, expect } from '@playwright/test'

test('user can log in', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Email').fill('ann@example.com')
  await page.getByLabel('Password').fill('secret')
  await page.getByRole('button', { name: 'Log in' }).click()
  await expect(page.getByText('Welcome, Ann')).toBeVisible()
})
```

```bash
npx playwright test
npx playwright test --ui     # interactive runner
```

## Good practice

- Test **behaviour users see** (text, events, emitted values), not internal state.
- `await` every interaction — Vue updates the DOM asynchronously.
- Keep many fast unit/component tests and a few E2E tests.
- Run `vitest run`, `vue-tsc` and Playwright in CI on every pull request.

## Quick recap

- Vitest for units, composables and stores.
- Vue Test Utils (`mount`, `trigger`, `emitted`) or Testing Library (`getByRole`) for components.
- `createTestingPinia`, stubs, `vi.mock` / MSW for dependencies; `flushPromises` for async.
- Playwright for end-to-end journeys.
