# Getting Started with Testing

> **Remember:** An automated test is **code that checks your code**: it runs a piece of your program with known input and checks the result. Tests catch bugs early, let you change code without fear, and document how the code should behave. Write **many fast unit tests**, fewer integration tests, and a few end-to-end tests.

## Why write tests?

Without tests, every change means clicking through the app to check nothing broke, and nobody does that thoroughly every time. Automated tests run in seconds, every time:

- **They catch bugs before users do**, including old bugs coming back (called **regressions**).
- **They make change safe.** You can tidy up or speed up code and know straight away if you broke something. (See [Clean Code & Refactoring](/notes/clean-code).)
- **They're documentation that can't go out of date.** A test called "rejects an empty basket" tells you exactly what the code does.
- **They make you design better code.** Code that's hard to test is usually doing too much.

## What a test looks like

Every test follows the same three steps, called **Arrange, Act, Assert**:

```js
import { it, expect } from 'vitest'

it('adds up the prices in a basket', () => {
  const basket = [3, 4, 5]                  // Arrange: set up the input
  const total = basket.reduce((a, b) => a + b, 0)   // Act: run the code
  expect(total).toBe(12)                    // Assert: check the result
})
```

If the result matches, the test **passes**. If not, it **fails** and tells you what it expected and what it got. Next: [Writing Unit Tests](/notes/testing/writing-unit-tests).

## The testing pyramid

```text
          /\
         /E2E\          few: slow, test the whole app through the UI
        /------\
       /Integr- \       some: test parts working together (API + database)
      /  ation   \
     /------------\
    /  Unit tests  \    many: fast, test one function or class on its own
   /________________\
```

| Kind | Tests | Speed | Example |
|---|---|---|---|
| **Unit** | one function or class, on its own | milliseconds | "`isLeapYear(1900)` is false" |
| **Integration** | several parts together, often with a real database | seconds | "POST /orders saves an order and returns 201" |
| **End-to-end (E2E)** | the whole app, through a real browser | seconds to minutes | "a user can sign up, add to basket and check out" |

Unit tests are cheap, fast and pinpoint problems precisely, so write lots of them. E2E tests give the most confidence but are slow and more fragile, so keep them for the most important user journeys. See [Integration & End-to-End Tests](/notes/testing/integration-and-end-to-end-tests).

## Testing tools by language

| Language | Popular test frameworks | Run the tests |
|---|---|---|
| JavaScript / TypeScript | **Vitest**, Jest | `npx vitest` |
| Python | **pytest** (and the built-in `unittest`) | `pytest` |
| Swift | **Swift Testing**, XCTest | `swift test`, or Cmd + U in Xcode |
| C# | **xUnit**, NUnit, MSTest | `dotnet test` |
| Browser end-to-end | **Playwright**, Cypress | `npx playwright test` |

The ideas on these pages are the same in every framework; only the syntax changes.

## Quick recap

- A test arranges input, acts by running code, and asserts on the result.
- Tests catch regressions, make change safe and document behaviour.
- Pyramid: many unit tests, some integration tests, few end-to-end tests.
- Vitest, pytest, Swift Testing and xUnit all work the same way.
