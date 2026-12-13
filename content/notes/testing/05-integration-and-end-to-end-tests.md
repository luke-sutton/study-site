# Integration & End-to-End Tests

> **Remember:** **Integration tests** check that parts work **together** (your API with a real database, your code with a real library). **End-to-end (E2E) tests** drive the whole app through a real browser, like a user would. They catch problems unit tests can't, but they're slower and more fragile, so keep fewer of them.

## What unit tests miss

Unit tests check pieces on their own, often with fakes. But real bugs also hide **between** the pieces:

- the SQL query has a typo, or the database column was renamed
- the front end sends `userId` but the API expects `user_id`
- the configuration in production is different
- the login cookie isn't sent with the request

Each piece passes its own tests, and the app still breaks. Integration and E2E tests check the joins.

## Integration tests

An integration test exercises **several real parts together**, usually through a public entry point such as an HTTP endpoint:

```text
test → HTTP request → route → service → real database → response → assert
```

Typical checks:

- `POST /orders` returns `201`, and the order is really **in the database** afterwards.
- `GET /orders/999` returns `404` for an order that doesn't exist.
- A request without a login token gets `401`.

Tools that help:

| Stack | Tooling |
|---|---|
| Node.js | **Supertest** (call your Express/Fastify app without a real server), Vitest |
| Python | FastAPI's / Flask's / Django's **test client**, pytest fixtures |
| .NET | **WebApplicationFactory** (see [.NET Testing](/notes/dotnet-api/testing)) |
| Any | **Testcontainers**: start a real database in Docker for the test run |

Keep integration tests **independent**: give each test its own data (or wrap each one in a transaction that's rolled back), so the order they run in never matters.

## End-to-end tests

An E2E test opens a real browser and uses the app like a person: visit a page, click, type, check what appears.

```js
// tests/checkout.spec.js (Playwright)
import { test, expect } from '@playwright/test'

test('a shopper can add an item and see it in the basket', async ({ page }) => {
  await page.goto('http://localhost:5173')
  await page.getByRole('button', { name: 'Add tea to basket' }).click()
  await page.getByRole('link', { name: 'Basket' }).click()
  await expect(page.getByText('Tea')).toBeVisible()
  await expect(page.getByTestId('basket-total')).toHaveText('£3.00')
})
```

| Tool | Notes |
|---|---|
| **Playwright** | Chrome, Firefox and Safari engines; waits automatically; records traces and videos of failures |
| **Cypress** | runs inside the browser with an interactive runner; very beginner-friendly |

Use E2E tests for the **few journeys that must never break**: signing up, logging in, checking out. Don't try to test every detail through the browser; that's what unit tests are for.

> **Tip:** Find elements the way a user would: by role and visible text (`getByRole('button', { name: 'Save' })`) or a dedicated `data-testid`. Tests that use CSS classes (`.btn-primary-2`) break whenever someone restyles the page.

## Smoke tests

A **smoke test** is a quick, shallow check that the app **starts and its most important parts respond**, without testing any detail. The name comes from switching on new hardware: if smoke comes out, there's no point testing further.

- Run them **straight after a deployment** (or against a build with production-like settings): does the app start, does the home page load, does `/health` return `200`, can you log in?
- They catch what unit tests can't: a missing setting or secret, a database the app can't reach, a broken build.

```bash
curl --fail https://staging.example.com/health   # fails the pipeline unless it gets a 2xx
```

If a smoke test fails, stop: the release is broken, and the deeper tests would only fail too.

## Flaky tests

A **flaky** test passes sometimes and fails other times without any code change. E2E and integration tests are the usual culprits:

| Cause | Fix |
|---|---|
| Checking before the page has updated | use the framework's auto-waiting assertions instead of fixed delays |
| Tests sharing data | create fresh data in each test |
| Depending on the date, time or a real external API | control the clock; replace the external API with a fake server |
| Tests depending on run order | make each test set up everything it needs |

Treat a flaky test as a bug. A test suite people don't trust is a test suite people ignore.

## Running tests automatically

Tests are most useful when they run on **every** change. A **CI** (continuous integration) service such as GitHub Actions runs the test suite on every push and pull request, and blocks merging if anything fails. See [CI/CD Pipelines](/notes/devops/ci-cd-pipelines).

## Quick recap

- Integration tests check real parts together; E2E tests drive the real app in a browser.
- Keep each test's data separate so order never matters.
- Use E2E tests for the few critical journeys; select elements by role, text or test ID.
- A smoke test is a quick check that the deployed app starts and its key parts respond.
- Flaky tests are bugs: fix the cause, don't add delays.
- Run everything in CI on every push.
