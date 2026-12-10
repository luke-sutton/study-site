# Writing Good Tests

> **Remember:** Good tests are **fast, independent, repeatable** and **readable**. Test **behaviour** (what the code does), not implementation (how it does it), so you can change the code without rewriting the tests. Cover the edges, and keep each test focused on one thing.

## Qualities of a good test (FIRST)

| Letter | Means | In practice |
|---|---|---|
| **F**ast | runs in milliseconds | no real network, no sleeping, no big files |
| **I**ndependent | doesn't depend on other tests or their order | each test sets up its own data |
| **R**epeatable | same result every time, on every machine | no reliance on today's date, randomness or the internet |
| **S**elf-checking | passes or fails by itself | asserts, not "look at the output and decide" |
| **T**imely | written alongside the code | not months later, when nobody remembers the rules |

## Name tests after behaviour

A test name should read like a sentence about what the code does:

| Weak name | Better name |
|---|---|
| `test1` | `rejects an empty basket` |
| `testCalculate` | `applies 10% off for orders over £50` |
| `isLeapYear works` | `is false for a century not divisible by 400` |

When it fails, a good name tells you what broke before you've read a line of code.

## Test behaviour, not implementation

Test **what goes in and what comes out**, not which private helpers were called or which loop was used. If you rewrite the inside of a function and it still gives the right answers, the tests should still pass. Tests that break whenever you tidy up code (but the behaviour hasn't changed) are called **brittle**, and they make people stop trusting the tests.

## One behaviour per test

A test with ten assertions about different things stops at the first failure and hides the rest. Prefer several small tests. (Several assertions about **one** result are fine, like checking the status and the total of the same order.)

## Many cases, one test: parameterised tests

When the only thing that changes is the input and the expected answer, use a **parameterised test** instead of copying the test:

```js
import { it, expect } from 'vitest'
import { isLeapYear } from './leapYear.js'

it.each([
  [2024, true],
  [2023, false],
  [1900, false],
  [2000, true],
])('isLeapYear(%i) is %s', (year, expected) => {
  expect(isLeapYear(year)).toBe(expected)
})
```

```python
import pytest
from leap_year import is_leap_year


@pytest.mark.parametrize("year, expected", [
    (2024, True),
    (2023, False),
    (1900, False),
    (2000, True),
])
def test_is_leap_year(year, expected):
    assert is_leap_year(year) == expected
```

```swift
import Testing
@testable import Dates

@Test(arguments: zip([2024, 2023, 1900, 2000], [true, false, false, true]))
func leapYears(year: Int, expected: Bool) {
    #expect(isLeapYear(year) == expected)
}
```

```csharp
using Xunit;

public class LeapYearTheoryTests
{
    [Theory]
    [InlineData(2024, true)]
    [InlineData(2023, false)]
    [InlineData(1900, false)]
    [InlineData(2000, true)]
    public void IsLeapYear_ReturnsExpected(int year, bool expected) =>
        Assert.Equal(expected, Dates.IsLeapYear(year));
}
```

Each row runs as its own test and is reported separately, so you see exactly which input failed.

## Choosing test cases: think about the edges

Bugs cluster at boundaries. For each input, ask:

| Kind of input | Cases to try |
|---|---|
| Numbers | 0, 1, −1, the boundary value and one either side (49, 50, 51 for "over 50") |
| Text | empty `""`, spaces only, very long, accents and emoji, different case |
| Lists | empty, one item, many items, duplicates, already sorted |
| Optional values | `null` / `undefined` / `None` / `nil` |
| Dates and times | midnight, the end of the month, 29 February, a different time zone |

## Make tests repeatable

Anything that changes between runs makes tests **flaky** (passing sometimes, failing other times):

- **Dates and times:** pass the current time **in** (or use your framework's fake timers) instead of calling `new Date()` inside the code.
- **Randomness:** pass in the random value, or use a fixed seed.
- **Network and databases:** replace them with fakes in unit tests (see [Mocks, Stubs & Fakes](/notes/testing/mocks-stubs-and-fakes)).
- **Shared state:** reset anything shared before each test, using `beforeEach` (Vitest), fixtures (pytest), `init` (Swift Testing) or the constructor (xUnit).

> **Warning:** Never "fix" a flaky test by adding a delay or re-running it until it passes. Find what varies between runs and control it.

## Readable tests

- Keep the **Arrange** part short. Use small helpers or builders for big objects: `makeOrder({ total: 60 })`.
- Use **real-looking but simple data**: `'ann@example.com'`, not `'asdf'`.
- It's fine for tests to repeat themselves a little. A test should make sense on its own, without jumping to five helpers.

## Quick recap

- FIRST: fast, independent, repeatable, self-checking, timely.
- Name tests after behaviour; test inputs and outputs, not internals.
- Use parameterised tests for many input/output pairs.
- Test the edges, and control time, randomness and shared state.
