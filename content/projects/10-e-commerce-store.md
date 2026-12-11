---
level: 3
time: 6–8 weekends
stack: Vue, .NET, SQL Server, Stripe (test mode), background jobs, caching
summary: An online shop with product catalogue, basket, checkout with Stripe test payments, order history and an admin dashboard.
---
# E-commerce Store

> **Remember:** Shops are about **correctness under pressure**: prices and stock must be right, payments must never be charged twice, and orders must survive failures. Move money and stock with **transactions**, **idempotency** and **webhooks**, not hope.

## Overview

A shop for a fictional brand. Customers browse a catalogue, add items to a basket, check out with **Stripe in test mode**, receive an order confirmation email, and see their order history. Admins manage products, stock and orders.

**User stories**

- As a shopper, I can browse by category, search and filter, and see product details.
- As a shopper, my basket persists, and I can check out as a guest or logged-in user.
- As a shopper, I'm never charged twice, even if I click "Pay" twice or my connection drops.
- As an admin, I can manage products and stock and update order status (paid → shipped).

## What you'll learn

- Transactions and concurrency — [Functions, Transactions & Concurrency](/notes/mssql/functions-transactions-and-concurrency)
- Stored procedures for stock changes — [Stored Procedures](/notes/mssql/stored-procedures)
- Caching and background work — [Caching](/notes/dotnet/caching), [Background Services](/notes/dotnet/background-services)
- REST design, idempotency, external APIs — [APIs & Real-time (.NET)](/notes/dotnet/apis-and-real-time)
- State machines for order status — [Design Patterns](/notes/architecture/design-patterns)

## Core features

- [ ] Catalogue with categories, search, filters and product pages
- [ ] Basket stored server-side (guest basket via cookie, merged on login)
- [ ] Checkout: address, shipping method, order summary
- [ ] Stripe Checkout or Payment Intents in test mode
- [ ] Webhook endpoint that marks orders paid (verified signature)
- [ ] Stock reserved/decremented safely — no overselling
- [ ] Order confirmation email (background job)
- [ ] Order history for customers; admin order management with status changes
- [ ] Product images and cached catalogue pages

## Step-by-step plan

### Step 1 — Model money and orders carefully

```text
Products(Id, Name, Slug, PriceInPence INT, Stock INT, IsActive)
Baskets(Id, UserId NULL, CreatedAt) / BasketItems(BasketId, ProductId, Quantity)
Orders(Id, UserId NULL, Email, Status, TotalInPence, PaymentIntentId UNIQUE, CreatedAt)
OrderLines(OrderId, ProductId, ProductName, UnitPriceInPence, Quantity)   ← copy name and price at purchase time
```

Store money as **integer pence** (or `decimal`), and **copy** prices into order lines so later price changes don't alter old orders.

### Step 2 — Catalogue and basket

Cache catalogue queries (output caching or `HybridCache`) and invalidate on product changes. Recalculate basket totals on the **server** from current prices — never trust prices from the browser.

### Step 3 — Checkout flow

```text
1. POST /api/checkout  → validate basket, create Order (Status = Pending), create a Stripe PaymentIntent
                          with an idempotency key, return the client secret
2. Browser confirms payment with Stripe.js
3. Stripe calls POST /api/webhooks/stripe  → verify signature → mark Order Paid (only if still Pending)
                                          → decrement stock → queue confirmation email
```

### Step 4 — Prevent overselling

Decrement stock atomically: `UPDATE Products SET Stock = Stock - @Qty WHERE Id = @Id AND Stock >= @Qty` and check rows affected — inside the same transaction as the order update. A stored procedure is a good home for this.

### Step 5 — Webhooks done right

- Verify the Stripe signature with the webhook secret.
- Webhooks can arrive **more than once** and **out of order** — make the handler idempotent (`UPDATE Orders SET Status = 'Paid' WHERE Id = @Id AND Status = 'Pending'`).
- Return 200 quickly; do slow work (emails) in a background job.

### Step 6 — Order status as a state machine

Pending → Paid → Shipped → Delivered (and Cancelled/Refunded). Reject invalid transitions in one place (State pattern).

### Step 7 — Admin, tests and deployment

Admin area with role-based authorization. Integration tests for checkout and webhooks (Stripe CLI can forward test webhooks locally). Deploy API + database + front end; use Stripe **test keys** stored as secrets.

## Tips & gotchas

> **Gotcha:** Never calculate the final price in the browser. The server decides prices, discounts and totals.

> **Tip:** Use Stripe's **test cards** (e.g. `4242 4242 4242 4242`) and the Stripe CLI (`stripe listen --forward-to localhost:5001/api/webhooks/stripe`).

- Don't mark an order paid when the browser redirects back — only when the **webhook** confirms it.
- Log every payment event with the order ID for debugging.

## Stretch goals

- Discount codes with rules (Strategy pattern).
- Product reviews and ratings.
- Inventory reservations that expire if checkout isn't completed.
- Sales dashboard with charts from SQL views.

## Show it off

- Talking points: money as integers, server-side pricing, idempotent payments and webhooks, preventing overselling, order state machine.
