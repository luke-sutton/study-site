# Getting Started with Debugging

> **Remember:** Debugging is a process, not guesswork: **reproduce** the bug, **narrow down** where it happens, **understand** why, **fix** it, then **prove** the fix with a test. Change one thing at a time.

## What debugging is

A **bug** is any difference between what the code does and what it should do. **Debugging** is the work of finding out why, and fixing it. Every developer spends a large part of their time on it, so getting good at it pays off more than almost any other skill.

The biggest mistake beginners make is **changing code at random** until the problem goes away. That's slow, and it often hides the bug rather than fixing it. A calm, step-by-step process is faster.

## The debugging process

| Step | What you do | Why |
|---|---|---|
| **1. Reproduce** | Find exact steps or input that make the bug happen every time | You can't fix what you can't see, or check that it's gone |
| **2. Read the error** | Read the **whole** error message and stack trace | It often tells you the file, line and cause directly |
| **3. Narrow it down** | Find the smallest piece of code and input that still shows the bug | Less code means fewer places to look |
| **4. Form a theory** | "I think `total` is wrong because the loop starts at 1" | A theory tells you what to check next |
| **5. Test the theory** | Print the value, use a breakpoint, or change **one** thing | Facts, not guesses |
| **6. Fix the cause** | Fix why it happened, not just the symptom | Symptom fixes come back as new bugs |
| **7. Prove it** | Re-run the steps from 1, and add an automated test | The test stops the bug ever coming back |

> **Tip:** It's like being a detective: gather clues, make a theory, test it. If the test proves you wrong, that's progress too: you've ruled something out.

## Expected versus actual

Before you start, write down two sentences:

- **Expected:** "When I add 2 items at £5, the basket shows £10."
- **Actual:** "The basket shows £55."

This forces you to be precise, and the difference often hints at the cause. £55 looks like `"5" + "5"`: text being joined instead of numbers being added. (See [Operators](/notes/javascript/operators).)

## Check your assumptions

Most stubborn bugs come from something you were **sure** was true:

- "That function is definitely being called." Is it? Add a print and check.
- "The file saved." Did the server restart and pick up the change?
- "The list has items in it." Print its length.
- "I'm editing the right file." Is there a second copy somewhere?

When you're stuck, list your assumptions and check each one. The bug is usually hiding behind the one you didn't check.

## When to ask for help

Spend a fair amount of time on your own first (say 20–30 minutes of real effort), then ask. A good question includes:

1. What you're trying to do.
2. What you expected, and what actually happened (with the **exact** error text).
3. The smallest piece of code that shows the problem.
4. What you've already tried.

Writing this down often solves the problem before you send it. That's called **rubber duck debugging**: explaining the problem out loud, even to a rubber duck, makes you notice the step you skipped.

## What's in this topic

| Page | What you'll learn |
|---|---|
| [Reading Error Messages](/notes/debugging/reading-error-messages) | What an error and a stack trace are telling you |
| [Common Errors by Language](/notes/debugging/common-errors-by-language) | The errors you'll see most, and their usual causes |
| [Logging & Print Debugging](/notes/debugging/logging-and-print-debugging) | Printing values well, and log levels |
| [Using a Debugger](/notes/debugging/using-a-debugger) | Breakpoints, stepping and watching variables |
| [Narrowing It Down](/notes/debugging/narrowing-it-down) | Halving the search, minimal examples and `git bisect` |
| [Debugging Web Apps](/notes/debugging/debugging-web-apps) | Browser DevTools, network requests and server logs |

## Quick recap

- Reproduce → read the error → narrow down → theory → test → fix → prove with a test.
- Write down expected versus actual.
- Change one thing at a time, and check your assumptions.
- Ask for help with the exact error, a small example and what you've tried.
