# Improving Naming

> **Remember:** A good name tells the reader **what** something is or does, and often **why**, without making them read the code behind it. In a review, flag names that are **vague** (`data`, `handle`), **misleading** (`getUser` that also saves), **abbreviated** (`usrCnt`), **missing units** (`timeout`), or **inconsistent** with the rest of the codebase. Always suggest a **specific** alternative.

## Why naming matters so much in reviews

Code is read many more times than it's written, and names are most of what you read. A reviewer is the first person to read the code **without** the author's knowledge in their head, which makes them the perfect judge: if a name confused you, it'll confuse the next person too.

Renaming is also the **cheapest** improvement there is. Every editor can rename safely across a whole project (F2 in VS Code, Shift + F6 in JetBrains editors).

## The example, renamed

Here's the `calc` function from [Spotting Poor Code](/notes/code-reviews/spotting-poor-code) with **only** names and constants changed. The logic is identical, and the output is the same:

```js
const MEMBER_DISCOUNT_RATE = 0.1
const MEMBER_DISCOUNT_THRESHOLD = 100
const VAT_RATE = 0.2

function totalWithVat(order, isMember) {
  let total = 0
  for (const item of order.items) {
    total += item.price * item.quantity
  }
  if (isMember && total > MEMBER_DISCOUNT_THRESHOLD) {
    total -= total * MEMBER_DISCOUNT_RATE
  }
  total += total * VAT_RATE
  return Math.round(total * 100) / 100
}

console.log(totalWithVat({ items: [{ price: 60, quantity: 2 }] }, true))   // 129.6
```

```python
MEMBER_DISCOUNT_RATE = 0.1
MEMBER_DISCOUNT_THRESHOLD = 100
VAT_RATE = 0.2


def total_with_vat(order, is_member):
    total = 0
    for item in order["items"]:
        total += item["price"] * item["quantity"]
    if is_member and total > MEMBER_DISCOUNT_THRESHOLD:
        total -= total * MEMBER_DISCOUNT_RATE
    total += total * VAT_RATE
    return round(total, 2)


print(total_with_vat({"items": [{"price": 60, "quantity": 2}]}, True))   # 129.6
```

```csharp
const decimal MemberDiscountRate = 0.1m;
const decimal MemberDiscountThreshold = 100m;
const decimal VatRate = 0.2m;

static decimal TotalWithVat(Order order, bool isMember)
{
    decimal total = 0;
    foreach (var item in order.Items)
    {
        total += item.Price * item.Quantity;
    }
    if (isMember && total > MemberDiscountThreshold)
    {
        total -= total * MemberDiscountRate;
    }
    total += total * VatRate;
    return Math.Round(total, 2);
}

Console.WriteLine(TotalWithVat(new Order([new Item(60, 2)]), true));   // 129.60

record Item(decimal Price, int Quantity);
record Order(List<Item> Items);
```

Nothing clever happened, yet you can now read it like a sentence: "if they're a member and the total is over the threshold, take off the member discount, then add VAT". The questions a reviewer had to ask before are answered by the code itself.

## What to look for

| Problem | Example | Better | Why |
|---|---|---|---|
| **Vague** | `data`, `info`, `item`, `result`, `value` | `unpaidInvoices`, `searchResults` | Says **what** it holds |
| **Vague verbs** | `handle()`, `process()`, `manage()`, `doIt()` | `sendReminderEmails()`, `applyDiscount()` | Says what it **does** |
| **Abbreviated** | `usrCnt`, `calcTtl`, `btnClk` | `userCount`, `calculateTotal`, `onSaveClick` | Nobody has to decode it |
| **Single letters** (outside tiny loops) | `o`, `t`, `r` | `order`, `isMember`, `total` | Searchable and meaningful |
| **Missing units** | `timeout = 30`, `price`, `size` | `timeoutSeconds`, `priceInPence`, `fileSizeBytes` | Stops 30-seconds-or-milliseconds bugs |
| **Booleans that don't read as yes/no** | `status`, `member`, `flag` | `isActive`, `hasPaid`, `canEdit`, `shouldRetry` | Reads naturally in `if` |
| **Negative booleans** | `isNotDisabled`, `noErrors` | `isEnabled`, `isValid` | `if (!isNotDisabled)` is a puzzle |
| **Misleading** | `getUser()` that also writes to the database; `userList` that's a `Set` | `getOrCreateUser()`, `userIds` | The name must match the behaviour |
| **Type in the name** | `strName`, `arrUsers`, `IUserInterface` | `name`, `users` | The type system already says it |
| **Inconsistent** | `fetchOrders`, `getCustomers`, `loadProducts` in one module | Pick one verb for one idea | Readers assume different words mean different things |
| **Too long** | `listOfAllTheUsersWhoHaveNotYetPaidTheirInvoice` | `usersWithUnpaidInvoices` | Short enough to scan |

## Length should match scope

A name's length should grow with **how far** it travels:

- `i` is fine as a loop counter in a three-line loop.
- `total` is fine inside a ten-line function.
- A module-level constant or a public method needs a full, descriptive name, because it's read far from where it's defined.

## Use the language of the business

If the business says **"basket"**, **"booking"** or **"policyholder"**, use those exact words in the code, not `cart`, `reservation` or `customer`. Then developers and the rest of the team are talking about the same things. (In Domain-Driven Design this is called the **ubiquitous language**.)

## Follow the language's conventions

| Language | Variables and functions | Classes and types | Constants |
|---|---|---|---|
| JavaScript / TypeScript | `camelCase` | `PascalCase` | `UPPER_SNAKE_CASE` |
| Python | `snake_case` | `PascalCase` | `UPPER_SNAKE_CASE` |
| C# | `camelCase` (locals), `PascalCase` (methods, properties) | `PascalCase` | `PascalCase` |

See [Naming](/notes/clean-code/naming) in Clean Code for more.

## Writing a naming comment

Naming comments can feel picky, so make them **useful**:

1. Say what **confused** you, so it's clearly about the reader's experience, not taste.
2. Suggest a **specific** name.
3. Mark how much it matters (a **nit** for small things; see [Giving & Receiving Feedback](/notes/code-reviews/giving-and-receiving-feedback)).

> **suggestion:** I read `process(order)` as "process the payment", but it actually reserves the stock. Would `reserveStock(order)` be clearer?

> **nit:** `timeout` → `timeoutMs`? I had to check the docs to see it was milliseconds.

> **question:** `activeUsers` here also includes suspended accounts. Is that intended? If so, maybe `nonDeletedUsers`.

Don't argue for ages about two **reasonable** names. If both are clear, the author's choice wins.

## Quick recap

- Names are most of what readers read; renaming is the cheapest improvement.
- Flag vague, abbreviated, misleading, unit-less, negative and inconsistent names.
- Booleans read as questions: `isActive`, `hasPaid`, `canEdit`.
- Length matches scope; use the business's own words; follow the language's conventions.
- In comments: say what confused you, suggest a specific name, and mark small ones as nits.
