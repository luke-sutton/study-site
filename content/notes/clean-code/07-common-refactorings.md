# Common Refactorings

> **Remember:** Most cleaning up uses a handful of small, named refactorings: **rename**, **extract function**, **extract variable**, **inline**, **replace magic number with constant**, **replace nested conditionals with guard clauses**, **replace conditional with a lookup**, and **introduce parameter object**. Learn their names; editors automate many of them.

## Rename

Change a name to say what something really is. The single most useful refactoring. Use the editor's Rename command so every use changes together.

```js
let d = 7          // before
let daysUntilExpiry = 7   // after
```

## Extract function

Move a chunk of code into its own well-named function. Do it when a block needs a comment to explain it, is repeated, or is at a lower level of detail than its surroundings.

```js
// Before
function printInvoice(invoice) {
  console.log(`Invoice ${invoice.id}`)
  // work out the total
  let total = 0
  for (const line of invoice.lines) total += line.price * line.quantity
  console.log(`Total: £${total.toFixed(2)}`)
}

// After
function invoiceTotal(invoice) {
  return invoice.lines.reduce((sum, line) => sum + line.price * line.quantity, 0)
}

function printInvoice(invoice) {
  console.log(`Invoice ${invoice.id}`)
  console.log(`Total: £${invoiceTotal(invoice).toFixed(2)}`)
}
```

## Extract variable

Give a complicated expression a name:

```python
# Before
if user["age"] >= 18 and user["country"] in ("GB", "IE") and not user["banned"]:
    show_offer()

# After
is_eligible_for_offer = user["age"] >= 18 and user["country"] in ("GB", "IE") and not user["banned"]
if is_eligible_for_offer:
    show_offer()
```

## Inline

The opposite of extracting: remove a variable or function that adds nothing, because its name says no more than its body.

```js
// Before
function isAdult(age) { return age >= 18 }
const result = isAdult(age)
return result

// After: the variable added nothing (the function, which names a rule, stays)
return isAdult(age)
```

## Replace magic number with a named constant

```csharp
// Before
if (password.Length < 12) return false;

// After
const int MinPasswordLength = 12;
if (password.Length < MinPasswordLength) return false;
```

## Replace nested conditionals with guard clauses

Handle the special cases first and return early, so the main logic isn't buried. See the full example in [Functions](/notes/clean-code/functions).

```csharp
// Before
double Discount(User? user)
{
    if (user != null)
    {
        if (user.IsMember)
        {
            return 0.1;
        }
        else
        {
            return 0;
        }
    }
    else
    {
        return 0;
    }
}

// After
double Discount(User? user)
{
    if (user is null || !user.IsMember) return 0;
    return 0.1;
}
```

## Replace a conditional with a lookup

A long `if`/`else if` or `switch` that just maps one value to another is clearer as data:

```js
// Before
function shippingDays(method) {
  if (method === 'standard') return 5
  else if (method === 'express') return 2
  else if (method === 'next-day') return 1
  else return 7
}

// After
const SHIPPING_DAYS = { standard: 5, express: 2, 'next-day': 1 }

function shippingDays(method) {
  return SHIPPING_DAYS[method] ?? 7
}
```

> **Gotcha:** Use `??` here, not `||`. If one of the values is `0` (say, `collect: 0`), `|| 7` would wrongly give 7. See [Tidy-ups that quietly change behaviour](/notes/clean-code/refactoring-step-by-step#tidy-ups-that-quietly-change-behaviour).

When each case has **different behaviour** (not just a different value), the object-oriented version of this is "replace conditional with polymorphism": give each type its own class with its own method. See [Architecture](/notes/architecture).

## Introduce parameter object

When several parameters always travel together, group them:

```python
# Before
def search_hotels(city, check_in, check_out, adults, children): ...

# After
from dataclasses import dataclass
from datetime import date

@dataclass
class Stay:
    city: str
    check_in: date
    check_out: date
    adults: int
    children: int = 0

def search_hotels(stay: Stay): ...
```

## Remove dead code

Unused functions, unreachable branches, commented-out blocks and settings nobody reads: delete them. Version control keeps the history, and everyone reading the code afterwards will thank you. Editors and linters highlight unused code for you.

## Editor shortcuts

| Refactoring | VS Code | JetBrains (Rider, PyCharm, WebStorm) |
|---|---|---|
| Rename | F2 | Shift + F6 |
| Extract function / method | Ctrl/Cmd + . then "Extract…" | Ctrl/Cmd + Alt + M |
| Extract variable | Ctrl/Cmd + . then "Extract…" | Ctrl/Cmd + Alt + V |
| Inline | Ctrl/Cmd + . then "Inline…" | Ctrl/Cmd + Alt + N |

## Quick recap

- Rename and extract function are the workhorses.
- Extract variables to name complex conditions; inline things that add nothing.
- Named constants for magic numbers; guard clauses for nesting; lookups for value-mapping `if` chains.
- Group parameters that travel together; delete dead code.
