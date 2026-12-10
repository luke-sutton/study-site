# Writing Unit Tests

> **Remember:** A unit test checks **one behaviour** of **one unit** (a function or class) in isolation. Give it a name that describes the behaviour, follow **Arrange, Act, Assert**, and test the normal case, the edge cases and the error cases.

## The code we'll test

A year is a **leap year** if it divides by 4, except for century years (1900, 2100), which are only leap years if they also divide by 400 (2000).

```js
// leapYear.js
export function isLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}
```

```python
# leap_year.py
def is_leap_year(year):
    return (year % 4 == 0 and year % 100 != 0) or year % 400 == 0
```

```swift
// Sources/Dates/LeapYear.swift
public func isLeapYear(_ year: Int) -> Bool {
    (year % 4 == 0 && year % 100 != 0) || year % 400 == 0
}
```

```csharp
// Dates/Dates.cs
public static class Dates
{
    public static bool IsLeapYear(int year) =>
        (year % 4 == 0 && year % 100 != 0) || year % 400 == 0;
}
```

## The tests

Each test checks one rule, and its name says which:

```js
// leapYear.test.js
import { describe, it, expect } from 'vitest'
import { isLeapYear } from './leapYear.js'

describe('isLeapYear', () => {
  it('is true for a year divisible by 4', () => {
    // Arrange
    const year = 2024
    // Act
    const result = isLeapYear(year)
    // Assert
    expect(result).toBe(true)
  })

  it('is false for a year not divisible by 4', () => {
    expect(isLeapYear(2023)).toBe(false)
  })

  it('is false for a century not divisible by 400', () => {
    expect(isLeapYear(1900)).toBe(false)
  })

  it('is true for a century divisible by 400', () => {
    expect(isLeapYear(2000)).toBe(true)
  })
})
```

```python
# test_leap_year.py
from leap_year import is_leap_year


def test_year_divisible_by_4_is_leap():
    # Arrange
    year = 2024
    # Act
    result = is_leap_year(year)
    # Assert
    assert result is True


def test_year_not_divisible_by_4_is_not_leap():
    assert is_leap_year(2023) is False


def test_century_not_divisible_by_400_is_not_leap():
    assert is_leap_year(1900) is False


def test_century_divisible_by_400_is_leap():
    assert is_leap_year(2000) is True
```

```swift
// Tests/DatesTests/LeapYearTests.swift
import Testing
@testable import Dates

@Test func yearDivisibleBy4IsLeap() {
    // Arrange
    let year = 2024
    // Act
    let result = isLeapYear(year)
    // Assert
    #expect(result == true)
}

@Test func yearNotDivisibleBy4IsNotLeap() {
    #expect(isLeapYear(2023) == false)
}

@Test func centuryNotDivisibleBy400IsNotLeap() {
    #expect(isLeapYear(1900) == false)
}

@Test func centuryDivisibleBy400IsLeap() {
    #expect(isLeapYear(2000) == true)
}
```

```csharp
// Dates.Tests/LeapYearTests.cs
using Xunit;

public class LeapYearTests
{
    [Fact]
    public void YearDivisibleBy4_IsLeap()
    {
        // Arrange
        int year = 2024;
        // Act
        bool result = Dates.IsLeapYear(year);
        // Assert
        Assert.True(result);
    }

    [Fact]
    public void YearNotDivisibleBy4_IsNotLeap() => Assert.False(Dates.IsLeapYear(2023));

    [Fact]
    public void CenturyNotDivisibleBy400_IsNotLeap() => Assert.False(Dates.IsLeapYear(1900));

    [Fact]
    public void CenturyDivisibleBy400_IsLeap() => Assert.True(Dates.IsLeapYear(2000));
}
```

| Framework | A test is… | Check a value |
|---|---|---|
| Vitest / Jest | `it('…', () => { … })` (or `test`), grouped with `describe` | `expect(x).toBe(y)`, `toEqual`, `toContain` |
| pytest | any function named `test_…` in a file named `test_….py` | plain `assert x == y` |
| Swift Testing | a function marked `@Test` | `#expect(x == y)` |
| xUnit | a method marked `[Fact]` | `Assert.Equal(expected, actual)`, `Assert.True` |

> **Gotcha:** Comparing objects or lists: Vitest's `toBe` checks they're the **same object**; use `toEqual` to compare contents. xUnit's `Assert.Equal` compares list contents, and pytest's `==` compares contents too.

## When a test fails

Break the function (say, by deleting the `|| year % 400 === 0` part) and Vitest reports:

```text
 FAIL  leapYear.test.js > isLeapYear > is true for a century divisible by 400
AssertionError: expected false to be true // Object.is equality

- Expected
+ Received

- true
+ false

 ❯ leapYear.test.js:24:30
```

The report tells you **which** test failed (and its name says which rule broke), **what** it expected and received, and **where**. A good test name means you often know the bug before opening any code.

> **Tip:** When you write a new test, make sure you've seen it **fail** at least once. A test that can't fail isn't testing anything.

## Testing errors

Code that should **reject** bad input needs tests too. Check both that it throws, and which error:

```js
// age.test.js
import { it, expect } from 'vitest'

function parseAge(text) {
  const age = Number(text)
  if (!Number.isInteger(age) || age < 0) throw new Error(`Invalid age: ${text}`)
  return age
}

it('rejects text that is not a number', () => {
  expect(() => parseAge('twenty')).toThrow('Invalid age')
})
```

```python
# test_age.py
import pytest


def parse_age(text):
    if not text.isdigit():
        raise ValueError(f"Invalid age: {text}")
    return int(text)


def test_rejects_text_that_is_not_a_number():
    with pytest.raises(ValueError, match="Invalid age"):
        parse_age("twenty")
```

```swift
// Tests/DatesTests/AgeTests.swift
import Testing

struct InvalidAge: Error {}

func parseAge(_ text: String) throws -> Int {
    guard let age = Int(text), age >= 0 else { throw InvalidAge() }
    return age
}

@Test func rejectsTextThatIsNotANumber() {
    #expect(throws: InvalidAge.self) {
        try parseAge("twenty")
    }
}
```

```csharp
// Dates.Tests/AgeTests.cs
using Xunit;

public class AgeTests
{
    static int ParseAge(string text) =>
        int.TryParse(text, out int age) && age >= 0
            ? age
            : throw new ArgumentException($"Invalid age: {text}");

    [Fact]
    public void RejectsTextThatIsNotANumber()
    {
        var error = Assert.Throws<ArgumentException>(() => ParseAge("twenty"));
        Assert.Contains("Invalid age", error.Message);
    }
}
```

> **Note:** In JavaScript and C#, pass a **function** to `toThrow` / `Assert.Throws` (`() => parseAge('twenty')`), not the result of calling it. Otherwise the error is thrown before the test framework can catch it.

## Which cases to test

For each function, think of three kinds of input:

| Kind | Leap year examples |
|---|---|
| **Normal** cases | 2024 (leap), 2023 (not) |
| **Edge / boundary** cases | 1900 (century), 2000 (divisible by 400) |
| **Error** cases | for other functions: empty input, negative numbers, `null`, text that isn't a number |

Edges are where bugs live. More on choosing cases in [Writing Good Tests](/notes/testing/writing-good-tests).

## Quick recap

- One test per behaviour, with a name that describes it.
- Arrange, Act, Assert.
- See every new test fail at least once.
- Test normal, edge and error cases; pass a function when checking for errors.
