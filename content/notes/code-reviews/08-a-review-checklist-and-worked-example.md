# A Review Checklist & Worked Example

> **Remember:** A short **checklist** makes reviews consistent and stops you forgetting the important things: **purpose**, **correctness**, **security**, **design**, **readability**, **tests** and **operations**. Use it as a prompt, not a form to fill in. Then practise on real code: read the description, zoom out, read the diff, run it if needed, and leave a small number of clear, labelled comments.

## The checklist

### Before you start
- [ ] I understand **what** the change is for and **why** (description, ticket, screenshots).
- [ ] The PR is a reasonable **size** and has **one purpose**.
- [ ] Automated checks (build, tests, linter, scanners) are **green**.

### Correctness
- [ ] It does what the description says.
- [ ] Edge cases: empty, one item, `null`/missing, zero, negative, very large, duplicates.
- [ ] Errors are handled: what if the network, database or third-party service fails? Is data left half-updated?
- [ ] Async code awaits what it should; no race conditions.
- [ ] Dates and times use the right time zone; money avoids floating-point rounding problems.

### Security
- [ ] Input is validated on the server.
- [ ] No strings built into SQL, shell commands, file paths or HTML.
- [ ] Every endpoint checks **who** the user is and whether they may access **this** record.
- [ ] No secrets in code or config; nothing sensitive in logs.
- [ ] New dependencies are trustworthy and necessary.

### Design
- [ ] The code is in the right place and layer, and follows existing patterns.
- [ ] Each unit has one clear job; no unnecessary coupling.
- [ ] As simple as possible: no speculative abstractions, no copy-paste.
- [ ] No obvious performance traps (queries in loops, unbounded lists).
- [ ] Database changes are safe for existing data and can be rolled out without downtime.

### Readability
- [ ] Names say what things are and do.
- [ ] Functions are short and flat enough to follow; no deep nesting.
- [ ] No magic numbers, dead code or commented-out code.
- [ ] Comments explain **why** where it isn't obvious.

### Tests
- [ ] New behaviour has tests; a bug fix has a test that would have caught it.
- [ ] Tests cover the edge cases and error paths, not just the happy path.
- [ ] Test names describe behaviour.

### Operations
- [ ] Useful logging for failures (without secrets or personal data).
- [ ] Configuration and feature flags are documented.
- [ ] It can be deployed and rolled back safely; docs/README updated if setup changed.

## Worked example

### The pull request

> **Add discount codes at checkout**
>
> Customers can now enter a discount code. If it's valid, the percentage is taken off the basket total.
>
> **How to test:** add items, enter `SPRING10` at checkout, see 10% off.

```js
// routes/checkout.js
router.post('/apply-discount', async (req, res) => {
  const code = req.body.code
  const basket = await db.query(`SELECT * FROM baskets WHERE id = ${req.body.basketId}`)
  const rows = await db.query(`SELECT * FROM discounts WHERE code = '${code}'`)
  try {
    if (rows.length > 0) {
      const d = rows[0]
      if (d.expires > new Date()) {
        if (d.uses < 100) {
          basket.total = basket.total - basket.total * (d.percent / 100)
          await db.query(`UPDATE baskets SET total = ${basket.total} WHERE id = ${basket.id}`)
          await db.query(`UPDATE discounts SET uses = uses + 1 WHERE code = '${code}'`)
          res.json({ total: basket.total })
        }
      }
    }
  } catch (e) {}
})
```

### Step 1: understand and zoom out

The goal is clear and the change is small: one new endpoint. But straight away the shape raises a design question: the **route handler** does everything (data access, the discount rule, the update). The rest of the codebase, let's say, has a `BasketService`. That's worth a comment, but correctness and security come first.

### Step 2: read the diff with the checklist

Going through the code with the checklist in mind turns up:

| Line(s) | Finding | Checklist area |
|---|---|---|
| Queries | Input joined straight into SQL (`'${code}'`, `${req.body.basketId}`) | Security: SQL injection |
| `basketId` from the body | Any user can apply a discount to **any** basket | Security: access control |
| `db.query` result | `basket` is a list of rows, not a basket, so `basket.total` is `undefined` | Correctness |
| Nested `if`s | When the code is missing, expired or used up, **no response is sent**; the request hangs | Correctness, readability |
| `catch (e) {}` | Errors are silently swallowed | Correctness, operations |
| `100` | Magic number: what is it? Is the limit per code? | Readability |
| `uses < 100` then `uses + 1` | Two requests at once can both pass the check: a race condition | Correctness |
| Applying twice | Nothing stops the same code being applied again and again to the same basket | Correctness (business rule) |
| Discount stored as a new total | Floating-point money; and the original total is lost | Design |
| No tests | None of these cases are tested | Tests |

### Step 3: write the comments

Group related findings, put the most important first, and label each one. You don't need ten separate comments for ten findings:

> **issue (blocking):** the three queries join request values into SQL (`'${code}'`, `${req.body.basketId}`), so a code like `x' OR '1'='1` would match every discount. Could we use parameters (`db.query('… WHERE code = $1', [code])`)?

> **issue (blocking):** `basketId` comes from the request body and isn't checked against the signed-in user, so anyone could apply discounts to someone else's basket. Could we load the basket for `req.user.id` instead?

> **issue (blocking):** when the code doesn't exist, has expired or is used up, we never send a response, so the browser waits until it times out. The empty `catch` also hides any database error. Suggest returning a 422 with a message for invalid codes, and letting errors reach our error middleware.

> **question:** `db.query` returns an array of rows, so I think `basket.total` is `undefined` here. Have I misread it? A test for the happy path would show it either way.

> **issue (blocking):** what stops the same code being applied twice to one basket? Right now each call takes another 10% off.

> **suggestion:** could the rule live in `BasketService.applyDiscount(basket, code)`, like our other basket operations? Then the route just validates and responds, and the rule is easy to unit test. Storing the **discount** on the basket (rather than overwriting `total`) would also let us show "Discount −£4.00" and remove it later.

> **suggestion:** `100` → `MAX_DISCOUNT_USES`? Also, two requests at the same moment can both pass `uses < 100`. A single `UPDATE … SET uses = uses + 1 WHERE code = $1 AND uses < $2` and checking the affected row count would make it safe.

> **question:** are there tests coming for valid, expired, unknown, used-up and already-applied codes?

> **praise:** thanks for the clear description and test steps, it made this quick to understand.

Then choose **Request changes**, because there are blocking issues, and offer to pair on it if that would help.

### Step 4: re-review

When the author pushes changes, check each thread: is the fix right, and did it introduce anything new? Resolve the threads that are done, and approve once the blockers are fixed. Remaining suggestions can become follow-up tickets if the author and team agree.

## What the improved version might look like

```js
// routes/checkout.js
router.post('/apply-discount', requireLogin, async (req, res, next) => {
  try {
    const basket = await baskets.findForUser(req.user.id)
    const result = await basketService.applyDiscount(basket, String(req.body.code ?? ''))
    if (!result.ok) return res.status(422).json({ title: result.reason })
    res.json({ subtotal: result.subtotal, discount: result.discount, total: result.total })
  } catch (err) {
    next(err)   // logged and turned into a 500 by the error middleware
  }
})
```

The route is now short and readable: who's asking, what they want, what comes back. The rules (expiry, usage limit, one code per basket) live in `basketService`, with parameterised queries in the repository and unit tests for each case.

## Quick recap

- Use a checklist as a prompt: purpose, correctness, security, design, readability, tests, operations.
- Understand the goal, zoom out, then read the diff.
- Group findings, put blockers first, label every comment, and include praise.
- Request changes for real problems; re-review promptly and resolve finished threads.
