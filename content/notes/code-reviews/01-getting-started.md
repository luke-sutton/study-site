# Getting Started with Code Reviews

> **Remember:** A **code review** is another developer reading your change before it's merged. It catches bugs, spreads knowledge and keeps the codebase consistent. Keep changes **small**, let **automated checks** handle formatting, and review in order of importance: **does it work and is it safe**, then **design**, then **readability**, then **tests**, and only then small style points. Review the **code**, never the person.

## What a code review is

On most teams, nobody pushes straight to the main branch. You make your change on a **branch**, open a **pull request** (PR, called a **merge request** on GitLab), and at least one teammate reads it, asks questions and suggests changes. Once they **approve** it and the automated checks pass, it's merged. (See [Remotes & Collaboration](/notes/git/remotes-and-collaboration) for the Git side.)

```text
branch → commits → pull request → CI checks + review comments → changes → approval → merge
```

## Why teams review code

| Benefit | Example |
|---|---|
| **Catch bugs early** | "This loop skips the last item." Fixing it now costs minutes; in production, it costs days |
| **Catch security problems** | A query built from user input, or a missing permission check (see [Security](/notes/security)) |
| **Share knowledge** | Now two people understand the payments code, not one |
| **Keep the code consistent** | New code follows the patterns the team agreed on |
| **Teach and learn** | Juniors learn from seniors' comments, and seniors learn from juniors' fresh questions |
| **Make the code readable** | If the reviewer can't follow it, the next person won't either |

> **Note:** A review isn't a test, and reviewers miss things. Reviews work **alongside** automated tests, linters and security scanners, not instead of them.

## What to look at, in order

Spend your attention where it matters most. A typical order:

| Priority | Question | Examples |
|---|---|---|
| 1. **Correctness** | Does it do what it should? What about edge cases? | Empty lists, `null`, off-by-one, time zones, errors |
| 2. **Security and data** | Could it leak, corrupt or lose data? | Input validation, permission checks, secrets, migrations |
| 3. **Design** | Is this the right approach, in the right place? | Fits the architecture, not over-complicated, no duplication (see [Evaluating Architecture](/notes/code-reviews/evaluating-architecture)) |
| 4. **Readability** | Will someone understand it in six months? | Names, function size, comments that explain **why** |
| 5. **Tests** | Do tests prove it works, including the tricky cases? | A test for the bug being fixed |
| 6. **Style** | Small things | Anything a formatter or linter should catch |

A review that's all spacing and semicolons, while a SQL injection slips through, has its priorities upside down.

## Let tools handle the small stuff

Don't spend human time on what a machine can check. Run these **automatically** on every pull request, before anyone reviews:

- a **formatter** (Prettier, Black, `dotnet format`) so layout is never discussed,
- a **linter** (ESLint, Ruff, .NET analysers) for common mistakes,
- the **tests** and the **type checker**,
- **security scanners** for dependencies and secrets.

If the checks are red, fix them before asking for a review. See [Comments & Formatting](/notes/clean-code/comments-and-formatting).

## Small pull requests

Reviewers find far more problems in a 100-line change than in a 1,000-line one. Big pull requests get skimmed and approved with "looks good to me" because nobody can hold it all in their head.

- Aim for changes that can be reviewed in **15–30 minutes** (a few hundred lines at most).
- **One purpose per PR.** Don't mix a refactor, a new feature and a dependency upgrade.
- Split large features: first the database change, then the API, then the UI, each behind a feature flag if needed.
- Do pure renames and moves in a **separate** PR, so the real change isn't hidden among hundreds of trivial lines.

### When a big PR can't be split

Sometimes a large change genuinely has to land in one go (a framework upgrade, generated code, a change that only works all together). Don't skim it and approve; review it in a planned way:

1. **Big picture first:** read the description, then skim the list of files to see which parts matter and which are mechanical (renames, generated files, lock files).
2. Ask the author for a **walkthrough** (a short call, or a comment saying "start with these three files").
3. Review **file by file** or commit by commit, spending your time on the logic, not the mechanical parts.
4. Take **breaks**, and say if you've only reviewed part of it, so nobody assumes the whole thing was checked.

## The author's job

A good review starts with a good pull request:

1. **Review your own diff first.** You'll spot leftover `console.log`s, commented-out code and typos before anyone else does.
2. **Write a clear description:** **what** changed, **why**, **how to test it**, and anything you'd like particular eyes on. Link the ticket. Add screenshots for UI changes.
3. Make sure **CI is green**.
4. Keep the PR **small** and focused.
5. Respond to every comment, even if just "Done" or "Good point, fixed".

```markdown
## What
Adds a member discount (10% over £100) to the basket total.

## Why
Ticket SHOP-142: members asked for the advertised discount at checkout.

## How to test
1. Sign in as `member@example.com`, add items worth more than £100.
2. The basket shows "Member discount −£12.00".

## Notes for reviewers
I wasn't sure whether the discount applies before or after VAT; I've done it before. Is that right?
```

## The reviewer's job

1. **Understand the goal** first: read the description and the ticket.
2. **Look at the big picture**, then the details. Skim every file to see the shape of the change before commenting on line 12.
3. **Run it** if it's not obvious that it works (check out the branch, or use a preview deployment).
4. **Comment** clearly and kindly (see [Giving & Receiving Feedback](/notes/code-reviews/giving-and-receiving-feedback)).
5. **Decide:** approve, approve with small suggestions, or request changes.
6. **Be quick.** Waiting days for a review blocks your teammates. Many teams aim to respond within one working day.

### Everyone's code gets a real review

Review a senior developer's or team lead's PR as carefully as anyone else's. Experienced people make mistakes too (often in a hurry, or in code they know too well to read closely), and a rubber-stamp approval means nobody checked it. Juniors reviewing seniors also learn the codebase fastest. Asking "why did you do it this way?" is a perfectly good review comment.

## What this topic covers

| Page | You'll learn |
|---|---|
| [Spotting Poor Code](/notes/code-reviews/spotting-poor-code) | The warning signs to look for in a diff |
| [Improving Naming](/notes/code-reviews/improving-naming) | Judging names and suggesting better ones |
| [Refactoring Methods](/notes/code-reviews/refactoring-methods) | Suggesting clearer, smaller functions safely |
| [Evaluating Architecture](/notes/code-reviews/evaluating-architecture) | Stepping back: is the design right? |
| [What Makes Code Maintainable](/notes/code-reviews/what-makes-code-maintainable) | The qualities that keep code easy to change |
| [Giving & Receiving Feedback](/notes/code-reviews/giving-and-receiving-feedback) | Writing helpful comments, and taking them well |
| [A Review Checklist & Worked Example](/notes/code-reviews/a-review-checklist-and-worked-example) | A checklist, and a real review from start to finish |
| [Interview Questions](/notes/code-reviews/interview-questions) | Common questions about reviews and code quality |

This topic builds on [Clean Code & Refactoring](/notes/clean-code) (how to **write** good code) and [Reading Code](/notes/reading-code) (how to **understand** other people's code).

## Quick recap

- A code review is a teammate reading a change before it's merged, usually in a pull request.
- It catches bugs and security problems, shares knowledge and keeps code consistent.
- Review in order: correctness, security, design, readability, tests, then style.
- Let formatters, linters, tests and scanners handle the small stuff automatically.
- Keep pull requests small and focused, with a clear description; review your own diff first.
- A big PR that can't be split: big picture first, a walkthrough from the author, then file by file.
- Reviewers: understand the goal, look at the big picture, comment kindly, respond quickly.
- Everyone's code gets a real review, seniors' included.
