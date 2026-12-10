# Logging & Print Debugging

> **Remember:** Printing values is a fast, honest way to see what code is really doing. **Label** every print, print **just before** the line that fails, and remove them afterwards. In real applications, use a **logger** with levels (debug, info, warning, error) instead of plain prints.

## Print debugging

Adding a print to see a value is called **print debugging** (or "printf debugging"). It's quick, works everywhere, and lets you see many values at once over time. Make the output easy to read:

```js
const basket = [{ name: 'tea', price: 3 }, { name: 'cake', price: 4 }]
let total = 0
for (const item of basket) {
  total += item.price
  console.log('after', item.name, { total })   // label + value
}
// after tea { total: 3 }
// after cake { total: 7 }
```

```python
basket = [{"name": "tea", "price": 3}, {"name": "cake", "price": 4}]
total = 0
for item in basket:
    total += item["price"]
    print(f"after {item['name']}: {total=}")   # {total=} prints the name too
# after tea: total=3
# after cake: total=7
```

```swift
let basket = [(name: "tea", price: 3), (name: "cake", price: 4)]
var total = 0
for item in basket {
    total += item.price
    print("after \(item.name): total=\(total)")
}
// after tea: total=3
// after cake: total=7
```

```csharp
var basket = new[] { (Name: "tea", Price: 3), (Name: "cake", Price: 4) };
int total = 0;
foreach (var item in basket)
{
    total += item.Price;
    Console.WriteLine($"after {item.Name}: total={total}");
}
// after tea: total=3
// after cake: total=7
```

Tips:

- **Always add a label.** A screen full of bare numbers is useless.
- **Print the type too** when something looks odd: `console.log(typeof x, x)`, `print(type(x), x)`.
- **Print before the crash.** The last print that appears tells you how far the code got.
- **Remove them when you're done**, or they'll end up in your commits.

## Useful console tricks in JavaScript

| Method | What it's for |
|---|---|
| `console.log({ a, b })` | prints the names **and** values of several variables |
| `console.table(rows)` | shows an array of objects as a table |
| `console.error(msg)` | prints in red, and goes to the error output |
| `console.trace()` | prints the current call stack: "how did I get here?" |
| `console.time('x')` / `console.timeEnd('x')` | measures how long the code in between takes |

> **Gotcha:** In a browser, `console.log(obj)` shows a **live** view of the object: if it changes later, expanding it shows the new values. Log `JSON.stringify(obj)` or `structuredClone(obj)` to capture it as it was at that moment.

## From prints to logging

Prints are fine while you're debugging on your own machine. A running application needs **logging**: messages with a **level**, a time, and somewhere sensible to go (the console, a file, or a logging service).

| Level | Use it for | Example |
|---|---|---|
| **Debug** | detail that's only useful while debugging | "Cache lookup for key user:42" |
| **Info** | normal, important events | "Server started on port 3000", "Order 1234 placed" |
| **Warning** | something odd that the app recovered from | "Payment API slow (4.2s), retrying" |
| **Error** | something failed | "Could not save order 1234: database timeout" |

In production you usually only keep **info** and above; in development you turn on **debug** too. Changing the level is a setting, not a code change.

Python's built-in logger:

```python
import logging

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
log = logging.getLogger("shop")

log.debug("not shown: the level is INFO")
log.info("order placed: %s", 1234)
log.warning("stock low for %s", "tea")
```

```text
INFO order placed: 1234
WARNING stock low for tea
```

In C#, ASP.NET Core gives you an `ILogger` (see [.NET](/notes/dotnet)). In Swift, use `Logger` from the `os` framework. In Node.js, libraries such as **pino** write structured logs.

## Good log messages

- **Say what happened and include the IDs** you'd need to investigate: "Payment failed for order 1234 (card declined)", not "Error!".
- **Never log secrets or personal data**: passwords, tokens, card numbers.
- **Use structured logs** (JSON with named fields) in production, so a logging service can search and filter them.
- **Log errors with their stack trace**, not just the message.

## Quick recap

- Label every print, print just before the failure, then clean up.
- `console.table`, `console.trace` and Python's `{x=}` save time.
- Apps use loggers with levels: debug, info, warning, error.
- Useful log messages include IDs and never include secrets.
