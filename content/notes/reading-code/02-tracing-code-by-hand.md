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

## Indexing and slicing

Tracing questions lean on a handful of everyday operations, so it pays to know them cold. The first is reading items by position.

- Indexes start at **0**, so the last item is at `length - 1`.
- Python lets you count from the end with **negative** indexes: `s[-1]` is the last item. C# uses `^1`; JavaScript has `.at(-1)`.
- A **slice** takes a run of items from a start index **up to, but not including**, an end index.

```js
const s = 'reading'
console.log(s[0], s[s.length - 1])   // r g
console.log(s.slice(1, 4))           // ead  (index 4 isn't included)
console.log(s.slice(-3))             // ing  (the last three)

const nums = [10, 20, 30, 40]
console.log(nums.slice(1, 3))        // [ 20, 30 ]
```

```python
s = "reading"
print(s[0], s[-1])      # r g
print(s[1:4])           # ead  (index 4 isn't included)
print(s[-3:])           # ing  (the last three)

nums = [10, 20, 30, 40]
print(nums[1:3])        # [20, 30]
```

```csharp
string s = "reading";
Console.WriteLine($"{s[0]} {s[^1]}");    // r g
Console.WriteLine(s[1..4]);              // ead  (index 4 isn't included)
Console.WriteLine(s.Substring(1, 3));    // ead  (start at 1, take 3)

int[] nums = { 10, 20, 30, 40 };
Console.WriteLine(string.Join(", ", nums[1..3]));   // 20, 30
```

> **Tip:** A slice from `a` to `b` holds `b - a` items: `s[1:4]` is 3 characters. That quick check catches most slicing mistakes.

## Adding and removing items

| What you want | JavaScript | Python | C# (`List<T>`) |
|---|---|---|---|
| Add to the end | `push(x)` | `append(x)` | `Add(x)` |
| Remove the last item (and get it back) | `pop()` | `pop()` | `RemoveAt(list.Count - 1)` |
| Remove the first matching value | `splice(list.indexOf(x), 1)` | `remove(x)` | `Remove(x)` |
| Remove at an index | `splice(i, 1)` | `pop(i)` or `del items[i]` | `RemoveAt(i)` |

Adding to the end and taking from the end makes a **stack**: last in, first out. JavaScript and Python use an ordinary list for this; C# has a `Stack<T>` class.

```js
const stack = []
stack.push(1); stack.push(2); stack.push(3)   // [1, 2, 3]
const top = stack.pop()                       // 3
console.log(top, stack)                       // 3 [ 1, 2 ]
```

```python
stack = []
stack.append(1); stack.append(2); stack.append(3)   # [1, 2, 3]
top = stack.pop()                                   # 3
print(top, stack)                                   # 3 [1, 2]
```

```csharp
var stack = new Stack<int>();
stack.Push(1); stack.Push(2); stack.Push(3);
int top = stack.Pop();                                     // 3
Console.WriteLine($"{top} {string.Join(",", stack)}");     // 3 2,1
```

> **Gotcha:** Looping over (or joining) a C# `Stack<T>` gives the items **from the top down**, newest first. That's why the C# version prints `2,1`, not `1,2`.

## Pairing, removing duplicates and sorting

Three Python built-ins turn up in a lot of short tracing questions:

- `zip(a, b)` pairs items up by position, and **stops at the shorter** list. `dict(zip(keys, values))` builds a dictionary from two lists.
- `set(items)` removes duplicates (a set has no order).
- `sorted(items)` returns a **new** sorted list and leaves the original alone.

```python
names = ["ann", "bob", "cy"]
ages = [31, 27]
print(list(zip(names, ages)))    # [('ann', 31), ('bob', 27)]: cy has no partner
print(dict(zip(names, ages)))    # {'ann': 31, 'bob': 27}

data = [3, 1, 4, 1, 5]
print(sorted(set(data)))         # [1, 3, 4, 5]
print(sorted(set(data))[-2:])    # [4, 5]: the two biggest
```

The same ideas in the other languages: JavaScript uses `[...new Set(items)]` to remove duplicates; C# uses LINQ's `Zip`, `Distinct()` and `OrderBy`.

## Tips for tracing

- **Use small inputs.** Trace with a list of 3 items, not 300. If it works for 3, the pattern usually holds.
- **Watch the first and last pass.** Most bugs live at the edges: the first time round a loop, the last time, or when the list is empty.
- **Write the condition check every time.** "Is `i < 3`?" is easy to skip in your head, and that's exactly where off-by-one mistakes hide.
- **Don't trust the names.** A variable called `total` might not hold a total. Trace what the code does, not what the names promise.
- **Keep going until the end.** Finish the trace even when you think you know the answer; the surprise is usually in the last step.

## Let the debugger draw the table

A **debugger** is a trace table that fills itself in. Every editor has one (VS Code, Rider, PyCharm, and the browser's DevTools):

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
- Indexes start at 0, and a slice stops **before** its end index.
- `pop()` takes from the end (a stack); `zip` stops at the shorter list; `sorted` returns a new list.
- A debugger does the same job automatically.
