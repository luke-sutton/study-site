# Spotting Poor Code

> **Remember:** Poor code usually **works**; it's just hard to read, change or trust. In a review, look for the warning signs (often called **code smells**): unclear **names**, **long** functions, **deep nesting**, **duplication**, **magic numbers**, **boolean flag** arguments, **hidden side effects**, **swallowed errors** and **dead code**. A smell isn't proof of a problem, but it's a reason to look closer and ask.

## Working isn't the same as good

This function works. It gives the right answer:

```js
function calc(o, t) {
  let r = 0
  for (let i = 0; i < o.items.length; i++) {
    r = r + o.items[i].p * o.items[i].q
  }
  if (t == true) {
    if (r > 100) {
      r = r - r * 0.1
    }
  }
  r = r + r * 0.2
  return Math.round(r * 100) / 100
}

console.log(calc({ items: [{ p: 60, q: 2 }] }, true))   // 129.6
```

```python
def calc(o, t):
    r = 0
    for i in range(len(o["items"])):
        r = r + o["items"][i]["p"] * o["items"][i]["q"]
    if t == True:
        if r > 100:
            r = r - r * 0.1
    r = r + r * 0.2
    return round(r, 2)


print(calc({"items": [{"p": 60, "q": 2}]}, True))   # 129.6
```

```csharp
static decimal Calc(Order o, bool t)
{
    decimal r = 0;
    for (int i = 0; i < o.Items.Count; i++)
    {
        r = r + o.Items[i].P * o.Items[i].Q;
    }
    if (t == true)
    {
        if (r > 100)
        {
            r = r - r * 0.1m;
        }
    }
    r = r + r * 0.2m;
    return Math.Round(r, 2);
}

Console.WriteLine(Calc(new Order([new Item(60, 2)]), true));   // 129.60

record Item(decimal P, int Q);
record Order(List<Item> Items);
```

But try answering these from the code alone: What does `t` mean? What are `p` and `q`? Why 100, 0.1 and 0.2? Is the 0.2 VAT, a fee, or a tip? If the VAT rate changes, how many places need editing? A reviewer might write:

> - **`calc`, `o`, `t`, `r`, `p`, `q`**: could these have names that say what they are? I had to read the whole function to guess that `t` means "is a member".
> - **100, 0.1, 0.2**: what are these? Named constants (`MEMBER_DISCOUNT_THRESHOLD`, `VAT_RATE`) would explain them and keep them in one place.
> - **`t == true`**: `if (isMember)` reads more naturally.
> - **Nested `if`s**: these can be one condition: `if (isMember && subtotal > threshold)`.
> - **Money as floating-point numbers** (JavaScript and Python): rounding errors can creep in. Are we OK with that here, or should we work in pence?

The next two pages fix it: [Improving Naming](/notes/code-reviews/improving-naming) and [Refactoring Methods](/notes/code-reviews/refactoring-methods).

## A catalogue of warning signs

| Smell | What it looks like | Why it hurts | Suggest |
|---|---|---|---|
| **Unclear names** | `data`, `tmp`, `x`, `handle()`, `doStuff()` | Readers have to work out what things are | Names that say what and why |
| **Long function** | Scrolls off the screen; comments like `// step 2` | Does several jobs; hard to test | Extract well-named functions |
| **Deep nesting** | `if` inside `for` inside `if` inside `try` | Hard to follow which case you're in | Guard clauses, extract functions |
| **Duplication** | The same few lines in three places | A fix in one place is missed in the others | One shared function |
| **Magic numbers and strings** | `if (status === 3)`, `* 0.2` | Meaning is hidden; easy to get inconsistent | Named constants or enums |
| **Boolean flag arguments** | `createUser(data, true, false)` | Call sites are unreadable; the function does two things | Two functions, or named options |
| **Long parameter lists** | Six or more parameters | Easy to pass them in the wrong order | A parameter object |
| **Hidden side effects** | `getUser()` that also updates `lastSeen` | Surprises callers | Name it honestly, or split it |
| **Swallowed errors** | `catch (e) {}` | Failures disappear silently | Handle, log, or let it fail |
| **Dead code** | Commented-out blocks, unused functions | Clutter; readers wonder if it matters | Delete it (Git remembers) |
| **Comments explaining *what*** | `i++ // add one to i` | Noise; often out of date | Clearer code; comments for **why** |
| **Primitive obsession** | Money as a `number`, an email as any `string` | Rules (currency, format) are checked everywhere or nowhere | A small type: `Money`, `EmailAddress` |
| **God class** | `Utils`, `Manager`, `Helper` with 40 methods | Everything depends on it | Split by responsibility |
| **Feature envy** | A function that mostly uses another object's data | The logic is in the wrong place | Move it to that object |

See [Code Smells](/notes/clean-code/code-smells) in Clean Code for more detail on each.

## Signs of bugs, not just mess

Some patterns are worth a closer look because they're common sources of **bugs** (see [Spotting Bugs](/notes/reading-code/spotting-bugs)):

- **Edge cases**: what happens with an empty list, one item, `null`, zero, a negative number, a very long string?
- **Off-by-one**: `<` vs `<=`, `length - 1`, ranges that include or exclude the end.
- **Equality**: `==` vs `===` in JavaScript; comparing objects by reference; floating-point equality.
- **Async**: a missing `await`, so the error is never caught or the work isn't finished; two requests racing.
- **Mutation**: changing a list or object that the caller still uses.
- **Time**: local time vs UTC, time zones, daylight saving, "today" in tests.
- **Resources**: files, connections or subscriptions that are opened but never closed.
- **Error paths**: what happens if the API call fails half-way? Is the data left half-updated?

## Signs of security problems

Keep an eye out for (see [Security](/notes/security)):

- strings built into **SQL, shell commands or file paths**,
- `innerHTML`, `v-html`, `Html.Raw`, `| safe` with user data,
- endpoints with **no permission check**, or IDs taken from the request without checking ownership,
- **secrets** in code or config files,
- passwords, tokens or personal data in **logs**,
- new dependencies you don't recognise.

## How to raise a smell

A smell is a reason to **ask**, not to demand. Sometimes there's a good reason: a long function that reads top to bottom like a recipe might be clearer than eight tiny ones.

| Instead of | Try |
|---|---|
| "This is messy." | "I found this hard to follow because of the nesting. Would guard clauses help?" |
| "Don't use magic numbers." | "What's `0.2` here? A `VAT_RATE` constant would make it clearer and easier to change." |
| "Rewrite this." | "Could we pull lines 12–30 into a `calculateShipping` function? It would make the main flow easier to read." |

## Quick recap

- Poor code often works; the problem is how hard it is to read, change and trust.
- Look for unclear names, long functions, deep nesting, duplication, magic numbers, flag arguments, side effects, swallowed errors and dead code.
- Look for likely bugs: edge cases, off-by-one, async, mutation, time, error paths.
- Look for security risks: built-up queries and commands, raw HTML, missing permission checks, secrets.
- A smell is a reason to ask, with a specific suggestion; there may be a good reason.
