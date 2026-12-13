# Following Control Flow

> **Remember:** Control flow is the **order** in which lines run. Find where the code **branches** (`if`, `switch`), **repeats** (loops) and **leaves early** (`return`, `break`, `continue`, errors). Everything else simply runs from top to bottom.

## Branches: only one path runs

In an `if` / `else if` / `else` chain, the conditions are checked **from the top**, and only the **first** one that's true runs. The rest are skipped, even if they'd also be true.

```js
function describe(temp) {
  if (temp > 25) return 'hot'
  else if (temp > 15) return 'warm'
  else if (temp > 5) return 'cool'
  else return 'cold'
}

console.log(describe(30))   // hot
console.log(describe(15))   // cool
```

```python
def describe(temp):
    if temp > 25:
        return "hot"
    elif temp > 15:
        return "warm"
    elif temp > 5:
        return "cool"
    else:
        return "cold"

print(describe(30))   # hot
print(describe(15))   # cool
```

```csharp
string Describe(int temp)
{
    if (temp > 25) return "hot";
    else if (temp > 15) return "warm";
    else if (temp > 5) return "cool";
    else return "cold";
}

Console.WriteLine(Describe(30));   // hot
Console.WriteLine(Describe(15));   // cool
```

30 is also greater than 15 and 5, but only `hot` is returned because that check comes first. And 15 is **not** greater than 15, so it falls through to `cool`. When reading a chain like this, always check the **boundary values** (here 25, 15 and 5) against `>` versus `>=`.

## One-line choices: the ternary operator

The **ternary operator** is an `if`/`else` squeezed into one expression. It gives back one of two values.

```js
const n = 7
console.log(n % 2 === 0 ? 'even' : 'odd')   // odd
```

```python
n = 7
print("even" if n % 2 == 0 else "odd")      # odd
```

```csharp
int n = 7;
Console.WriteLine(n % 2 == 0 ? "even" : "odd");   // odd
```

Read JavaScript and C# as "**condition** `?` value if true `:` value if false". Python puts the condition in the middle: "value **if** condition **else** other value". A chain like `a ? x : b ? y : z` reads exactly like an `else if` chain: the first true condition wins.

## Combining conditions: `and`, `or` and `not`

| Meaning | JavaScript / C# | Python | True when… |
|---|---|---|---|
| and | `&&` | `and` | **both** sides are true |
| or | `\|\|` | `or` | **at least one** side is true |
| not | `!` | `not` | the value is false |

```python
age = 16
has_ticket = True
print(age >= 18 and has_ticket)   # False: the first side is already false
print(age >= 18 or has_ticket)    # True: one side is enough
```

Both operators **short-circuit**: they stop as soon as the answer is known. In `a and b`, if `a` is false, `b` is never even run.

> **Gotcha:** In JavaScript and Python, `||` / `or` and `&&` / `and` give back one of the **values**, not always `true` or `false`. `name || 'guest'` gives `'guest'` when `name` is empty, but `count || 10` also gives 10 when `count` is `0`, because 0 counts as false. Use `??` in JavaScript (or an explicit `is None` check in Python) when 0 is a real value.

## Early returns and guard clauses

A `return` ends the function **immediately**. Many functions start with **guard clauses**: checks that return early for bad or special input, so the main code below can assume everything is fine.

```js
function average(nums) {
  if (nums.length === 0) return 0       // guard clause
  let total = 0
  for (const n of nums) total += n
  return total / nums.length
}

console.log(average([]))          // 0
console.log(average([2, 4, 9]))   // 5
```

```python
def average(nums):
    if not nums:                    # guard clause
        return 0
    total = 0
    for n in nums:
        total += n
    return total / len(nums)

print(average([]))          # 0
print(average([2, 4, 9]))   # 5.0
```

```csharp
double Average(int[] nums)
{
    if (nums.Length == 0) return 0;          // guard clause
    int total = 0;
    foreach (int n in nums) total += n;
    return (double)total / nums.Length;
}

Console.WriteLine(Average(new int[0]));         // 0
Console.WriteLine(Average(new[] { 2, 4, 9 }));  // 5
```

When you read a function, **read the guard clauses first**: they tell you which inputs are handled specially, and what the rest of the function can take for granted.

## Loops: how many times?

The first question for any loop is **how many times does it run, and with which values?** Read the loop header carefully, because the difference between "up to" and "up to and including" is the most common bug there is.

| Language | Loop header | Values it produces |
|---|---|---|
| JavaScript / C# | `for (let i = 0; i < 5; i++)` | 0, 1, 2, 3, 4 |
| JavaScript / C# | `for (let i = 1; i <= 5; i++)` | 1, 2, 3, 4, 5 |
| JavaScript / C# | `for (let i = 10; i > 0; i -= 3)` | 10, 7, 4, 1 |
| Python | `range(5)` | 0, 1, 2, 3, 4 |
| Python | `range(1, 6)` | 1, 2, 3, 4, 5 (the end is **excluded**) |
| Python | `range(0, 10, 3)` | 0, 3, 6, 9 |

A `while` loop runs **as long as** its condition is true. To read one, find what changes inside the loop that will eventually make the condition false. If nothing does, it loops forever.

## `break` and `continue`

- `break` leaves the loop **completely**.
- `continue` skips **the rest of this pass** and goes straight to the next one.

```js
const readings = [4, 7, -1, 9, -3]
let total = 0
for (const r of readings) {
  if (r === 9) break        // stop at 9
  if (r < 0) continue       // skip negatives
  total += r
}
console.log(total)   // 11
```

```python
readings = [4, 7, -1, 9, -3]
total = 0
for r in readings:
    if r == 9:
        break               # stop at 9
    if r < 0:
        continue            # skip negatives
    total += r
print(total)   # 11
```

```csharp
int[] readings = { 4, 7, -1, 9, -3 };
int total = 0;
foreach (int r in readings)
{
    if (r == 9) break;         // stop at 9
    if (r < 0) continue;       // skip negatives
    total += r;
}
Console.WriteLine(total);   // 11
```

| r | What happens | total |
|---|---|---|
| 4 | added | 4 |
| 7 | added | 11 |
| -1 | `continue`: skipped | 11 |
| 9 | `break`: loop ends | 11 |
| -3 | never reached | |

## Nested loops

With a loop inside a loop, the **inner loop runs all the way through** for **each** pass of the outer loop. So the total number of inner passes is *outer count × inner count*.

```js
for (let row = 1; row <= 2; row++) {
  for (let col = 1; col <= 3; col++) {
    console.log(`${row},${col}`)
  }
}
// 1,1  1,2  1,3  2,1  2,2  2,3   (6 lines: 2 × 3)
```

```python
for row in range(1, 3):
    for col in range(1, 4):
        print(f"{row},{col}")
# 1,1  1,2  1,3  2,1  2,2  2,3   (6 lines: 2 × 3)
```

```csharp
for (int row = 1; row <= 2; row++)
{
    for (int col = 1; col <= 3; col++)
    {
        Console.WriteLine($"{row},{col}");
    }
}
// 1,1  1,2  1,3  2,1  2,2  2,3   (6 lines: 2 × 3)
```

This is also how to spot slow code: a loop over n items inside another loop over n items is **O(n²)**. See [Big O](/notes/algorithms/big-o).

> **Gotcha:** `break` only leaves the **innermost** loop it's in. The outer loop carries on.

## How fast does it grow?

Once you know how many times each loop runs, you can say how the work **grows** as the input gets bigger. This is **Big O** notation, and reading code is where you'll use it most:

| Shape of the code | Growth | Example |
|---|---|---|
| No loop over the input | **O(1)**: constant | read `items[0]`, look up a key in a dictionary or set |
| A loop that **halves** (or doubles) its counter each pass | **O(log n)** | `for (let i = 1; i < n; i *= 2)` runs about 10 times for 1,000 and 20 times for 1,000,000 |
| One loop over the input | **O(n)**: linear | sum a list; check each item against a set |
| An O(log n) loop inside a loop over n | **O(n log n)** | most built-in sorts |
| A loop over n inside a loop over n | **O(n²)** | compare every item with every other item |

```python
count = 0
i = 1
while i < 1000:
    i *= 2
    count += 1
print(count)   # 10: i goes 1, 2, 4 … 512, 1024
```

> **Tip:** Count the **loops over the input**, not the lines. A single loop that does a set or dictionary lookup each pass is still O(n), because each lookup is O(1). A loop that calls `list.includes()` or `x in some_list` each pass is O(n²) in disguise, because that check loops too.

There's much more in [Big O](/notes/algorithms/big-o).

## Errors jump out

When an error (exception) is thrown, the current line stops and the program **jumps** to the nearest `catch` / `except` block, skipping everything in between. If there isn't one, the program stops. So when reading code inside a `try`, remember that any line might be the last one to run.

## `finally` always runs

A `finally` block runs **whether or not** an error happened: after the `try` finishes normally, after a `catch` handles an error, and even when the `try` block `return`s. It's where clean-up code goes (closing a file, releasing a lock).

```js
function load() {
  try {
    console.log('try')
    return 'done'
  } finally {
    console.log('finally')
  }
}
console.log(load())   // try, finally, done
```

```python
def load():
    try:
        print("try")
        return "done"
    finally:
        print("finally")

print(load())   # try, finally, done
```

```csharp
string Load()
{
    try
    {
        Console.WriteLine("try");
        return "done";
    }
    finally
    {
        Console.WriteLine("finally");
    }
}
Console.WriteLine(Load());   // try, finally, done
```

The `return` value is worked out first, then `finally` runs, and only then does the function hand the value back. So `finally` prints **before** the caller prints `done`.

## Code that runs later: timers and promises

In JavaScript, a callback passed to `setTimeout` or `.then()` doesn't run where it's written. It's queued, and runs only after the current code has **finished**. Promise callbacks go first, then timers, even a timer with a 0 ms delay:

```js
console.log('A')
setTimeout(() => console.log('B'), 0)
Promise.resolve().then(() => console.log('C'))
console.log('D')
// A D C B
```

1. `A` and `D` print straight away: ordinary code always finishes first.
2. `C` is next: promise callbacks run as soon as the current code ends.
3. `B` is last: timers wait until the promise callbacks are done.

This queueing is called the **event loop**. See [The event loop](/notes/javascript/asynchronous-programming#the-event-loop) for more.

## Quick recap

- In an `if` chain, only the **first** true branch runs; check the boundary values.
- `c ? a : b` (`a if c else b` in Python) picks one of two values; `and`/`or` stop as soon as the answer is known.
- Read **guard clauses** first: they handle the special cases.
- For every loop, work out **how many times** it runs and with which values.
- `break` leaves the loop, `continue` skips to the next pass.
- Nested loops multiply: outer × inner passes.
- Halving loop = O(log n), one loop = O(n), loop inside loop = O(n²).
- `finally` runs whatever happens, even after a `return`.
- In JavaScript, ordinary code runs first, then promise callbacks, then timers.
