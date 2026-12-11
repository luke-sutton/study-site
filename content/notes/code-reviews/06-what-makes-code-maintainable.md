# What Makes Code Maintainable

> **Remember:** **Maintainable** code is code the **next person** can understand, change and trust without fear. It's **readable** (clear names, small focused units), **simple** (no cleverness it doesn't need), **consistent** (follows the team's patterns), **loosely coupled** (a change stays in one place), **tested** (you know when you've broken it) and **explicit** about errors and intent. Reviews are where a team keeps these qualities from slowly wearing away.

## Why maintainability matters

Most of the cost of software comes **after** it's first written: fixing bugs, adding features, upgrading libraries, onboarding new people. Code that's hard to change makes every one of those slower and riskier. Teams often say they want to "go fast"; maintainable code is what lets them **keep** going fast in year three.

A useful test: **could someone new to the team safely change this on their own, in their first month?**

## The qualities

| Quality | Means | In a review, ask |
|---|---|---|
| **Readable** | The code explains itself; names say what things are | Could I follow this without the author explaining it? |
| **Simple** | No more moving parts than the problem needs | Is there a simpler way? Is anything here unused or speculative? |
| **Small, focused units** | Each function and class does one thing | Can I describe it in one sentence without "and"? |
| **Consistent** | Same problem, same solution, across the codebase | Does this follow our existing patterns? |
| **Loosely coupled** | Parts depend on each other as little as possible | If this changes, what else has to change? |
| **Highly cohesive** | Things that change together live together | Is related logic scattered across many files? |
| **Tested** | Automated tests describe and protect the behaviour | Would a test fail if someone broke this? |
| **Explicit** | Errors, edge cases and assumptions are visible | What happens when it fails? Is that obvious? |
| **Documented where needed** | Comments and docs explain **why**, not what | Will someone wonder "why on earth…?" here? |

## Readable beats clever

Short isn't the same as clear. Both of these do the same thing:

```js
// Clever: one line, but you have to decode it
const r = u.filter((x) => x.s === 'A' && !x.d).map((x) => x.n).sort().slice(0, 5)

// Clear: a few more characters, no decoding needed
const activeUsers = users.filter((user) => user.status === 'active' && !user.isDeleted)
const firstFiveNames = activeUsers.map((user) => user.name).sort().slice(0, 5)
```

Clever code is fun to write and expensive to read. In a review, "I had to read this three times" is useful feedback, not an insult.

## Coupling and cohesion

**Coupling** is how much one part depends on another's details. **Cohesion** is how closely related the things inside one part are. You want **low coupling** and **high cohesion**:

| Sign of trouble | Example |
|---|---|
| Changing one feature means editing ten files in different folders | Discount logic spread across the basket component, the API controller and a SQL view |
| A module reaches deep into another's data | `order.customer.address.country.vatRules.standardRate` |
| A "utils" file that every part of the app imports | Grows for ever; nobody knows what's safe to change |
| Two modules that always change together | They're probably one module |

## Explicit, not magic

Maintainable code doesn't hide important things:

- **Errors** are handled or passed on, never swallowed by an empty `catch`.
- **Assumptions** are checked (`if (!order) throw …`) rather than trusted.
- **Configuration** is read in one place, not with `process.env` scattered everywhere.
- **Side effects** are obvious from names: `saveOrder()` saves, `getOrder()` doesn't.
- **Dependencies** are passed in, so you can see what a class needs (see [Evaluating Architecture](/notes/code-reviews/evaluating-architecture)).
- **Types** describe the data (TypeScript, Python type hints, C#), so the editor and compiler catch mistakes.

## Tests make change safe

Without tests, every change is a gamble, so people stop changing things and work around them instead. In a review:

- New behaviour should come with tests; a **bug fix** should come with a test that would have caught it.
- Tests should check **behaviour** (what the code does) rather than implementation details, so a refactor doesn't break them.
- Test names should read like a specification: `rejects a basket with no items`.

See [Testing](/notes/testing) and [Coverage & What to Test](/notes/testing/coverage-and-what-to-test).

## Comments and documentation

- Good comments explain **why**: a business rule, a workaround for a library bug, a decision that looks odd.
- Bad comments repeat **what** the code says, or are out of date. Clearer code is usually the fix.
- A short **README** says how to run, test and deploy the project. Keep it current; reviewers can ask for updates when a PR changes setup steps.

See [Comments & Formatting](/notes/clean-code/comments-and-formatting).

## Measuring it (carefully)

Tools can give hints:

| Measure | Tells you | Beware |
|---|---|---|
| **Cyclomatic complexity** | How many paths through a function | High numbers deserve a look; low numbers don't prove clarity |
| Function and file length | Possible "doing too much" | Some long functions are clear lists of steps |
| Test coverage | Which lines tests run | 100% coverage can still test nothing useful |
| Duplication reports | Copy-pasted blocks | Some similar-looking code is genuinely different |
| Linter warnings | Known risky patterns | Only useful if the team fixes them |

Use them as **prompts for a conversation**, not targets. "Hit 80% coverage" quickly produces tests that assert nothing.

## Small habits that add up

- Leave code a little **better** than you found it.
- Delete dead code, unused flags and old feature switches.
- Keep dependencies **up to date** in small steps.
- Agree conventions as a team and write them down (or better, enforce them with a linter).
- Fix broken windows quickly: one ignored warning invites a hundred more.

## Quick recap

- Maintainable code is easy for the next person to understand, change and trust.
- Readable, simple, small, consistent, loosely coupled, cohesive, tested, explicit, documented where needed.
- Prefer clear over clever; low coupling and high cohesion.
- Make errors, assumptions, side effects and dependencies visible.
- Tests make change safe; comments explain why.
- Metrics are prompts for discussion, not targets.
