# Interview Questions

> **Remember:** Interviewers ask about reviews to see how you **work with others** and how you **judge code quality**. Show that you prioritise correctness and security over style, give specific and kind feedback, keep changes small, and know what makes code maintainable. Some interviews include a live "review this code" exercise: talk through your thinking out loud.

## The review process

### Why do teams do code reviews?
To catch bugs and security problems early, share knowledge so more than one person understands each part, keep the codebase consistent, and help people learn. Reviews work alongside automated tests and tools, not instead of them. → [Getting Started](/notes/code-reviews/getting-started)

### What do you look for first in a review?
The most important things first: does it work (including edge cases and errors), is it secure, and is the design right? Then readability and tests. Formatting and style come last, and should mostly be handled by tools.

### How big should a pull request be?
Small enough to review properly in 15–30 minutes, usually a few hundred lines at most, with one purpose. Big PRs get skimmed. Split features into steps, and keep refactors and renames separate from behaviour changes.

### What makes a good pull request description?
What changed, why (with a link to the ticket), how to test it, screenshots for UI changes, and anything the author wants particular eyes on.

### What should be automated instead of reviewed by people?
Formatting, linting, type checking, tests, dependency and secret scanning. If those run on every PR, reviewers can focus on logic and design.

### How quickly should you respond to a review request?
Soon, ideally within a working day. Slow reviews block teammates and cause merge conflicts. If you can't review properly, say so or pass it on.

## Judging code

### What are code smells? Give some examples.
Warning signs that code may be hard to maintain: unclear names, long functions, deep nesting, duplication, magic numbers, boolean flag arguments, long parameter lists, hidden side effects, swallowed errors and dead code. They're a reason to look closer, not proof of a problem. → [Spotting Poor Code](/notes/code-reviews/spotting-poor-code)

### What makes a good name?
It says what something is or does without the reader needing the code behind it: specific (`unpaidInvoices` not `data`), with units (`timeoutMs`), booleans as questions (`isActive`), no misleading behaviour, consistent with the rest of the codebase and the business's language. → [Improving Naming](/notes/code-reviews/improving-naming)

### What refactorings do you most often suggest?
Extracting well-named functions from long ones, guard clauses instead of nested `if`s, replacing boolean flags with separate functions or options, parameter objects for long parameter lists, named constants for magic numbers, and separating queries from commands. → [Refactoring Methods](/notes/code-reviews/refactoring-methods)

### How do you review architecture in a PR?
Zoom out first: which layers changed, what new parts appear, and what depends on what. Check each part has one job, business logic doesn't depend on databases or frameworks directly, it follows existing patterns, and it's neither under- nor over-engineered. Raise big concerns early and in conversation. → [Evaluating Architecture](/notes/code-reviews/evaluating-architecture)

### What makes code maintainable?
The next person can understand, change and trust it: readable, simple, small focused units, consistent, loosely coupled and highly cohesive, tested, explicit about errors, with comments explaining why. → [What Makes Code Maintainable](/notes/code-reviews/what-makes-code-maintainable)

### What's the difference between coupling and cohesion?
**Coupling** is how much one part depends on another's details; you want it low, so changes stay local. **Cohesion** is how closely related the things inside one part are; you want it high, so things that change together live together.

### What is YAGNI?
"You Aren't Gonna Need It": don't build features or abstractions for an imagined future. Build for today's requirements, keeping the code easy to change.

### Is high test coverage the same as good tests?
No. Coverage shows which lines ran, not whether the tests check anything meaningful. Good tests check behaviour, including edge cases and error paths.

## Feedback

### How do you give feedback in a code review?
About the code, not the person; specific; explain why; suggest a way forward; ask questions when unsure; label how important each comment is (blocking, suggestion, nit); and point out what's good too. → [Giving & Receiving Feedback](/notes/code-reviews/giving-and-receiving-feedback)

### What's a nit?
A small, optional comment about something minor or cosmetic. Labelling it as a nit tells the author they can ignore it without blocking the merge.

### When would you request changes rather than approve?
For real problems: bugs, security issues, missing tests for important behaviour, or a design that will cause trouble. Not for personal preference when the code is correct, clear and consistent.

### What do you do if you disagree with a reviewer?
Assume good intent, explain my reasoning with evidence, and stay open to being wrong. If a thread goes back and forth a few times, talk it through in person or on a call, then write the decision in the PR.

### How do you handle a very large pull request?
Ask whether it can be split. If not, review it in stages (big picture first, then file by file), perhaps with the author walking me through it, and be clear about which parts I've reviewed carefully.

## Live exercise tips

### What should you do when asked to review code in an interview?
Read the goal first, then talk through it in order: does it work (edge cases, errors), is it safe (input, SQL, permissions), is the design sensible, then names and structure, then tests. Mention the most important issues first, suggest concrete fixes, and say what's good about it too. → [A Review Checklist & Worked Example](/notes/code-reviews/a-review-checklist-and-worked-example)

## Quick recap

- Reviews catch bugs, spread knowledge and keep code consistent; automate the style checks.
- Priorities: correctness, security, design, readability, tests, then style.
- Small PRs with good descriptions; quick, one-pass reviews.
- Know your smells, naming rules, common refactorings, coupling vs cohesion, YAGNI.
- Kind, specific, labelled feedback; request changes only for real problems; talk when text isn't working.
