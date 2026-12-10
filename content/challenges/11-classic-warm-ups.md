# Classic Warm-ups

> **Remember:** Short warm-up questions test whether you can write **clean, correct code quickly** and talk about **edge cases**. Don't rush — state the approach, handle empty input, and mention complexity even for easy problems.

## FizzBuzz

**Difficulty:** Easy · **Pattern:** Loops + conditionals

#### 1. Understand

For numbers 1 to `n`: print `"Fizz"` for multiples of 3, `"Buzz"` for multiples of 5, `"FizzBuzz"` for multiples of both, otherwise the number.

```text
n = 15 → 1, 2, Fizz, 4, Buzz, Fizz, 7, 8, Fizz, Buzz, 11, Fizz, 13, 14, FizzBuzz
```

#### 4. Spot the pattern

Check **15 (both) first** — if you check 3 first, multiples of 15 would print only "Fizz".

#### 5. Pseudocode

```text
for i from 1 to n:
    if i divisible by 15: output "FizzBuzz"
    else if i divisible by 3: output "Fizz"
    else if i divisible by 5: output "Buzz"
    else: output i
```

#### 6. Code

```js
function fizzBuzz(n) {
  const result = []
  for (let i = 1; i <= n; i++) {
    if (i % 15 === 0) result.push('FizzBuzz')
    else if (i % 3 === 0) result.push('Fizz')
    else if (i % 5 === 0) result.push('Buzz')
    else result.push(String(i))
  }
  return result
}
```

```python
def fizz_buzz(n: int) -> list[str]:
    result = []
    for i in range(1, n + 1):
        if i % 15 == 0:
            result.append("FizzBuzz")
        elif i % 3 == 0:
            result.append("Fizz")
        elif i % 5 == 0:
            result.append("Buzz")
        else:
            result.append(str(i))
    return result
```

```swift
func fizzBuzz(_ n: Int) -> [String] {
    (1...n).map { i in
        switch (i % 3, i % 5) {
        case (0, 0): return "FizzBuzz"
        case (0, _): return "Fizz"
        case (_, 0): return "Buzz"
        default:     return String(i)
        }
    }
}
```

```csharp
public IList<string> FizzBuzz(int n)
{
    var result = new List<string>();
    for (int i = 1; i <= n; i++)
    {
        result.Add((i % 3, i % 5) switch
        {
            (0, 0) => "FizzBuzz",
            (0, _) => "Fizz",
            (_, 0) => "Buzz",
            _ => i.ToString()
        });
    }
    return result;
}
```

#### 8. Complexity & pitfalls

- **Time O(n)**. Mention how you'd make it extensible (a list of `(divisor, word)` rules) — a nice talking point.

---

## Reverse a String

**Difficulty:** Easy · **Pattern:** Two pointers / built-ins

#### 1. Understand

Reverse a string. Often asked **without** built-in reverse helpers.

```text
"hello" → "olleh"
```

#### 2. Clarify

- In place (as a character array) or return a new string? Unicode/emoji? (Swift handles grapheme clusters correctly; `split('')` in JS breaks emoji.)

#### 5. Pseudocode

```text
chars = string as an array
left = 0, right = last index
while left < right:
    swap chars[left] and chars[right]
    left += 1, right -= 1
return chars joined
```

#### 6. Code

```js
function reverseString(s) {
  const chars = [...s]                 // spread handles emoji better than split('')
  let left = 0
  let right = chars.length - 1
  while (left < right) {
    ;[chars[left], chars[right]] = [chars[right], chars[left]]
    left++
    right--
  }
  return chars.join('')
  // Built-in version: [...s].reverse().join('')
}
```

```python
def reverse_string(s: str) -> str:
    chars = list(s)
    left, right = 0, len(chars) - 1
    while left < right:
        chars[left], chars[right] = chars[right], chars[left]
        left += 1
        right -= 1
    return "".join(chars)
    # Built-in version: s[::-1]
```

```swift
func reverseString(_ s: String) -> String {
    var chars = Array(s)
    var left = 0, right = chars.count - 1
    while left < right {
        chars.swapAt(left, right)
        left += 1
        right -= 1
    }
    return String(chars)
    // Built-in version: String(s.reversed())
}
```

```csharp
public string ReverseString(string s)
{
    var chars = s.ToCharArray();
    int left = 0, right = chars.Length - 1;
    while (left < right)
    {
        (chars[left], chars[right]) = (chars[right], chars[left]);
        left++;
        right--;
    }
    return new string(chars);
    // Built-in version: Array.Reverse(chars) or new string(s.Reverse().ToArray())
}
```

#### 8. Complexity & pitfalls

- **Time O(n), space O(n)** (strings are immutable in all four languages, so a copy is needed).

---

## Fibonacci

**Difficulty:** Easy · **Pattern:** Recursion → memoisation → iteration

#### 1. Understand

Return the n-th Fibonacci number: `0, 1, 1, 2, 3, 5, 8, 13…` where `fib(n) = fib(n-1) + fib(n-2)`.

#### 3. Brute force

The direct recursive definition → **O(2ⁿ)** — `fib(40)` takes seconds because the same values are recomputed millions of times.

#### 4. Spot the pattern

Overlapping sub-problems → **memoise**, or build up from the bottom with two variables.

#### 5. Pseudocode

```text
if n < 2: return n
previous = 0, current = 1
repeat n - 1 times:
    previous, current = current, previous + current
return current
```

#### 6. Code

```js
function fib(n) {
  if (n < 2) return n
  let previous = 0
  let current = 1
  for (let i = 2; i <= n; i++) {
    ;[previous, current] = [current, previous + current]
  }
  return current
}

// Memoised recursive version
function fibMemo(n, memo = new Map()) {
  if (n < 2) return n
  if (!memo.has(n)) memo.set(n, fibMemo(n - 1, memo) + fibMemo(n - 2, memo))
  return memo.get(n)
}
```

```python
from functools import cache

def fib(n: int) -> int:
    if n < 2:
        return n
    previous, current = 0, 1
    for _ in range(n - 1):
        previous, current = current, previous + current
    return current

@cache                       # memoised recursive version
def fib_memo(n: int) -> int:
    return n if n < 2 else fib_memo(n - 1) + fib_memo(n - 2)
```

```swift
func fib(_ n: Int) -> Int {
    if n < 2 { return n }
    var previous = 0, current = 1
    for _ in 2...n {
        (previous, current) = (current, previous + current)
    }
    return current
}

// Memoised recursive version
var memo: [Int: Int] = [:]
func fibMemo(_ n: Int) -> Int {
    if n < 2 { return n }
    if let cached = memo[n] { return cached }
    let value = fibMemo(n - 1) + fibMemo(n - 2)
    memo[n] = value
    return value
}
```

```csharp
public long Fib(int n)
{
    if (n < 2) return n;
    long previous = 0, current = 1;
    for (int i = 2; i <= n; i++)
        (previous, current) = (current, previous + current);
    return current;
}

// Memoised recursive version
private readonly Dictionary<int, long> _memo = new();
public long FibMemo(int n)
{
    if (n < 2) return n;
    if (_memo.TryGetValue(n, out var cached)) return cached;
    return _memo[n] = FibMemo(n - 1) + FibMemo(n - 2);
}
```

#### 8. Complexity & pitfalls

| Version | Time | Space |
|---|---|---|
| Naive recursion | O(2ⁿ) | O(n) stack |
| Memoised | O(n) | O(n) |
| Iterative | O(n) | O(1) |

- Fibonacci numbers grow fast — `fib(93)` overflows a 64-bit integer. Mention `BigInt` / `BigInteger` if asked for large n.

---

## Character Frequency (Most Common Character)

**Difficulty:** Easy · **Pattern:** Hash map counting

#### 1. Understand

Return the character that appears most often in a string.

```text
"programming" → "r"  (r, g and m all appear twice — r reaches 2 first; clarify the tie rule)
```

#### 2. Clarify

- Ties: return the **first** to reach the highest count? Ignore spaces and case? Empty string → null?

#### 5. Pseudocode

```text
counts = empty map
best = none, bestCount = 0
for each char:
    counts[char] += 1
    if counts[char] > bestCount:
        best = char, bestCount = counts[char]
return best
```

#### 6. Code

```js
function mostCommonChar(s) {
  const counts = new Map()
  let best = null
  let bestCount = 0
  for (const c of s) {
    const count = (counts.get(c) ?? 0) + 1
    counts.set(c, count)
    if (count > bestCount) {
      best = c
      bestCount = count
    }
  }
  return best
}
```

```python
def most_common_char(s: str) -> str | None:
    counts: dict[str, int] = {}
    best, best_count = None, 0
    for c in s:
        counts[c] = counts.get(c, 0) + 1
        if counts[c] > best_count:
            best, best_count = c, counts[c]
    return best
    # Built-in: Counter(s).most_common(1)[0][0]
```

```swift
func mostCommonChar(_ s: String) -> Character? {
    var counts: [Character: Int] = [:]
    var best: Character? = nil
    var bestCount = 0
    for c in s {
        counts[c, default: 0] += 1
        if counts[c]! > bestCount {
            best = c
            bestCount = counts[c]!
        }
    }
    return best
}
```

```csharp
public char? MostCommonChar(string s)
{
    var counts = new Dictionary<char, int>();
    char? best = null;
    int bestCount = 0;
    foreach (var c in s)
    {
        counts[c] = counts.GetValueOrDefault(c) + 1;
        if (counts[c] > bestCount)
        {
            best = c;
            bestCount = counts[c];
        }
    }
    return best;
}
```

#### 7. Walk through

`"programming"`: p1 r1 o1 g1 **r2** (best r) a1 m1 m2 i1 n1 g2 → best stays **r** (first to reach 2 with this tie rule). Make sure the tie rule you implement is the one you agreed!

#### 8. Complexity & pitfalls

- **Time O(n), space O(k)** for k distinct characters.

## Quick recap

- FizzBuzz: check the combined case first.
- Reverse: two pointers on a character array; strings are immutable.
- Fibonacci: naive O(2ⁿ) → memo O(n) → iterative O(1) space.
- Counting: a hash map; clarify tie-breaking.
