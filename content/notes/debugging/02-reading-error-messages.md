# Reading Error Messages

> **Remember:** Read the **whole** error. The last line (or first, in some languages) says **what** went wrong; the **stack trace** says **where**, as a list of function calls. Find the first line that points at **your** code, and start there.

## Don't panic at the wall of text

An error message looks scary, but it's the most helpful thing a program can give you. It usually has three parts:

1. **The error type**: the kind of problem (`TypeError`, `KeyError`, `NullReferenceException`).
2. **The message**: details about this particular case ("Cannot read properties of undefined (reading 'length')").
3. **The stack trace**: the chain of function calls that led to the error, with file names and line numbers.

## One bug in four languages

Here's the same bug in each language: the second order is missing its list of items.

JavaScript (Node.js):

```js
function getTotal(order) {
  return order.items.length * order.price
}

function printReceipt(orders) {
  for (const order of orders) {
    console.log(getTotal(order))
  }
}

printReceipt([{ items: [1, 2], price: 5 }, { price: 3 }])
```

```text
10
/app/orders.js:2
  return order.items.length * order.price
                     ^

TypeError: Cannot read properties of undefined (reading 'length')
    at getTotal (/app/orders.js:2:22)
    at printReceipt (/app/orders.js:7:17)
    at Object.<anonymous> (/app/orders.js:11:1)
    at Module._compile (node:internal/modules/cjs/loader:1968:14)
```

The **top** line of the stack (`getTotal`, line 2, column 22) is where it broke. Reading down, you see who called it: `printReceipt` on line 7, which was called on line 11. The lines starting `node:internal` are Node's own code; skip them. The message says `order.items` is `undefined`, so `.length` can't be read from it.

Python:

```python
def get_total(order):
    return len(order["items"]) * order["price"]


def print_receipt(orders):
    for order in orders:
        print(get_total(order))


print_receipt([{"items": [1, 2], "price": 5}, {"price": 3}])
```

```text
10
Traceback (most recent call last):
  File "/app/orders.py", line 10, in <module>
    print_receipt([{"items": [1, 2], "price": 5}, {"price": 3}])
  File "/app/orders.py", line 7, in print_receipt
    print(get_total(order))
          ^^^^^^^^^^^^^^^^
  File "/app/orders.py", line 2, in get_total
    return len(order["items"]) * order["price"]
               ~~~~~^^^^^^^^^
KeyError: 'items'
```

Python prints the stack the **other way round**: "most recent call **last**". So read from the **bottom**: the error is `KeyError: 'items'` (the dictionary has no `"items"` key), on line 2 in `get_total`. The `^^^` marks point at the exact part of the line.

C#:

```text
10
Unhandled exception. System.NullReferenceException: Object reference not set to an instance of an object.
   at Program.<<Main>$>g__GetTotal|0_1(Order order) in /app/Program.cs:line 12
   at Program.<<Main>$>g__PrintReceipt|0_0(List`1 orders) in /app/Program.cs:line 8
   at Program.<Main>$(String[] args) in /app/Program.cs:line 2
```

Like JavaScript, the **top** of the stack is where it happened: `GetTotal`, line 12. A `NullReferenceException` means something was `null` and you used a member on it (here `order.Items.Count`). The odd names like `<<Main>$>g__` are just how the compiler names functions in a top-level program.

Swift:

```text
Swift/ContiguousArrayBuffer.swift:695: Fatal error: Index out of range
```

Swift **crashes** with a short message for problems such as reading past the end of an array or unwrapping `nil` with `!`. In Xcode, the debugger stops on **your** line that caused it and shows the call stack in the left-hand panel.

## How to read any stack trace

| Language | Where the error happened | Read the stack |
|---|---|---|
| JavaScript | top line of the stack | top → bottom |
| Python | **last** line (`File … line …` just above the error) | bottom → top |
| C# / Java | top line of the stack | top → bottom |
| Swift (Xcode) | the highlighted line in the editor | the Debug navigator panel |

1. Read the **error type and message** first.
2. Find the **first line in your own code** (skip library and framework lines such as `node_modules`, `node:internal`, `site-packages` or `System.`).
3. Open that file at that line. What value could make it fail in the way the message describes?
4. Then look **one level up** the stack: where did that bad value come from?

> **Tip:** The line in the stack is where the program **noticed** the problem, which isn't always where the problem **started**. A `null` might have been created three functions earlier. Follow the value backwards.

## Search for the message, carefully

Copying the error message into a search engine is a good move, but remove the parts that are specific to you (file paths, variable names, line numbers) and keep the general part: "Cannot read properties of undefined (reading". Then check that the answers you find match your language and version.

## Compiler errors versus runtime errors

| | Compiler / build errors | Runtime errors (exceptions) |
|---|---|---|
| When | before the program runs | while it's running |
| Languages | TypeScript, C#, Swift (and linters for JS/Python) | all of them |
| Example | "Cannot find name 'totl'" | `TypeError`, `KeyError`, crash |
| Tip | fix the **first** error first; later ones are often caused by it | reproduce it, then read the stack |

> **Gotcha:** With a long list of compiler errors, always start at the **top**. One missing bracket can produce fifty errors further down, and they all disappear when you fix the first.

## Quick recap

- An error = type + message + stack trace.
- JavaScript, C# and Java: the top of the stack is where it broke. Python: the bottom.
- Skip framework lines; start at the first line of **your** code, then follow the bad value backwards.
- Compiler errors: fix the first one first.
