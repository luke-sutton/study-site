# Using a Debugger

> **Remember:** A debugger **pauses** your program at a **breakpoint** so you can look at every variable and the call stack, then **step** through one line at a time. It's print debugging without editing the code, and it shows you everything at once.

## Why use a debugger?

Print debugging means guessing which values to print, re-running, and repeating. A debugger lets you **stop time** at any line and look around: every variable, every object's contents, and the chain of calls that got you there. You can even change a value and carry on.

## The core actions

| Action | What it does | Typical shortcut (VS Code) |
|---|---|---|
| **Breakpoint** | Pause when execution reaches this line | click left of the line number, or F9 |
| **Continue** | Run until the next breakpoint | F5 |
| **Step over** | Run the current line (including any calls) and pause on the next | F10 |
| **Step into** | Go inside the function called on this line | F11 |
| **Step out** | Finish the current function and pause back in its caller | Shift + F11 |
| **Restart / Stop** | Start again, or end the session | Ctrl/Cmd + Shift + F5, Shift + F5 |

The panels you'll use:

| Panel | Shows |
|---|---|
| **Variables** | every variable in scope right now, with its value |
| **Watch** | expressions you choose to track, like `items.length` or `total > 100` |
| **Call stack** | the functions that led here; click one to see **its** variables |
| **Breakpoints** | a list of all your breakpoints, to turn on and off |
| **Debug console** | type an expression to evaluate it while paused |

## Smarter breakpoints

- **Conditional breakpoint:** only pause when a condition is true, e.g. `order.id === 1234` or `i === 999`. Essential inside a loop that runs thousands of times.
- **Logpoint:** print a message without pausing (and without editing the code). It's print debugging done by the debugger.
- **Break on exceptions:** pause at the moment an error is thrown, with all the variables still there to inspect.

## Starting the debugger in each language

| Language | Tools | Quick start |
|---|---|---|
| JavaScript in the browser | DevTools → **Sources** tab (Chrome, Edge, Firefox, Safari) | click a line number, or put `debugger` in the code |
| Node.js | VS Code's JavaScript Debug Terminal, or `node --inspect` | run your script from a **JavaScript Debug Terminal** in VS Code |
| Python | VS Code / PyCharm, or the built-in **pdb** | add `breakpoint()` on a line and run the script |
| C# | Visual Studio, Rider, or VS Code with C# Dev Kit | press F5 with a breakpoint set |
| Swift | Xcode (built on **LLDB**) | click the line-number gutter, then run (Cmd + R) |

Two lines of code can start the debugger for you:

```js
function applyDiscount(price, code) {
  debugger              // pauses here if DevTools (or a debugger) is open
  return code === 'HALF' ? price / 2 : price
}
```

```python
def apply_discount(price, code):
    breakpoint()        # opens pdb here: type n (next), s (step), p price (print), c (continue)
    return price / 2 if code == "HALF" else price
```

> **Warning:** Remove `debugger` and `breakpoint()` before committing. Linters (ESLint `no-debugger`, Ruff) can catch any you forget.

## A worked example

A function should return the average of the **positive** numbers, but `averagePositive([4, -2, 6])` returns 3.33 instead of 5.

```js
function averagePositive(nums) {
  let total = 0
  for (const n of nums) {
    if (n > 0) total += n
  }
  return total / nums.length
}
```

1. Put a breakpoint on the `return` line and run.
2. The Variables panel shows `total: 10` (correct: 4 + 6) and `nums.length: 3`.
3. So the **total** is right but the **count** is wrong: it divides by every number, not just the positive ones.
4. Fix: count the positive numbers too, and divide by that count.

The debugger didn't fix anything; it showed you the two facts you needed, in one run.

## Quick recap

- Breakpoint → look at variables and the call stack → step over / into / out.
- Use conditional breakpoints in loops and "break on exceptions" for crashes.
- `debugger` (JS) and `breakpoint()` (Python) start the debugger from code; remove them afterwards.
- Every editor's debugger works the same way, so learn one well.
