# Mocks, Stubs & Fakes

> **Remember:** A **test double** stands in for a real dependency (an email service, a database, the clock) so a unit test stays fast and repeatable. A **stub** returns canned answers, a **fake** is a simple working version, and a **mock** (or spy) records how it was called so you can check it. To use them, **pass dependencies in** rather than creating them inside your code.

## Why replace dependencies?

Imagine testing `placeOrder`, which sends a confirmation email. In a unit test you **don't** want to:

- send real emails,
- depend on a mail server being up,
- wait for the network.

So you pass in a **stand-in** for the mailer. This only works if the code **receives** the mailer instead of creating it itself. That's called **dependency injection**, and it's the single biggest thing that makes code testable.

```text
Hard to test:   placeOrder(order)          ← creates a real mailer inside
Easy to test:   placeOrder(order, mailer)  ← the caller (or a test) chooses the mailer
```

## Kinds of test double

| Double | What it does | Example |
|---|---|---|
| **Stub** | returns fixed answers | a weather service that always returns "sunny, 20°C" |
| **Fake** | a simple, working, in-memory version | a "database" that's just a list |
| **Spy / mock** | records calls so the test can check them | a mailer that remembers who it was asked to email |
| **Dummy** | passed in but never used | a placeholder argument |

People often call all of these "mocks". The important idea is the same: the test controls the dependency.

## Example: checking an email was sent

The code under test receives its mailer:

```js
// orders.js
export function placeOrder(order, mailer) {
  if (order.items.length === 0) throw new Error('Order is empty')
  mailer.send(order.email, `Order ${order.id} confirmed`)
  return { ...order, status: 'placed' }
}
```

```python
# orders.py
def place_order(order, mailer):
    if not order["items"]:
        raise ValueError("Order is empty")
    mailer.send(order["email"], f"Order {order['id']} confirmed")
    return {**order, "status": "placed"}
```

```csharp
// Shop/Orders.cs
public interface IMailer
{
    void Send(string to, string subject);
}

public record Order(int Id, string Email, List<string> Items, string Status = "new");

public static class Orders
{
    public static Order PlaceOrder(Order order, IMailer mailer)
    {
        if (order.Items.Count == 0) throw new InvalidOperationException("Order is empty");
        mailer.Send(order.Email, $"Order {order.Id} confirmed");
        return order with { Status = "placed" };
    }
}
```

The test passes in a mock and checks how it was used:

```js
// orders.test.js
import { it, expect, vi } from 'vitest'
import { placeOrder } from './orders.js'

it('emails the customer when an order is placed', () => {
  const mailer = { send: vi.fn() }              // a mock that records calls
  const order = { id: 7, email: 'ann@example.com', items: ['tea'] }

  const result = placeOrder(order, mailer)

  expect(result.status).toBe('placed')
  expect(mailer.send).toHaveBeenCalledWith('ann@example.com', 'Order 7 confirmed')
})

it('sends no email for an empty order', () => {
  const mailer = { send: vi.fn() }
  expect(() => placeOrder({ id: 8, email: 'bo@example.com', items: [] }, mailer)).toThrow()
  expect(mailer.send).not.toHaveBeenCalled()
})
```

```python
# test_orders.py
from unittest.mock import Mock

import pytest
from orders import place_order


def test_emails_the_customer_when_an_order_is_placed():
    mailer = Mock()                                # records every call
    order = {"id": 7, "email": "ann@example.com", "items": ["tea"]}

    result = place_order(order, mailer)

    assert result["status"] == "placed"
    mailer.send.assert_called_once_with("ann@example.com", "Order 7 confirmed")


def test_sends_no_email_for_an_empty_order():
    mailer = Mock()
    with pytest.raises(ValueError):
        place_order({"id": 8, "email": "bo@example.com", "items": []}, mailer)
    mailer.send.assert_not_called()
```

```csharp
// Shop.Tests/OrderTests.cs
using Xunit;

class SpyMailer : IMailer                    // a hand-written spy
{
    public List<(string To, string Subject)> Sent { get; } = new();
    public void Send(string to, string subject) => Sent.Add((to, subject));
}

public class OrderTests
{
    [Fact]
    public void EmailsTheCustomerWhenAnOrderIsPlaced()
    {
        var mailer = new SpyMailer();
        var order = new Order(7, "ann@example.com", new List<string> { "tea" });

        var result = Orders.PlaceOrder(order, mailer);

        Assert.Equal("placed", result.Status);
        Assert.Equal(("ann@example.com", "Order 7 confirmed"), Assert.Single(mailer.Sent));
    }

    [Fact]
    public void SendsNoEmailForAnEmptyOrder()
    {
        var mailer = new SpyMailer();
        Assert.Throws<InvalidOperationException>(() =>
            Orders.PlaceOrder(new Order(8, "bo@example.com", new List<string>()), mailer));
        Assert.Empty(mailer.Sent);
    }
}
```

C# tests often use **hand-written** spies like these: a few lines implementing the interface. Libraries such as **Moq** and **NSubstitute** (C#) generate them for you. JavaScript has `vi.fn()` (or `jest.fn()`), and Python has `unittest.mock`.

## Making a stub return a value

A mock that only records calls returns **nothing useful** when it's called. If the code under test uses the answer, tell the double what to return:

```js
import { vi } from 'vitest'

const getPrice = vi.fn()
console.log(getPrice('tea'))                 // undefined: the default

const prices = { get: vi.fn().mockReturnValue(5) }
console.log(prices.get('tea'))               // 5, whatever it's called with

const api = { load: vi.fn().mockResolvedValue({ temp: 20 }) }
console.log(await api.load())                // { temp: 20 }: for async code
```

```python
from unittest.mock import Mock

repo = Mock()
user = repo.find_user(42)
print("found" if user else "missing")        # found: a Mock returns another Mock

repo.find_user.return_value = None
print("found" if repo.find_user(42) else "missing")   # missing
```

```csharp
// A hand-written stub returns whatever you give it
class StubPrices : IPrices
{
    private readonly decimal _price;
    public StubPrices(decimal price) => _price = price;
    public decimal Get(string item) => _price;
}

var prices = new StubPrices(5m);
Console.WriteLine(prices.Get("tea"));        // 5
```

> **Gotcha:** The defaults differ. A `vi.fn()` returns `undefined`, so a missing `mockReturnValue` usually makes the test crash or fail. A Python `Mock()` returns **another `Mock`**, which is **truthy**, so `if user:` takes the "found" path even though you never set a user up. Always set `return_value` for anything your code checks.

To test what happens when a dependency **fails**, make the double throw: `vi.fn().mockRejectedValue(new Error('down'))` (async) or `mockImplementation(() => { throw new Error('down') })` in Vitest, `Mock(side_effect=ConnectionError())` in Python, or a hand-written stub that throws in C#. With **Moq**, the C# equivalents are `.Setup(p => p.Get("tea")).Returns(5m)` and `.Throws(...)`.

## Faking time

Code that reads the clock is hard to test ("is it before noon?"). The fix is the same: **pass the time in**.

```js
// Hard to test: depends on when the test runs
function greeting() {
  return new Date().getHours() < 12 ? 'Good morning' : 'Good afternoon'
}

// Easy to test: the caller provides the time
function greetingAt(date) {
  return date.getHours() < 12 ? 'Good morning' : 'Good afternoon'
}
console.log(greetingAt(new Date(2025, 0, 1, 9)))    // Good morning
```

Frameworks can also fake the clock for you, for example Vitest's `vi.useFakeTimers()` and `vi.setSystemTime()`.

## Don't overdo it

- **Mock what you don't own and what's slow:** networks, email, payments, the clock. Don't mock simple code of your own that's fast and predictable.
- **Too many mocks make brittle tests** that check how the code works instead of what it does. If a test needs five mocks, the code under test probably does too much.
- A mock only proves your code **calls** the dependency the way you think it should. **Integration tests** prove the real thing works (see the next page).

## Quick recap

- Pass dependencies in (dependency injection) so tests can swap them.
- Stub = canned answers; fake = simple working version; mock/spy = records calls.
- Set what a double returns (`mockReturnValue`, `return_value`): `vi.fn()` returns `undefined`, and a Python `Mock()` returns a truthy `Mock`.
- Fake slow or external things (network, email, time), not your own simple code.
- Lots of mocks is a sign the code is doing too much.
