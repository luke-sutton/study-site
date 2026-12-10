# Code Smells

> **Remember:** A **code smell** is a warning sign, not a bug: code that works but will be hard to understand or change. Common ones are **duplication**, **long functions**, **magic numbers**, **deep nesting**, **long parameter lists**, **flag arguments** and **dead code**. Each has a standard refactoring that fixes it.

## Smells and their fixes

| Smell | What it looks like | Usual fix |
|---|---|---|
| **Duplicated code** | the same logic copied in several places | extract a function or constant |
| **Long function** | scrolling to read one function; "and" in its description | extract smaller functions |
| **Magic numbers / strings** | `if (status === 3)`, `price * 1.2` | named constants: `STATUS_SHIPPED`, `VAT_RATE` |
| **Deep nesting** | `if` inside `if` inside a loop inside `if` | guard clauses, extract functions |
| **Long parameter list** | `createUser(a, b, c, d, e, f)` | a parameter object, or split the function |
| **Flag argument** | `save(user, true)` | two functions with clear names |
| **Large class** ("god object") | one class that does everything | split by responsibility |
| **Feature envy** | a function that mostly uses another object's data | move it onto that object |
| **Primitive obsession** | money as a bare number, emails as bare strings everywhere | small types: `Money`, `EmailAddress` |
| **Shotgun surgery** | one change needs edits in ten files | bring the related code together |
| **Dead code** | functions nobody calls, commented-out blocks | delete it (git remembers) |
| **Comments explaining confusing code** | `// x is the user's age in days` | rename and simplify, then drop the comment |
| **Inconsistent names** | `fetchUser`, `getOrder`, `loadProduct` for the same kind of action | pick one word per concept |

## A few smells up close

### Magic numbers

```js
// What do 0.2 and 3 mean? Are they the same 0.2 everywhere?
const total = subtotal + subtotal * 0.2
if (attempts > 3) lockAccount(user)
```

The fix is to name them once:

```js
const VAT_RATE = 0.2
const MAX_LOGIN_ATTEMPTS = 3

const total = subtotal + subtotal * VAT_RATE
if (attempts > MAX_LOGIN_ATTEMPTS) lockAccount(user)
```

Now the meaning is obvious, and when the rate changes there's one place to update.

### Duplicated logic

```python
# The same "full name" rule written twice. Change one, forget the other: a bug.
def greeting(user):
    return f"Hello, {user['first'].strip().title()} {user['last'].strip().title()}"

def label(user):
    return f"{user['first'].strip().title()} {user['last'].strip().title()} ({user['email']})"
```

The fix moves the rule into one function that both use:

```python
def full_name(user):
    return f"{user['first'].strip().title()} {user['last'].strip().title()}"

def greeting(user):
    return f"Hello, {full_name(user)}"

def label(user):
    return f"{full_name(user)} ({user['email']})"
```

> **Tip:** A common guideline is the **rule of three**: copying once is fine; the third time you write the same thing, extract it. By then you know what really varies.

### Primitive obsession

When money is a bare `number`, nothing stops you adding pounds to pence, or dollars to euros. A tiny type makes the rules part of the code:

```csharp
public record Money(decimal Amount, string Currency)
{
    public Money Add(Money other) =>
        other.Currency == Currency
            ? this with { Amount = Amount + other.Amount }
            : throw new InvalidOperationException("Currencies don't match");
}
```

## Smells aren't rules

A smell means "look closer", not "this is wrong". A 40-line function that reads top to bottom like a recipe may be fine. Duplication between two things that only **look** alike is fine. Use judgement, and don't refactor code nobody needs to change.

## Quick recap

- Smells are signs of code that will be hard to change, not bugs.
- Duplication, long functions, magic numbers, deep nesting and long parameter lists are the most common.
- Each smell has a standard fix (extract, rename, name constants, guard clauses, parameter objects).
- Use judgement: refactor what you need to change.
