# Functions

> **Remember:** A good function is **small**, does **one thing**, has a **name that says what**, takes **few parameters**, and avoids **surprising side effects**. Use **guard clauses** to handle special cases first instead of nesting `if`s deeper and deeper.

## Small, and doing one thing

If you need the word "and" to describe a function ("it loads the file **and** validates it **and** saves it"), it's probably several functions. Small functions are easier to name, read, test and reuse.

A useful test: can you give it a short, accurate name? `validateEmail` is easy. `processStuff` is a warning sign.

## One level of detail

A function should read at one level. High-level steps shouldn't be mixed with low-level fiddly details:

```js
// Mixed levels: business steps and string fiddling side by side
function register(user) {
  if (!user.email.includes('@') || user.email.trim().length < 5) throw new Error('Bad email')
  saveUser(user)
  sendWelcomeEmail(user)
}

// One level: each step is a clear call; details live in their own functions
function registerUser(user) {
  validateEmail(user.email)
  saveUser(user)
  sendWelcomeEmail(user)
}
```

The second reads like a list of steps. If you need the details, you go to `validateEmail`.

## Guard clauses instead of nesting

Deeply nested `if`s push the real work far to the right and make you hold every condition in your head. Handle the special cases first and **return early**:

Before: the important line is buried four levels deep.

```js
function shippingCost(order) {
  if (order) {
    if (order.items.length > 0) {
      if (order.total < 50) {
        return 4.99
      } else {
        return 0
      }
    } else {
      return 0
    }
  } else {
    throw new Error('No order')
  }
}
```

After: guard clauses first, then the main rule. Each special case is handled and dealt with at the top, and the last line is the real rule:

```js
function shippingCost(order) {
  if (!order) throw new Error('No order')
  if (order.items.length === 0) return 0
  return order.total < 50 ? 4.99 : 0
}
```

```python
def shipping_cost(order):
    if order is None:
        raise ValueError("No order")
    if not order["items"]:
        return 0
    return 4.99 if order["total"] < 50 else 0
```

```csharp
decimal ShippingCost(Order? order)
{
    if (order is null) throw new ArgumentNullException(nameof(order));
    if (order.Items.Count == 0) return 0;
    return order.Total < 50 ? 4.99m : 0;
}
```

## Few parameters

Each parameter is something the caller must get right, in the right order. Three is plenty; more is a sign the function does too much, or that some parameters belong together.

```js
// Hard to call correctly: which number is which?
createBooking('Ann', 'ann@example.com', 2, 3, true, false)

// Group related values into one object with names
createBooking({
  name: 'Ann',
  email: 'ann@example.com',
  adults: 2,
  nights: 3,
  breakfast: true,
  parking: false,
})
```

Python solves the same problem with **named arguments** (`create_booking(name="Ann", adults=2)`), and C# has named arguments too (`CreateBooking(name: "Ann", adults: 2)`).

> **Gotcha:** A **boolean parameter** often means a function does two different things: `render(true)`. Prefer two clearly named functions, `renderPreview()` and `renderFinal()`, or at least a named option.

## Side effects and pure functions

A **side effect** is anything a function does besides returning a value: changing a variable outside itself, writing to a database, sending an email, printing.

A **pure function** has no side effects and always returns the same output for the same input. Pure functions are the easiest code there is to read, test and reuse:

```js
// Pure: same input, same output, changes nothing else
function addVat(price, rate) {
  return price * (1 + rate)
}

// Impure and surprising: the name says "get", but it also changes a global
let lastLookup = null
function getPrice(item) {
  lastLookup = item          // hidden side effect
  return item.price
}
```

You can't avoid side effects entirely (a program that never saves or shows anything is useless), but you can **keep them at the edges**: calculate with pure functions, then do the saving and sending in a few clearly named places.

## Command or question, not both

A function should either **do** something (a command: `saveOrder`) or **answer** something (a question: `isValid`, `calculateTotal`), not both. A question that secretly changes data surprises everyone who calls it.

## Handle errors clearly

When something goes wrong, clean code makes it **visible**:

- **Don't swallow errors.** An empty `catch` hides the failure, and the program carries on with missing or bad data.
- **Fail fast.** Check inputs at the start (a guard clause that throws) rather than letting a bad value cause a confusing error ten calls later.
- **Throw an error with a clear message** instead of returning a special value like `-1` that every caller must remember to check.
- **Only catch what you can handle.** If you can't do anything useful with an error, let it reach code that can (often a top-level handler that logs it).

Before: if the text isn't valid JSON, the error vanishes and the caller quietly gets `undefined`.

```js
function loadSettings(text) {
  try {
    return JSON.parse(text)
  } catch (e) {}
}
```

After: the failure is reported with a message that says what went wrong, so the caller (or the logs) can act on it:

```js
function loadSettings(text) {
  try {
    return JSON.parse(text)
  } catch (e) {
    throw new Error(`Settings are not valid JSON: ${e.message}`)
  }
}
```

```python
import json

def load_settings(text):
    try:
        return json.loads(text)
    except json.JSONDecodeError as e:
        raise ValueError(f"Settings are not valid JSON: {e}") from e
```

```csharp
using System.Text.Json;

static JsonDocument LoadSettings(string text)
{
    try
    {
        return JsonDocument.Parse(text);
    }
    catch (JsonException e)
    {
        throw new InvalidOperationException($"Settings are not valid JSON: {e.Message}", e);
    }
}
```

## Quick recap

- One function, one job, one level of detail, a clear name.
- Guard clauses and early returns instead of deep nesting.
- Few parameters; group related ones; avoid boolean flags.
- Prefer pure functions and keep side effects at the edges.
- Don't swallow errors: fail fast with a clear message, and only catch what you can handle.
