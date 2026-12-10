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

```swift
func describe(_ temp: Int) -> String {
    if temp > 25 { return "hot" }
    else if temp > 15 { return "warm" }
    else if temp > 5 { return "cool" }
    else { return "cold" }
}

print(describe(30))   // hot
print(describe(15))   // cool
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

```swift
func average(_ nums: [Double]) -> Double {
    guard !nums.isEmpty else { return 0 }    // guard clause
    var total = 0.0
    for n in nums { total += n }
    return total / Double(nums.count)
}

print(average([]))          // 0.0
print(average([2, 4, 9]))   // 5.0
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
| Swift | `0..<5` | 0, 1, 2, 3, 4 |
| Swift | `1...5` | 1, 2, 3, 4, 5 (the end is **included**) |
| Swift | `stride(from: 10, to: 0, by: -3)` | 10, 7, 4, 1 |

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

```swift
let readings = [4, 7, -1, 9, -3]
var total = 0
for r in readings {
    if r == 9 { break }        // stop at 9
    if r < 0 { continue }      // skip negatives
    total += r
}
print(total)   // 11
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

```swift
for row in 1...2 {
    for col in 1...3 {
        print("\(row),\(col)")
    }
}
// 1,1  1,2  1,3  2,1  2,2  2,3   (6 lines: 2 × 3)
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

## Errors jump out

When an error (exception) is thrown, the current line stops and the program **jumps** to the nearest `catch` / `except` block, skipping everything in between. If there isn't one, the program stops. So when reading code inside a `try`, remember that any line might be the last one to run.

## Quick recap

- In an `if` chain, only the **first** true branch runs; check the boundary values.
- Read **guard clauses** first: they handle the special cases.
- For every loop, work out **how many times** it runs and with which values.
- `break` leaves the loop, `continue` skips to the next pass.
- Nested loops multiply: outer × inner passes.
