# Coverage & What to Test

> **Remember:** **Code coverage** measures which lines your tests ran, not whether they checked the right things. Use it to **find untested code**, not as a score to max out. Focus tests on business logic, edge cases and past bugs; don't bother testing frameworks, trivial code or private details.

## What code coverage is

A coverage tool records which lines (and branches) run while your tests run, and reports a percentage:

| Language | Command |
|---|---|
| JavaScript (Vitest) | `npx vitest run --coverage` |
| Python | `pytest --cov` (with the `pytest-cov` plugin) |
| C# | `dotnet test --collect:"XPlat Code Coverage"` |

| Measure | Counts |
|---|---|
| **Line coverage** | the lines that ran at least once |
| **Branch coverage** | whether **both** sides of each `if` (and each `case`) ran |

Branch coverage is the more useful one: a line like `return x > 0 ? 'yes' : 'no'` is "covered" by a single test, but only half its behaviour was checked.

## Why 100% isn't the goal

Coverage tells you code **ran**, not that it was **checked**. This test gives 100% line coverage and tests nothing:

```js
it('runs isLeapYear', () => {
  isLeapYear(2024)       // no assertion: it can never fail
})
```

Chasing 100% leads to tests like that, written to please the number. A healthy approach:

- Look at the **uncovered** lines and ask "would a bug here matter?" If so, write a test.
- Pay attention to coverage going **down** in a pull request: new code arrived without tests.
- Many teams aim for roughly 70–90% on business logic, and don't worry about the rest.

## Break the code to test your tests

A better question than "did this line run?" is "**would a test fail if this line were wrong?**" You can check by breaking the code on purpose:

1. Make a small, deliberate mistake: change `>=` to `>`, `+` to `-`, or delete a line.
2. Run the tests.
3. If **a test fails**, good: your tests guard that code. Undo the change.
4. If **every test still passes**, your tests ran that code but don't really check what it does. Add or strengthen a test, and undo the change.

This is the idea behind **mutation testing**: tools such as **Stryker** (JavaScript and C#) and **mutmut** (Python) make hundreds of these small changes automatically and report every "mutant" your tests failed to catch. Doing it by hand on the one function you've just written is quick, and catches tests that can never fail.

## What to test

| Test it | Why |
|---|---|
| **Business rules**: prices, discounts, permissions, validation | this is where bugs cost money |
| **Edge cases**: empty, zero, boundaries, missing values | bugs cluster here |
| **Error handling**: bad input, failed network calls | the unhappy paths are the least tried by hand |
| **Every bug you fix** | a **regression test** stops it ever coming back |
| **Public behaviour** of a module or API | what other code depends on |

## What not to test

| Skip it | Why |
|---|---|
| The framework or language itself | React, Vue, ASP.NET and the standard library are already tested |
| Trivial code (simple getters, plain data classes) | no logic, nothing to break |
| Private helpers directly | test them **through** the public function that uses them |
| Exact styling and layout | brittle; use visual review or screenshot tools if needed |
| Third-party services for real | fake them in unit tests, check them in a few integration tests |

## Regression tests: test every bug

When you fix a bug, first write a test that **reproduces** it (and watch it fail), then fix the code (and watch it pass). The bug is now fixed **and** guarded for ever. Over time, these tests cover exactly the places where your code has proved fragile. See [Getting Started with Debugging](/notes/debugging/getting-started).

## Quick recap

- Coverage shows which code ran, not whether it was checked properly.
- Use it to find untested code that matters; prefer branch coverage.
- Break the code on purpose: if no test fails, the tests aren't really checking it (the idea behind mutation testing).
- Test business rules, edge cases, error handling and every fixed bug.
- Don't test frameworks, trivial code or private details.
