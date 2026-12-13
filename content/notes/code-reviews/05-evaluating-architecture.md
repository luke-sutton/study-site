# Evaluating Architecture

> **Remember:** Before reading line by line, **zoom out**: is this the right change, in the right **place**, with the right **shape**? Check that each part has **one clear job**, that **dependencies point the right way** (business logic doesn't depend on the database or the web framework), that it **fits the existing patterns**, and that it's **as simple as it can be**, neither under- nor over-engineered. Raise big design concerns **early and in conversation**, not in the 40th comment on a finished PR.

## Why zoom out first

The most expensive review comment is "this whole approach won't work", made after the author has spent a week polishing it. The most expensive **missing** comment is the same one, never made, so the problem ships and everyone builds on top of it.

Line-level issues (names, nesting) are cheap to fix at any time. **Design** issues get more expensive every day. So look at the shape of the change first:

1. Which files changed, and which **layers** are they in?
2. What new classes, modules, endpoints or tables appear?
3. What does the new code **depend on**, and what now depends on it?

## Questions to ask

| Area | Questions |
|---|---|
| **Responsibilities** | Does each class, module or function have one clear job? Could you describe it in one sentence without "and"? |
| **Location** | Is the code in the right layer and folder? Is business logic leaking into a controller, a Vue component or a SQL query? |
| **Dependencies** | Does business logic depend on details (the database, HTTP, a third-party SDK), or do the details depend on it? |
| **Consistency** | Does it follow the patterns the codebase already uses, or invent a new way to do something that already has one? |
| **Coupling** | If this changes, how many other places must change too? |
| **Simplicity** | Is there a simpler design that does the job? Is anything here for a future that may never come? |
| **Data** | Is the data model right? Are migrations safe for existing data? Who owns this data? |
| **Failure** | What happens when the database, network or a third-party service is slow or down? |
| **Performance** | Any queries in loops (N+1)? Unbounded lists? Work that should be cached or done in the background? |
| **Security** | Where are permissions checked? Does untrusted input reach anything that interprets it? |
| **Testability** | Can the important logic be tested without a database, a browser or the real clock? |
| **Operations** | Can we tell from logs and metrics if it's working in production? Can we roll it back? |

## Fixing an N+1 query

The most common performance finding in a review is a **query inside a loop**. One query loads a list, then the loop runs **one more query per item**: N + 1 queries in total.

```js
const orders = await db.query('SELECT * FROM orders')            // 1 query
for (const order of orders) {
  order.customer = await db.query(                               // + 1 per order
    'SELECT * FROM customers WHERE id = $1', [order.customer_id])
}
// 200 orders → 201 queries
```

It's fast with 5 test rows and slow with 5,000 real ones. Suggest loading the related rows **in one go**, either with a join:

```sql
SELECT o.*, c.name AS customer_name
FROM orders o
JOIN customers c ON c.id = o.customer_id;
```

or with a second query that fetches all the customers at once, matched up in code:

```sql
SELECT * FROM customers WHERE id IN (3, 7, 12);   -- every customer_id from the orders
```

Either way it's **2 queries at most**, however many orders there are. ORMs have a built-in way to do this: EF Core's `Include`, Django's `select_related` / `prefetch_related`, Prisma's `include`. An ORM can also hide an N+1: touching `order.Customer` inside a loop can quietly run a query each time.

## Database changes in safe steps

The running app and the database change at **different moments**: the migration runs, then the new code rolls out (and the old code may keep running for a while, or be rolled back). So a change that removes or renames something the old code uses breaks the app in between.

Renaming a column (`name` → `full_name`) safely takes several small deployments (often called **expand and contract**):

1. **Expand:** add the new `full_name` column, and copy the existing data across.
2. Deploy code that **writes to both** columns and reads the new one.
3. Check everything works, with nothing still reading `name`.
4. **Contract:** in a later deployment, drop the old `name` column.

In a review, look hard at migrations that **drop**, **rename** or change the type of a column or table: ask "what happens to the code that's running while this deploys?" and "can we roll this back?" Dropping a column also deletes its data for good, so check a backup exists.

## Separation of concerns: a common review finding

A very common design problem is **one place doing everything**. Here's an endpoint that validates input, calculates a price, talks to the database, charges a card and sends an email, all in one handler:

```text
POST /orders handler
 ├── validate the request
 ├── load products and calculate the total      ← business rules
 ├── INSERT INTO orders …                        ← data access
 ├── call the payment provider's SDK             ← external service
 └── build and send the confirmation email       ← another external service
```

It works, but it's hard to test (you need a database, a payment sandbox and an email server), hard to reuse (the mobile API needs the same pricing), and every change touches the same long function.

A reviewer might suggest splitting it by **responsibility**:

```text
OrdersEndpoint     → validates the request, calls the service, returns a response
OrderService       → the business rules: pricing, discounts, "can this be ordered?"
OrderRepository    → saves and loads orders (the only place with SQL / EF Core)
IPaymentGateway    → wraps the payment provider
IEmailSender       → wraps the email service
```

See [Application Architecture](/notes/architecture/application-architecture) and [Design Principles](/notes/architecture/design-principles) (SOLID) for the ideas behind this.

## Dependencies should point inwards

The core business logic should **not** know about the outside world. It receives what it needs, so the real database or email service can be swapped for a fake in a test:

```js
// The service receives what it needs, instead of creating it
function createOrderService({ saveOrder, sendEmail, today }) {
  return {
    place(order) {
      const placed = { ...order, placedOn: today() }
      saveOrder(placed)
      sendEmail(order.email, 'Thanks for your order')
      return placed
    },
  }
}

// In a test, pass in fakes: no database, no real email, a fixed date
const sent = []
const service = createOrderService({
  saveOrder: () => {},
  sendEmail: (to) => sent.push(to),
  today: () => '2026-03-01',
})

console.log(service.place({ id: 1, email: 'ann@example.com' }).placedOn)   // 2026-03-01
console.log(sent)                                                       // [ 'ann@example.com' ]
```

```python
# The service receives what it needs, instead of creating it
class OrderService:
    def __init__(self, save_order, send_email, today):
        self.save_order = save_order
        self.send_email = send_email
        self.today = today

    def place(self, order):
        placed = {**order, "placed_on": self.today()}
        self.save_order(placed)
        self.send_email(order["email"], "Thanks for your order")
        return placed


# In a test, pass in fakes: no database, no real email, a fixed date
sent = []
service = OrderService(
    save_order=lambda order: None,
    send_email=lambda to, subject: sent.append(to),
    today=lambda: "2026-03-01",
)

print(service.place({"id": 1, "email": "ann@example.com"})["placed_on"])   # 2026-03-01
print(sent)                                                              # ['ann@example.com']
```

```csharp
// In a test, pass in fakes: no database, no real email, a fixed date
var sent = new List<string>();
var service = new OrderService(
    saveOrder: _ => { },
    sendEmail: (to, subject) => sent.Add(to),
    today: () => new DateOnly(2026, 3, 1));

Console.WriteLine(service.Place(new Order(1, "ann@example.com")).PlacedOn?.ToString("yyyy-MM-dd")); // 2026-03-01
Console.WriteLine(string.Join(", ", sent));                                                         // ann@example.com

// The service receives what it needs, instead of creating it
class OrderService(Action<Order> saveOrder, Action<string, string> sendEmail, Func<DateOnly> today)
{
    public Order Place(Order order)
    {
        var placed = order with { PlacedOn = today() };
        saveOrder(placed);
        sendEmail(order.Email, "Thanks for your order");
        return placed;
    }
}

record Order(int Id, string Email, DateOnly? PlacedOn = null);
```

Warning signs in a diff:

- `new SqlConnection(…)`, `fetch(…)` or `DateTime.Now` deep inside business logic,
- a Vue component that builds SQL-like filters, or a SQL query that encodes business rules no one can find,
- a "shared" or "common" project that everything depends on and that keeps growing.

## Fit with the existing codebase

**Consistency** is a feature. If the codebase already has a way to do something (an API client, a validation approach, an error format), new code should use it, even if the author knows a slightly nicer way.

- "We already have `useFetch` in `src/composables`. Could this use it instead of a new `fetch` wrapper?"
- "Other endpoints return `ProblemDetails` for errors. This one returns `{ error: '…' }`, which the front end won't understand."

If the new way really **is** better, that's a team conversation: agree on it, then migrate deliberately, rather than having two ways for ever.

## Not too little, not too much

| Under-engineered | Over-engineered |
|---|---|
| Everything in one function or component | Interfaces with one implementation "in case we need another" |
| Copy-pasted logic in three places | A generic plugin framework for two use cases |
| Hard-coded values that will obviously change | Configuration for things that will never change |
| No error handling for the network failing | Five layers to save one row |

**YAGNI** ("You Aren't Gonna Need It"): build for today's real requirements, keeping the code **easy to change** when tomorrow's arrive. A good question for over-engineering is "what does this abstraction make easier **right now**?"

## Raising design concerns well

- **Early.** Encourage a short design note, a sketch or a draft PR for anything big, before the code is finished.
- **In conversation.** A five-minute call often beats twenty comments. Write the outcome back in the PR.
- **With reasons and alternatives.** "This couples checkout to the email provider; if we put it behind `IEmailSender` we can test it and swap providers later."
- **Proportionate.** Not every PR needs a perfect design. Agree what must change now and what can be a follow-up ticket.
- **Write down decisions.** An Architecture Decision Record (a short note: context, decision, consequences) stops the same debate happening again next month.

## Quick recap

- Zoom out before reading line by line; design problems get more expensive every day.
- Ask about responsibilities, location, dependencies, consistency, coupling, simplicity, data, failure, performance, security, testability and operations.
- Fix an N+1 query (a query inside a loop) with a join or one `WHERE id IN (…)` query.
- Rename or drop columns in safe steps (expand, then contract), so running code never breaks.
- Watch for one handler or component doing everything; suggest splitting by responsibility.
- Business logic shouldn't create its own database connections, HTTP clients or clock; pass them in.
- Follow existing patterns, or change them deliberately as a team.
- Avoid both under- and over-engineering (YAGNI); raise big concerns early, in conversation, with alternatives.
