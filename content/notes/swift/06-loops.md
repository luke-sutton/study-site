# Loops

> **Remember:** `for-in` loops over **items** of any sequence — arrays, strings, dictionaries and **ranges** (`0..<n`). Use `enumerated()` for index + item, `stride` for custom steps, and `while` / `repeat-while` when you don't know how many times you'll loop.

## Which loop should I use?

| I want to… | Use |
|---|---|
| Go through every item | `for item in items` |
| Count from 0 to n-1 | `for i in 0..<n` |
| Index **and** item | `for (i, item) in items.enumerated()` |
| Step by 2 / count down | `for i in stride(from: 10, to: 0, by: -2)` |
| Keys and values of a dictionary | `for (key, value) in dict` |
| Repeat until a condition changes | `while condition { }` |
| Run at least once | `repeat { } while condition` |
| Build a new array from an old one | `items.map { }` / `items.filter { }` |

## for-in over ranges

```swift
for i in 0..<5 {             // 0, 1, 2, 3, 4  (half-open)
    print(i)
}

for i in 1...3 {             // 1, 2, 3  (closed)
    print(i)
}

for _ in 1...3 {             // repeat 3 times — _ ignores the value
    print("Hi")
}
```

Swift has **no C-style `for (i = 0; i < n; i++)` loop** — use ranges or `stride`.

## stride — custom steps

```swift
for i in stride(from: 0, to: 10, by: 2) {         // 0, 2, 4, 6, 8   (to: excludes the end)
    print(i)
}
for i in stride(from: 10, through: 0, by: -5) {   // 10, 5, 0        (through: includes it)
    print(i)
}
for i in (0..<5).reversed() {                     // 4, 3, 2, 1, 0
    print(i)
}
```

## for-in over collections

```swift
let fruits = ["apple", "banana", "cherry"]
for fruit in fruits {
    print(fruit)
}

for (index, fruit) in fruits.enumerated() {
    print("\(index): \(fruit)")
}

for index in fruits.indices {
    print(index, fruits[index])
}

for char in "hello" {
    print(char)
}

let ages = ["Ann": 31, "Bo": 25]
for (name, age) in ages {                  // dictionaries are UNORDERED
    print("\(name) is \(age)")
}
for name in ages.keys.sorted() {           // sort for a stable order
    print(name, ages[name]!)
}
```

## Filtering inside the loop with where

```swift
for n in 1...10 where n % 2 == 0 {
    print(n)                     // 2, 4, 6, 8, 10
}
```

## while and repeat-while

```swift
var attempts = 0
while attempts < 3 {
    print("Trying \(attempts)")
    attempts += 1
}

var input: String?
repeat {
    input = readLine()           // body runs at least once
} while input != "yes"
```

> **Warning:** Make sure the condition eventually becomes false, or the loop never ends.

## break, continue and labels

```swift
for n in [1, 2, 3, 4, 5, 6] {
    if n == 2 { continue }       // skip this one
    if n == 5 { break }          // stop the loop
    print(n)                     // 1, 3, 4
}

outer: for row in grid {
    for cell in row {
        if cell == target { break outer }    // leave both loops
    }
}
```

## Functional alternatives

```swift
let nums = [1, 2, 3, 4]
nums.forEach { print($0) }                       // can't break out of forEach
let doubled = nums.map { $0 * 2 }                // [2, 4, 6, 8]
let evens = nums.filter { $0 % 2 == 0 }          // [2, 4]
let total = nums.reduce(0, +)                    // 10
let first = nums.first { $0 > 2 }                // Optional(3)
```

## Async loops

```swift
for url in urls {
    let (data, _) = try await URLSession.shared.data(from: url)   // one at a time
}

for await message in messageStream {               // AsyncSequence
    print(message)
}
```

## Quick recap

- `for i in 0..<n` (half-open) or `1...n` (closed); no C-style `for`.
- `stride(from:to:by:)` for steps and counting down.
- `enumerated()` for index + item; `for (k, v) in dict` (unordered).
- `where` filters in the loop; labels exit nested loops.
- `while`, `repeat-while`; `map` / `filter` / `reduce` to transform.
