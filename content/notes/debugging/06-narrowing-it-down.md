# Narrowing It Down

> **Remember:** When you don't know where a bug is, **halve** the search space again and again: check the middle of the code path, cut the input down, or use `git bisect` to find the commit that broke it. Then build a **minimal reproduction**: the smallest code that still shows the bug.

## Binary search for bugs

If data goes in correct and comes out wrong, the bug is somewhere in between. Don't read every line; **check the middle**:

```text
load data → clean it → calculate totals → format → display
                         ↑ check here first
```

- If the values are already wrong at the middle, the bug is in the **first half**.
- If they're still right, it's in the **second half**.

Repeat on the half that's wrong. Even a long pipeline takes only a few checks, the same idea as [binary search](/challenges/binary-search/binary-search).

## Shrink the input

If a bug happens with a 10,000-row file, try 5,000 rows, then 2,500… until you find the **one row** that causes it. Often it's something unusual: an empty field, an emoji, a negative number, a date in a different format. Once you have the smallest failing input, the cause is usually obvious.

## Make a minimal reproduction

A **minimal reproduction** (or "minimal reproducible example") is the **smallest** piece of code that still shows the bug, with everything else removed. To make one:

1. Copy the failing code into a new, empty file or project.
2. Remove one piece at a time (a feature, a library, a function call), and check the bug **still happens** after each removal.
3. Replace real data with tiny hard-coded data.
4. Stop when removing anything else makes the bug disappear.

Half the time, you'll find the bug while doing this. The other half, you'll have the perfect thing to ask a colleague about or attach to a bug report.

## Find the change that broke it

If it **used to work**, the question becomes "what changed?":

- **Your own recent edits:** `git diff` shows what you've changed since the last commit. `git stash` temporarily removes your changes so you can check whether the bug is still there without them.
- **Dependencies:** did a package update? Compare `package-lock.json` or `requirements.txt`.
- **Environment:** a different Node/Python/.NET version, a missing environment variable, different data in the database.

### `git bisect`: binary search through history

When you know a commit where it worked and a commit where it doesn't, `git bisect` finds the exact commit that broke it:

```bash
git bisect start
git bisect bad                 # the current commit has the bug
git bisect good a1b2c3d        # this older commit was fine
# git checks out a commit halfway between. Test it, then tell git:
git bisect good                # or: git bisect bad
# …repeat until git prints "<commit> is the first bad commit"
git bisect reset               # go back to where you started
```

With 1,000 commits in between, it takes about **10 tests**. See [Undoing Changes](/notes/git/undoing-changes) for more Git tools.

## Change one thing at a time

When you try a fix, change **one** thing, then test. If you change three things and the bug goes away, you don't know which change fixed it, or whether the other two broke something else. Undo experiments that didn't help.

## When it only fails sometimes

Bugs that come and go ("flaky" or "intermittent") usually depend on something that varies between runs:

| Varies | Examples |
|---|---|
| **Timing** | two requests finishing in a different order; a timeout on a slow network |
| **Data** | a particular user, record or character |
| **Environment** | only in production, only on Windows, only in Safari |
| **Time and dates** | only after midnight, at the end of the month, or across time zones |
| **Randomness** | shuffled order, random IDs |

Log enough detail to see what was different about the failing runs, then make that condition happen on purpose.

### Pass the date in

Code that reads the clock **inside** itself (`new Date()`, `datetime.now()`, `DateTime.Now`) gives a different answer depending on when it runs, so you can't make a "weekend only" or "after midnight" bug happen on demand. Pass the date (or time) in as a **parameter** instead; the caller supplies the real time, and a test or a debugging session can pass any date it likes:

```js
function isWeekend(date) {
  const day = date.getDay()        // 0 = Sunday, 6 = Saturday
  return day === 0 || day === 6
}

console.log(isWeekend(new Date(2024, 5, 15)))   // true: 15 June 2024 was a Saturday
console.log(isWeekend(new Date()))              // the real answer for today
```

```python
from datetime import date

def is_weekend(d):
    return d.weekday() >= 5        # 5 = Saturday, 6 = Sunday

print(is_weekend(date(2024, 6, 15)))   # True
print(is_weekend(date.today()))        # the real answer for today
```

```csharp
bool IsWeekend(DateTime date) =>
    date.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday;

Console.WriteLine(IsWeekend(new DateTime(2024, 6, 15)));   // True
Console.WriteLine(IsWeekend(DateTime.Now));                // the real answer for today
```

The same idea makes the code easy to test: see [Faking time](/notes/testing/mocks-stubs-and-fakes#faking-time).

## Quick recap

- Check the middle of the code path and halve the search.
- Shrink the input to the smallest one that fails.
- Build a minimal reproduction; it often reveals the bug.
- "It used to work": check recent changes, dependencies, the environment, or use `git bisect`.
- Change one thing at a time.
- For bugs that depend on the date or time, pass the date in as a parameter so you can choose it.
