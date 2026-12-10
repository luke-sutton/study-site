# Interview Questions

> **Remember:** Show that you test to gain **confidence**, not to hit a number: many fast unit tests, fewer integration and E2E tests, tests named after behaviour, and a regression test for every bug.

## Basics

### Why do we write automated tests?
To catch bugs (and regressions) early, to make changing code safe, and to document how the code should behave. Running a test suite in seconds beats clicking through the app by hand after every change. → [Getting Started](/notes/testing/getting-started)

### What's the testing pyramid?
Many fast **unit** tests at the bottom, fewer **integration** tests in the middle, and a few slow **end-to-end** tests at the top. Unit tests are cheap and precise; E2E tests give the most confidence but are slow and fragile.

### What's the difference between unit, integration and end-to-end tests?
**Unit:** one function or class on its own, with dependencies faked. **Integration:** several real parts together, such as an API with a real database. **E2E:** the whole app driven through a real browser, like a user. → [Integration & End-to-End Tests](/notes/testing/integration-and-end-to-end-tests)

### What is Arrange, Act, Assert?
The structure of a test: **arrange** the inputs and setup, **act** by calling the code, **assert** that the result is what you expected. → [Writing Unit Tests](/notes/testing/writing-unit-tests)

### What makes a good unit test?
Fast, independent, repeatable, self-checking and named after a behaviour. It tests what the code does (inputs and outputs), not how it does it, and covers edge cases. → [Writing Good Tests](/notes/testing/writing-good-tests)

## Test doubles

### What's the difference between a mock, a stub and a fake?
A **stub** returns canned answers; a **fake** is a simple working version (like an in-memory database); a **mock** (or spy) records how it was called so the test can check it. → [Mocks, Stubs & Fakes](/notes/testing/mocks-stubs-and-fakes)

### How do you test code that sends emails or calls an API?
Pass the email sender or API client **in** (dependency injection), and give the test a fake or mock instead. Check the code called it correctly. Then have a few integration tests that use the real thing (or a realistic fake server).

### How do you test code that depends on the current time?
Pass the time (or a clock object) in as a parameter, or use your framework's fake timers. Never let a test depend on when it happens to run.

## Practice

### What is TDD?
Test-driven development: write a failing test (**red**), write the simplest code to pass it (**green**), then tidy up while the tests stay green (**refactor**). Repeat in small steps. → [Test-Driven Development](/notes/testing/test-driven-development)

### Is 100% code coverage a good goal?
Not as a target. Coverage shows which lines ran, not whether they were checked: a test with no assertions still adds coverage. Use it to find important untested code, and focus on business logic and edge cases. → [Coverage & What to Test](/notes/testing/coverage-and-what-to-test)

### What is a flaky test, and what do you do about one?
A test that sometimes passes and sometimes fails without code changes, usually because of timing, shared data, dates or external services. Find and control the cause; don't add sleeps or automatic retries to hide it.

### What do you do when you fix a bug?
Write a test that reproduces it first and watch it fail, then fix the code and watch it pass. That **regression test** keeps the bug from coming back.

### What should you not test?
Framework and library code, trivial code with no logic, private helpers directly (test them through the public API), and exact styling.

## Quick recap

- Pyramid: many unit tests, some integration tests, few E2E tests.
- Good tests: fast, independent, repeatable, behaviour-focused.
- Fake slow and external dependencies by passing them in.
- TDD: red, green, refactor. Coverage is a guide, not a goal.
