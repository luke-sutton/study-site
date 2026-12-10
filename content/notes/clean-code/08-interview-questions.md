# Interview Questions

> **Remember:** Show that you write code **for the reader**: clear names, small functions, tests before refactoring, and judgement about when to clean up. Concrete examples ("I extracted a function and added a test") beat reciting principles.

## Clean code

### What does "clean code" mean to you?
Code that's easy to read and safe to change: clear names, small functions that each do one thing, no surprising side effects, consistent style and good tests. The test is whether someone new can understand and change it quickly. → [Getting Started](/notes/clean-code/getting-started)

### What are DRY, KISS and YAGNI?
**DRY:** each piece of knowledge lives in one place. **KISS:** the simplest working solution is usually best. **YAGNI:** don't build for needs you only imagine. DRY is about repeated **knowledge**, not code that merely looks similar.

### What makes a good name?
It says what the thing is or does, uses whole words, reads naturally (booleans as questions like `isActive`, functions as verbs like `sendInvoice`), includes units where relevant, and follows the language's conventions. → [Naming](/notes/clean-code/naming)

### What makes a good function?
Small, one job, one level of detail, a clear name, few parameters, no hidden side effects, and guard clauses rather than deep nesting. Pure functions are the easiest to test. → [Functions](/notes/clean-code/functions)

### When should you write a comment?
To explain **why**: a decision, a warning, a link to a ticket or spec. If a comment explains **what** the code does, try renaming or extracting so the code says it instead. Delete commented-out code. → [Comments & Formatting](/notes/clean-code/comments-and-formatting)

### Why use a formatter and a linter?
A formatter makes the layout consistent automatically, so style never comes up in reviews. A linter catches likely bugs (unused variables, missing `await`, `==` vs `===`). Run both on save and in CI.

## Refactoring

### What is refactoring?
Changing the structure of code without changing its behaviour, to make it easier to understand and change. Bug fixes and new features are not refactoring. → [Refactoring Step by Step](/notes/clean-code/refactoring-step-by-step)

### How do you refactor safely?
Make sure tests cover the behaviour first (write characterisation tests if there are none), take tiny steps, run the tests after each one, commit often, and keep refactors separate from behaviour changes.

### What is a code smell? Give some examples.
A sign that code will be hard to change, though it still works: duplication, long functions, magic numbers, deep nesting, long parameter lists, flag arguments, large classes and dead code. → [Code Smells](/notes/clean-code/code-smells)

### Name some common refactorings.
Rename, extract function, extract variable, inline, replace magic number with a constant, replace nested conditionals with guard clauses, replace a conditional with a lookup or polymorphism, and introduce a parameter object. → [Common Refactorings](/notes/clean-code/common-refactorings)

### When would you **not** refactor?
When the code works and nobody needs to change it, when there are no tests and no time to add them, or right before a release. And avoid big-bang rewrites: improve in small, safe steps instead.

### How do you handle messy legacy code you need to change?
Write characterisation tests around the part you're changing, refactor just enough to make the change easy, make the change, and leave the area a little cleaner (the Boy Scout rule). Don't try to fix everything at once.

## Quick recap

- Clean code is readable and safe to change.
- Names, small functions, comments for why, tools for style.
- Refactor with tests, in tiny steps, separately from behaviour changes.
- Know the common smells and the refactorings that fix them.
