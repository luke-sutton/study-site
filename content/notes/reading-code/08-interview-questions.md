# Interview Questions

> **Remember:** When asked about code in an interview, **talk through it out loud**: say what you're looking at (the name, inputs, output), trace a small example, and state your answer. Interviewers care about your reasoning as much as the final answer.

## Reading code in an interview

### "What does this code return?"
Don't guess. Pick the input they gave you (or a small one), and **trace it line by line**, saying each variable's value out loud or writing a quick trace table. Check the first and last pass of any loop carefully. → [Tracing Code by Hand](/notes/reading-code/tracing-code-by-hand)

### "Walk me through this function."
Go **outside in**: "It's called `X`, it takes `Y` and returns `Z`. First it handles the empty case, then it loops over… so overall it's finding…". Finish with one sentence on what it's **for**, and mention its Big O. → [How to Read Code](/notes/reading-code/getting-started)

### "What's wrong with this code?"
Work through the usual suspects: edges (empty input, the last index), comparisons (`<` vs `<=`, `=` vs `==`), integer division, shared references, ignored return values and missing values (`null`). Say which input would break it. → [Spotting Bugs](/notes/reading-code/spotting-bugs)

### "How would you improve this code?"
Readability first: clearer names, guard clauses instead of deep nesting, small functions with one job, removing duplication. Then correctness (edge cases) and speed (a nested loop that could use a hash map). Keep the behaviour the same, and mention you'd add tests before changing it.

### "How long does this take to run?"
Count the loops: one loop over the input is O(n), a loop inside a loop is O(n²), halving the input each step is O(log n). A hash map lookup inside a loop keeps it O(n). → [Big O](/notes/algorithms/big-o)

## Working with existing code

### How do you get to grips with a new codebase?
README and dependency file first, then the folder structure, then run it. Find the entry point and follow **one** feature end to end. Use go-to-definition, find-references, the tests and `git blame` to answer questions, and make a small safe change early. → [Reading an Unfamiliar Codebase](/notes/reading-code/reading-an-unfamiliar-codebase)

### How do you review someone else's code?
Understand the **goal** first (the ticket or description). Then check it does what it says, handles edge cases, has tests, and is readable. Ask questions rather than making demands ("What happens if this list is empty?"), and separate must-fix problems from small style suggestions.

### What's the difference between tracing code and using a debugger?
Both follow the program one step at a time. Tracing is done by hand, so it works anywhere (including interviews) and builds understanding. A debugger does it automatically with breakpoints, stepping and a variables panel, so it's faster for real bugs in big programs.

### What is a guard clause, and why use one?
An `if` at the top of a function that returns early for special or invalid input. It keeps the main logic un-nested and makes the special cases obvious at a glance. → [Following Control Flow](/notes/reading-code/following-control-flow)

### How do you read a recursive function?
Find the **base case** (where it stops) and check each call makes the problem **smaller**. Then trace a small input: go down the calls to the base case, and build the answers back up. → [Reading Functions & Recursion](/notes/reading-code/reading-functions-and-recursion)

## Quick recap

- Talk through code out loud: outside in, then trace a small example.
- Bugs: check edges, comparisons, references, return values and missing values.
- New codebase: README → entry point → one feature end to end.
- Reviews: understand the goal, check edge cases and tests, ask questions.
