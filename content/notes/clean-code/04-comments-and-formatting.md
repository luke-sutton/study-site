# Comments & Formatting

> **Remember:** Comments should explain **why**, not **what**: the code already says what it does. Prefer making the code clearer over adding a comment. For formatting, don't argue: use an automatic **formatter** and a **linter**, and run them on every save and in CI.

## Good comments explain why

```js
// Bad: repeats the code
// add 1 to count
count += 1

// Good: explains a decision the code can't
// The payment provider counts months from 0, so January is 0 here.
const providerMonth = date.getMonth()

// Good: warns about a non-obvious consequence
// Don't cache this: prices change during flash sales.
const price = await fetchPrice(productId)
```

Comments worth writing:

| Kind | Example |
|---|---|
| **Why** a decision was made | "We retry 3 times because the bank's API often times out under load." |
| **Warnings** | "This runs on every request: keep it fast." |
| **Links** to tickets, specs or bug reports | "See ticket SHOP-142 for the rounding rules." |
| **Doc comments** on public functions | what it does, its parameters, what it returns, what it throws |
| **TODOs** with an owner or ticket | `// TODO(SHOP-210): remove once all users have migrated` |

## Before writing a comment, try the code

Often a comment is covering for unclear code. Rename or extract instead:

```js
// Before: the comment explains a cryptic condition
// check if the user can get free delivery
if (user.orders > 10 && user.plan === 'gold' && !user.banned) { … }

// After: the name says it, so the comment can go
const qualifiesForFreeDelivery = user.orders > 10 && user.plan === 'gold' && !user.banned
if (qualifiesForFreeDelivery) { … }
```

## Doc comments

Public functions, especially in libraries and shared code, deserve a doc comment that editors show on hover:

```js
/**
 * Calculates the price including VAT.
 * @param {number} price - The price before VAT, in pounds.
 * @param {number} rate - The VAT rate as a decimal, e.g. 0.2 for 20%.
 * @returns {number} The price including VAT.
 */
function addVat(price, rate) {
  return price * (1 + rate)
}
```

```python
def add_vat(price: float, rate: float) -> float:
    """Return the price including VAT.

    price: the price before VAT, in pounds.
    rate: the VAT rate as a decimal, e.g. 0.2 for 20%.
    """
    return price * (1 + rate)
```

```swift
/// Calculates the price including VAT.
/// - Parameters:
///   - price: The price before VAT, in pounds.
///   - rate: The VAT rate as a decimal, e.g. 0.2 for 20%.
/// - Returns: The price including VAT.
func addVat(_ price: Double, rate: Double) -> Double {
    price * (1 + rate)
}
```

```csharp
/// <summary>Calculates the price including VAT.</summary>
/// <param name="price">The price before VAT, in pounds.</param>
/// <param name="rate">The VAT rate as a decimal, e.g. 0.2m for 20%.</param>
/// <returns>The price including VAT.</returns>
decimal AddVat(decimal price, decimal rate) => price * (1 + rate);
```

## Comments to delete

- **Commented-out code.** It's in version control if you ever need it; leaving it in just confuses readers ("Is this needed? Why was it removed?").
- **Out-of-date comments.** A comment that no longer matches the code is worse than none. Update or remove comments when you change code.
- **Journal comments** ("Changed by Sam, March"). That's what `git log` and `git blame` are for.

## Formatting: let the tools decide

Spacing, quotes, line length and bracket style matter for consistency, but they're not worth discussing in code review. Use tools:

| Language | Formatter (layout) | Linter (likely bugs and bad patterns) |
|---|---|---|
| JavaScript / TypeScript | **Prettier** | **ESLint** |
| Python | **Black** or **Ruff** (`ruff format`) | **Ruff**, Pylint |
| Swift | **swift-format**, SwiftFormat | **SwiftLint** |
| C# | `dotnet format` (driven by `.editorconfig`) | Roslyn analysers (built into the compiler) |

Set your editor to **format on save**, commit the tool's config file so everyone uses the same settings, and run the checks in **CI** so unformatted code can't be merged. (See [CI/CD Pipelines](/notes/devops/ci-cd-pipelines).)

> **Tip:** A **linter** catches real bugs, not just style: unused variables, `==` instead of `===`, a forgotten `await`, unreachable code. Read its warnings rather than silencing them.

## Quick recap

- Comment the **why**: decisions, warnings, links. Not the what.
- Prefer clearer names and small functions over explanatory comments.
- Delete commented-out code and out-of-date comments.
- Formatter + linter, on save and in CI.
