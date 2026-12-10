# Tracing Code by Hand

> **Remember:** To trace code, **pretend to be the computer**. Go one line at a time and keep a **trace table** with a column for every variable. Never guess a value: write it down, then move to the next line.

## What tracing is

Tracing means running the code **in your head** (or on paper), one line at a time, writing down what each variable holds. It's how you answer "what does this print?" without a computer, and it's how you find the exact line where a bug happens.

The tool is a **trace table**: one column per variable (plus one for output), and a new row every time something changes.

## How to build a trace table

1. Write a column heading for **each variable**, plus **Output**.
2. Go through the code **one line at a time**, in the order it runs.
3. When a variable changes, write its new value on a **new row**. Leave the others blank or repeat them.
4. For a loop condition, write down whether it's **true or false** each time it's checked.
5. When something is printed, write it in the Output column.

## A first example: swapping two values

```js
let a = 3
let b = 5
let temp = a
a = b
b = temp
console.log(a, b)   // 5 3
```

```python
a = 3
b = 5
temp = a
a = b
b = temp
print(a, b)   # 5 3
```

```swift
var a = 3
var b = 5
let temp = a
a = b
b = temp
print(a, b)   // 5 3
```

```csharp
int a = 3;
int b = 5;
int temp = a;
a = b;
b = temp;
Console.WriteLine($"{a} {b}");   // 5 3
```

| Line | a | b | temp | Output |
|---|---|---|---|---|
| `a = 3` | 3 | | | |
| `b = 5` | 3 | 5 | | |
| `temp = a` | 3 | 5 | 3 | |
| `a = b` | **5** | 5 | 3 | |
| `b = temp` | 5 | **3** | 3 | |
| print | | | | `5 3` |

Notice that after `a = b`, **both** variables hold 5 for a moment. That's why `temp` is needed: without it, the 3 would be lost.

## Tracing a loop

Loops are where tracing really helps, because the same lines run many times with different values.

```js
let n = 4
let result = 1
while (n > 1) {
  result *= n
  n--
}
console.log(result)   // 24
```

```python
n = 4
result = 1
while n > 1:
    result *= n
    n -= 1
print(result)   # 24
```

```swift
var n = 4
var result = 1
while n > 1 {
    result *= n
    n -= 1
}
print(result)   // 24
```

```csharp
int n = 4;
int result = 1;
while (n > 1)
{
    result *= n;
    n--;
}
Console.WriteLine(result);   // 24
```

| Step | n | result | `n > 1`? |
|---|---|---|---|
| start | 4 | 1 | true |
| 1st pass | 3 | 4 (1 × 4) | true |
| 2nd pass | 2 | 12 (4 × 3) | true |
| 3rd pass | 1 | 24 (12 × 2) | **false**: stop |

It prints `24`. Having traced it, you can also say what it **does**: it multiplies 4 × 3 × 2, so it works out the factorial of the starting `n`.

## Tips for tracing

- **Use small inputs.** Trace with a list of 3 items, not 300. If it works for 3, the pattern usually holds.
- **Watch the first and last pass.** Most bugs live at the edges: the first time round a loop, the last time, or when the list is empty.
- **Write the condition check every time.** "Is `i < 3`?" is easy to skip in your head, and that's exactly where off-by-one mistakes hide.
- **Don't trust the names.** A variable called `total` might not hold a total. Trace what the code does, not what the names promise.
- **Keep going until the end.** Finish the trace even when you think you know the answer; the surprise is usually in the last step.

## Let the debugger draw the table

A **debugger** is a trace table that fills itself in. Every editor has one (VS Code, Rider, Xcode, PyCharm, and the browser's DevTools):

| Action | What it does |
|---|---|
| **Breakpoint** | Click next to a line number; the program pauses there |
| **Step over** | Run the current line, then pause on the next one |
| **Step into** | If the line calls a function, go inside it |
| **Step out** | Finish the current function and pause back where it was called |
| **Watch / Variables panel** | Shows every variable's current value: your trace table |

> **Tip:** Practise both. In an interview you won't have a debugger, so tracing by hand is what gets tested. In your day-to-day work, the debugger is faster.

## Quick recap

- A trace table has a column per variable and a row per change.
- Go one line at a time, and record every loop condition check.
- Small inputs, careful edges, and finish the trace.
- A debugger does the same job automatically.
