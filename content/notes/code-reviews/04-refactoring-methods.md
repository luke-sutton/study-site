# Refactoring Methods

> **Remember:** **Refactoring** changes how code is **structured** without changing what it **does**. In a review, suggest refactors that make a function easier to read, test or change: **extract** well-named functions, use **guard clauses** instead of nesting, replace **flag arguments**, group long parameter lists into an **object**, and keep **queries** separate from **commands**. Ask for small, safe steps backed by tests, and don't hold up a working change for a big rewrite.

## What a refactoring suggestion is

A reviewer often sees a function that works but could be **clearer**. Suggesting a refactor means proposing a specific, safe restructuring, with a reason:

> **suggestion:** Could we extract the discount rule into `memberDiscount(amount)`? Then `totalWithVat` reads as three steps, and the discount rule can be tested on its own.

The behaviour must stay **exactly** the same. That's why tests matter: they prove nothing changed (see [Refactoring Step by Step](/notes/clean-code/refactoring-step-by-step)).

## The example, refactored

Continuing the example from [Improving Naming](/notes/code-reviews/improving-naming): each step of the calculation becomes a small function with a name, and the main function reads like a summary. Passing a `customer` object instead of a `true`/`false` flag also makes the call site readable.

```js
const MEMBER_DISCOUNT_RATE = 0.1
const MEMBER_DISCOUNT_THRESHOLD = 100
const VAT_RATE = 0.2

const subtotal = (items) => items.reduce((sum, item) => sum + item.price * item.quantity, 0)

const memberDiscount = (amount) =>
  amount > MEMBER_DISCOUNT_THRESHOLD ? amount * MEMBER_DISCOUNT_RATE : 0

const roundToPence = (amount) => Math.round(amount * 100) / 100

function totalWithVat(order, customer) {
  const beforeDiscount = subtotal(order.items)
  const discount = customer.isMember ? memberDiscount(beforeDiscount) : 0
  const afterDiscount = beforeDiscount - discount
  return roundToPence(afterDiscount * (1 + VAT_RATE))
}

console.log(totalWithVat({ items: [{ price: 60, quantity: 2 }] }, { isMember: true }))   // 129.6
console.log(totalWithVat({ items: [{ price: 60, quantity: 2 }] }, { isMember: false }))  // 144
```

```python
MEMBER_DISCOUNT_RATE = 0.1
MEMBER_DISCOUNT_THRESHOLD = 100
VAT_RATE = 0.2


def subtotal(items):
    return sum(item["price"] * item["quantity"] for item in items)


def member_discount(amount):
    return amount * MEMBER_DISCOUNT_RATE if amount > MEMBER_DISCOUNT_THRESHOLD else 0


def round_to_pence(amount):
    return round(amount, 2)


def total_with_vat(order, customer):
    before_discount = subtotal(order["items"])
    discount = member_discount(before_discount) if customer["is_member"] else 0
    after_discount = before_discount - discount
    return round_to_pence(after_discount * (1 + VAT_RATE))


print(total_with_vat({"items": [{"price": 60, "quantity": 2}]}, {"is_member": True}))   # 129.6
print(total_with_vat({"items": [{"price": 60, "quantity": 2}]}, {"is_member": False}))  # 144.0
```

```csharp
const decimal MemberDiscountRate = 0.1m;
const decimal MemberDiscountThreshold = 100m;
const decimal VatRate = 0.2m;

static decimal Subtotal(IEnumerable<Item> items) => items.Sum(item => item.Price * item.Quantity);

static decimal MemberDiscount(decimal amount) =>
    amount > MemberDiscountThreshold ? amount * MemberDiscountRate : 0;

static decimal RoundToPence(decimal amount) => Math.Round(amount, 2);

static decimal TotalWithVat(Order order, Customer customer)
{
    decimal beforeDiscount = Subtotal(order.Items);
    decimal discount = customer.IsMember ? MemberDiscount(beforeDiscount) : 0;
    decimal afterDiscount = beforeDiscount - discount;
    return RoundToPence(afterDiscount * (1 + VatRate));
}

Console.WriteLine(TotalWithVat(new Order([new Item(60, 2)]), new Customer(IsMember: true)));    // 129.60
Console.WriteLine(TotalWithVat(new Order([new Item(60, 2)]), new Customer(IsMember: false)));   // 144.0

record Item(decimal Price, int Quantity);
record Order(List<Item> Items);
record Customer(bool IsMember);
```

What a reviewer gains:

- `memberDiscount` and `subtotal` can each be **tested** with a couple of numbers.
- A change to the discount rule touches **one small function**.
- The order of operations (discount **before** VAT) is now visible in four lines, so it's easy to ask "is that right?"

## Refactorings to suggest

| Smell in the diff | Suggest | Before → after |
|---|---|---|
| A long function with "step" comments | **Extract function** | `// validate` + 15 lines → `validateBooking(booking)` |
| Deeply nested `if`s | **Guard clauses** (return early) | `if (user) { if (user.active) { … } }` → `if (!user \|\| !user.active) return` |
| `send(email, true)` | **Replace flag argument** | `send(email, true)` → `sendUrgent(email)` / `send(email, { urgent: true })` |
| Five-plus parameters | **Introduce parameter object** | `book(name, from, to, adults, children)` → `book(bookingRequest)` |
| A complicated condition | **Extract a well-named variable or function** | `if (age >= 18 && !banned && verified)` → `if (canPlaceBet(user))` |
| The same lines in several places | **Extract and reuse** | Three copies of date formatting → `formatOrderDate(date)` |
| A `switch` that maps values | **Replace with a lookup** | `switch (code) { case 'GB': return '£' … }` → `CURRENCY_SYMBOLS[code]` |
| A function that returns data **and** changes state | **Separate query from command** | `getNextId()` that increments → `peekNextId()` + `reserveId()` |
| A temporary variable used once | **Inline it** | `const result = isAdult(age); return result` → `return isAdult(age)` |
| Logic that mostly uses another object's data | **Move function** | `invoiceTotal(order)` in a utils file → `order.total()` |

[Common Refactorings](/notes/clean-code/common-refactorings) in Clean Code shows each one with code.

### Guard clauses in a review

Nesting is one of the most common things to comment on:

```js
// Before: the main logic is buried three levels deep
function refund(order, user) {
  if (user) {
    if (user.canRefund) {
      if (order.status === 'paid') {
        return issueRefund(order)
      }
    }
  }
  return null
}

// After: handle the "no" cases first, then the main path is flat
function refund(order, user) {
  if (!user || !user.canRefund) return null
  if (order.status !== 'paid') return null
  return issueRefund(order)
}
```

## How much to ask for

A pull request has a **purpose**, and a review shouldn't turn into a rewrite of everything nearby. A rough guide:

| Situation | Reasonable request |
|---|---|
| The **new** code is hard to follow | Ask for it to be improved in this PR |
| A small, safe tidy-up next to the change | Suggest it; fine either way |
| Old code nearby is messy, but untouched | A **follow-up** ticket or PR, not a blocker |
| You'd have designed it differently, but this works and is clear | Say so as a thought, then approve |
| A big restructure is needed | Talk about it **outside** the PR (a design chat), and agree on a plan |

> **Tip:** "Leave the campsite cleaner than you found it" (the Boy Scout Rule) is a good habit for **authors**. As a **reviewer**, be careful not to make every PR carry the cost of old problems.

## Ask for refactors safely

- **Tests first.** If the code being restructured has no tests, suggest adding them before (or in the same PR as) the refactor.
- **Separate commits or PRs.** A refactor and a behaviour change mixed together are hard to review. "Refactor only, no behaviour change" is a lovely PR to review.
- **Use the editor's refactoring tools** (Rename, Extract Method) rather than editing by hand; they don't make typos.
- **Small steps.** Many small, safe changes beat one big risky one.

## Quick recap

- Refactoring changes structure, never behaviour; tests prove it.
- Suggest extracting named functions, guard clauses instead of nesting, objects instead of flags and long parameter lists, separating queries from commands, and lookups instead of mapping `switch`es.
- Explain the benefit: easier to read, test or change.
- Ask for improvements to the new code; push big or unrelated clean-ups to follow-up work.
- Keep refactors separate from behaviour changes, backed by tests, in small steps.
