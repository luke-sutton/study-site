# Getting Started with Clean Code

> **Remember:** Code is read far more often than it's written, so write it for the **next person who reads it** (often future you). Clean code is **easy to understand and easy to change**: clear names, small focused functions, no surprises. Clever is not the goal; obvious is.

## What "clean" means

There's no single rulebook, but clean code usually:

- **says what it does**: names explain the purpose, so you rarely need comments
- **does one thing per function**, at one level of detail
- **has no surprises**: a function called `getUser` doesn't also send an email
- **is easy to change**: a new rule means changing one place, not ten
- **is tested**, so changes are safe

## The same code, twice

Both versions work. Which would you rather fix at 5pm on a Friday?

```js
function f(a) {
  let r = []
  for (let i = 0; i < a.length; i++) if (a[i].d < 18 && a[i].x) r.push(a[i].n)
  return r
}
```

And the same function, written for the reader:

```js
const ADULT_AGE = 18

function namesOfMinorsWithConsent(people) {
  return people
    .filter((person) => person.age < ADULT_AGE && person.hasConsent)
    .map((person) => person.name)
}
```

The second one needs no explanation. The names, the constant and the filter-then-map shape tell you everything.

## Principles you'll hear about

| Principle | Means | In practice |
|---|---|---|
| **KISS**: Keep It Simple | the simplest solution that works is usually best | prefer a plain loop over a clever one-liner nobody can read |
| **DRY**: Don't Repeat Yourself | each piece of knowledge lives in one place | a tax rate is one constant, not `0.2` in six files |
| **YAGNI**: You Aren't Gonna Need It | don't build for imagined future needs | no plugin system for a feature with one use |
| **Single responsibility** | a function or class has one reason to change | split "load, validate, save and email" into parts |
| **Boy Scout rule** | leave the code a little cleaner than you found it | rename one confusing variable while you're there |

> **Gotcha:** DRY is about repeated **knowledge**, not repeated characters. Two bits of code that look alike but mean different things (a delivery fee and a tax that are both 5%) should stay separate, because they'll change for different reasons.

## Clean code is a team habit

- **Follow the project's existing style**, even if you'd choose differently. Consistency beats personal taste.
- **Let tools do the arguing:** a formatter and a linter settle spacing and style automatically (see [Comments & Formatting](/notes/clean-code/comments-and-formatting)).
- **Code review** is where most cleaning happens: "Could this name be clearer?" is a normal, friendly review comment.

## What's in this topic

| Page | What you'll learn |
|---|---|
| [Naming](/notes/clean-code/naming) | Names that explain themselves |
| [Functions](/notes/clean-code/functions) | Small functions, few parameters, guard clauses, side effects, errors |
| [Comments & Formatting](/notes/clean-code/comments-and-formatting) | When to comment, and letting tools handle style |
| [Code Smells](/notes/clean-code/code-smells) | Warning signs that code needs attention |
| [Refactoring Step by Step](/notes/clean-code/refactoring-step-by-step) | Changing structure safely, with a worked example |
| [Common Refactorings](/notes/clean-code/common-refactorings) | A catalogue of small, safe improvements |

Bigger-picture design (SOLID, design patterns, layers) is in [Architecture](/notes/architecture).

## Quick recap

- Write for the reader: clear names, small functions, no surprises.
- KISS, DRY (for knowledge), YAGNI, single responsibility.
- Follow the team's style, and let formatters and linters enforce it.
