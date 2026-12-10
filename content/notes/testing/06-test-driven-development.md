# Test-Driven Development

> **Remember:** In test-driven development (TDD) you write a **failing test first**, then write **just enough code** to pass it, then **tidy up**. Repeat in small steps: **red → green → refactor**. The tests drive the design, and you end up with full test coverage by default.

## The cycle

```text
   ┌──────────────┐
   │  RED         │  Write a small test for the next behaviour. Run it: it fails.
   └──────┬───────┘
          ▼
   ┌──────────────┐
   │  GREEN       │  Write the simplest code that makes it pass. Run all tests.
   └──────┬───────┘
          ▼
   ┌──────────────┐
   │  REFACTOR    │  Tidy the code (and tests) while everything stays green.
   └──────┬───────┘
          └──────────▶ back to RED for the next behaviour
```

Each loop takes a few minutes at most. If a step feels big, make the test smaller.

## A worked example

Goal: `formatDuration(seconds)` turns a number of seconds into text such as `"1h 2m 5s"`.

**Cycle 1. Red:** start with the simplest case.

```js
it('shows seconds under a minute', () => {
  expect(formatDuration(45)).toBe('45s')
})
```

It fails: `formatDuration` doesn't exist yet. **Green:** the simplest code that passes:

```js
export function formatDuration(seconds) {
  return `${seconds}s`
}
```

**Cycle 2. Red:** add minutes.

```js
it('shows minutes and seconds', () => {
  expect(formatDuration(90)).toBe('1m 30s')
})
```

**Green:**

```js
export function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60)
  const secs = seconds % 60
  return minutes > 0 ? `${minutes}m ${secs}s` : `${secs}s`
}
```

**Cycle 3. Red:** an exact number of minutes shouldn't show `0s`.

```js
it('leaves out zero seconds', () => {
  expect(formatDuration(120)).toBe('2m')
})
```

**Cycle 4. Red:** hours, and zero itself.

```js
it('shows hours, minutes and seconds', () => {
  expect(formatDuration(3725)).toBe('1h 2m 5s')
})

it('shows 0s for zero', () => {
  expect(formatDuration(0)).toBe('0s')
})
```

**Green, then refactor:** the `if`s were getting tangled, so build a list of parts instead. All five tests still pass, so the refactor is safe:

```js
export function formatDuration(seconds) {
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = seconds % 60

  const parts = []
  if (hours > 0) parts.push(`${hours}h`)
  if (minutes > 0) parts.push(`${minutes}m`)
  if (secs > 0 || parts.length === 0) parts.push(`${secs}s`)
  return parts.join(' ')
}
```

Notice how each test added **one** new rule, and the edge cases (`120`, `0`) came up naturally because the cycle made you think about them.

## Why people use TDD

- **Every line of code exists to pass a test**, so coverage is high without extra effort.
- **You design from the caller's side** first: the test is the first user of your function, so awkward interfaces show up early.
- **Small steps** mean you're never far from working code; if something breaks, it was the last few lines.
- **Refactoring is safe**, because the tests are already there.

## When it's less useful

- **Exploring** an idea or a new library, when you don't know yet what the code should do. Spike it first, then write tests (or start again with TDD).
- **Visual work** such as layout and styling.
- TDD is a habit that takes practice. It's fine to write the test just **after** the code, as long as you see it fail when you break the code.

> **Tip:** [Coding Challenges](/challenges) are good TDD practice: turn each example into a test, then make them pass one by one.

## Quick recap

- Red: write a failing test. Green: make it pass simply. Refactor: tidy up.
- Small steps, one behaviour per cycle.
- Edge cases appear naturally as you go.
- Great for logic; less useful for exploration and visual work.
