# Refactoring Step by Step

> **Remember:** **Refactoring** means changing the **structure** of code **without changing what it does**. Do it safely: make sure **tests** cover the behaviour first, take **small steps**, run the tests after **each** step, and **commit** often. Never mix a refactor with a behaviour change in the same step.

## What refactoring is (and isn't)

| Refactoring | Not refactoring |
|---|---|
| renaming a variable | fixing a bug |
| extracting a function | adding a feature |
| replacing nested `if`s with guard clauses | changing what the output looks like |
| removing duplication | "rewriting it all from scratch" |

The behaviour stays **exactly** the same. That's what makes it safe, and it's how you know when a step went wrong: a test fails.

## The safety rules

1. **Have tests first.** If there are none, write **characterisation tests**: tests that record what the code does **now** (even if it's odd), so you'll notice if anything changes.
2. **Take tiny steps.** Rename one thing. Extract one function. Then run the tests.
3. **Run the tests after every step.** If one fails, undo the last step (it was small, so that's easy) and try again.
4. **Commit after each working step**, so you can always get back to green.
5. **Keep refactoring and behaviour changes separate.** Refactor first to make the change easy, commit, then make the change.

> **Tip:** Your editor's built-in refactoring tools (**Rename**, **Extract Function / Method**, **Extract Variable**, **Inline**) make these steps for you and can't make typos. Use them.

## A worked example

This function works, but it's hard to read: short names, an index loop, nested `if`s and string gluing.

```js
function process(data) {
  let t = 0
  let c = 0
  for (let i = 0; i < data.length; i++) {
    if (data[i].status === 'paid') {
      if (data[i].total > 0) {
        t = t + data[i].total
        c++
      }
    }
  }
  let a = 0
  if (c > 0) a = t / c
  return 'Paid orders: ' + c + ', revenue: ' + t.toFixed(2) + ', average: ' + a.toFixed(2)
}
```

```python
def process(data):
    t = 0
    c = 0
    for i in range(len(data)):
        if data[i]["status"] == "paid":
            if data[i]["total"] > 0:
                t = t + data[i]["total"]
                c += 1
    a = 0
    if c > 0:
        a = t / c
    return "Paid orders: " + str(c) + ", revenue: " + format(t, ".2f") + ", average: " + format(a, ".2f")
```

```swift
import Foundation   // for String(format:)

func process(_ data: [Order]) -> String {
    var t = 0.0
    var c = 0
    for i in 0..<data.count {
        if data[i].status == "paid" {
            if data[i].total > 0 {
                t = t + data[i].total
                c += 1
            }
        }
    }
    var a = 0.0
    if c > 0 { a = t / Double(c) }
    return "Paid orders: " + String(c) + ", revenue: " + String(format: "%.2f", t) + ", average: " + String(format: "%.2f", a)
}
```

```csharp
string Process(List<Order> data)
{
    decimal t = 0;
    int c = 0;
    for (int i = 0; i < data.Count; i++)
    {
        if (data[i].Status == "paid")
        {
            if (data[i].Total > 0)
            {
                t = t + data[i].Total;
                c++;
            }
        }
    }
    decimal a = 0;
    if (c > 0) a = t / c;
    return "Paid orders: " + c + ", revenue: " + t.ToString("F2") + ", average: " + a.ToString("F2");
}
```

For these orders it returns `Paid orders: 2, revenue: 60.00, average: 30.00`:

```text
{ status: 'paid', total: 20 }, { status: 'pending', total: 15 }, { status: 'paid', total: 40 }, { status: 'paid', total: 0 }
```

**Step 0, a safety net.** Write a test that checks that exact output for those orders (plus one for an empty list, which should give an average of `0.00`). Run it: green.

**Step 1, rename.** `process` → `paidOrdersSummary`, `data` → `orders`, `t` → `revenue`, `c` → `count`, `a` → `average`. Run the tests: green. Commit.

**Step 2, simpler loop.** Replace the index loop with a `for…of` / `for … in` loop over the orders. Green. Commit.

**Step 3, merge the nested ifs and name the rule.** Both conditions together mean "this order counts as paid", so extract `isPaid(order)`. Green. Commit.

**Step 4, extract the average.** Move the "divide, unless there's nothing to divide by" logic into `average(numbers)` with a guard clause. Green. Commit.

**Step 5, build the text clearly.** Replace string gluing with a template string / f-string / interpolation. Green. Commit.

The result does exactly the same thing:

```js
function isPaid(order) {
  return order.status === 'paid' && order.total > 0
}

function average(numbers) {
  if (numbers.length === 0) return 0
  return numbers.reduce((sum, n) => sum + n, 0) / numbers.length
}

function paidOrdersSummary(orders) {
  const totals = orders.filter(isPaid).map((order) => order.total)
  const revenue = totals.reduce((sum, total) => sum + total, 0)
  return `Paid orders: ${totals.length}, revenue: ${revenue.toFixed(2)}, average: ${average(totals).toFixed(2)}`
}
```

```python
def is_paid(order):
    return order["status"] == "paid" and order["total"] > 0


def average(numbers):
    if not numbers:
        return 0
    return sum(numbers) / len(numbers)


def paid_orders_summary(orders):
    totals = [order["total"] for order in orders if is_paid(order)]
    return (f"Paid orders: {len(totals)}, revenue: {sum(totals):.2f}, "
            f"average: {average(totals):.2f}")
```

```swift
import Foundation   // for String(format:)

func isPaid(_ order: Order) -> Bool {
    order.status == "paid" && order.total > 0
}

func average(_ numbers: [Double]) -> Double {
    guard !numbers.isEmpty else { return 0 }
    return numbers.reduce(0, +) / Double(numbers.count)
}

func paidOrdersSummary(_ orders: [Order]) -> String {
    let totals = orders.filter(isPaid).map(\.total)
    let revenue = totals.reduce(0, +)
    return "Paid orders: \(totals.count), revenue: \(String(format: "%.2f", revenue)), "
        + "average: \(String(format: "%.2f", average(totals)))"
}
```

```csharp
bool IsPaid(Order order) => order.Status == "paid" && order.Total > 0;

decimal Average(List<decimal> numbers) =>
    numbers.Count == 0 ? 0 : numbers.Sum() / numbers.Count;

string PaidOrdersSummary(List<Order> orders)
{
    var totals = orders.Where(IsPaid).Select(order => order.Total).ToList();
    return $"Paid orders: {totals.Count}, revenue: {totals.Sum():F2}, average: {Average(totals):F2}";
}
```

Each piece now has a name that says what it does, `isPaid` and `average` can be tested and reused on their own, and the empty-list guard is obvious. Five small, boring steps, each one safe.

## When to refactor

- **Before a change:** "make the change easy, then make the easy change". Tidy the area you're about to work in.
- **During code review**, when a reviewer finds something hard to follow.
- **When you notice a smell** in code you're working on (the Boy Scout rule).

When **not** to: code that works and nobody needs to touch, or right before a deadline without tests. And never as an excuse for a big-bang rewrite.

## Quick recap

- Refactoring changes structure, never behaviour.
- Tests first (characterisation tests if needed), tiny steps, run tests each time, commit often.
- Use the editor's refactoring tools.
- Refactor before making a change; keep refactors and behaviour changes in separate commits.
