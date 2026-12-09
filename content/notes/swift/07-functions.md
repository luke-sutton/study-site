# Functions

> **Remember:** Swift functions have **argument labels** that make calls read like sentences: `greet(person: "Ann")`. Use `_` to drop a label. **Closures** are unnamed functions, written `{ params in body }`.

## Defining and calling

```swift
func greet(person: String) -> String {
    return "Hello, \(person)!"
}
greet(person: "Ann")

func square(_ x: Int) -> Int { x * x }     // single expression: implicit return
square(4)

func log(_ message: String) {              // no return value (returns Void)
    print(message)
}
```

## Argument labels vs parameter names

```swift
func move(from start: Int, to end: Int) {  // label, then internal name
    print("Moving from \(start) to \(end)")
}
move(from: 1, to: 5)                        // reads like English

func add(_ a: Int, _ b: Int) -> Int { a + b }
add(2, 3)                                   // _ removes the label
```

## Default values and variadic parameters

```swift
func greet(_ name: String, greeting: String = "Hello") -> String {
    "\(greeting), \(name)!"
}
greet("Ann")
greet("Ann", greeting: "Hi")

func sum(_ numbers: Int...) -> Int {        // variadic → [Int]
    numbers.reduce(0, +)
}
sum(1, 2, 3)
```

## Returning several values

```swift
func minMax(_ nums: [Int]) -> (min: Int, max: Int)? {
    guard let lo = nums.min(), let hi = nums.max() else { return nil }
    return (lo, hi)
}
if let range = minMax([3, 1, 4]) {
    print(range.min, range.max)
}
```

## inout parameters

Parameters are **constants** by default. `inout` lets a function change the caller's variable:

```swift
func double(_ value: inout Int) { value *= 2 }
var n = 5
double(&n)          // n is now 10 — note the &
```

## Throwing and async functions

```swift
func load(path: String) throws -> String { ... }        // can throw
func fetch(url: URL) async throws -> Data { ... }       // async and can throw

let text = try load(path: "a.txt")
let data = try await fetch(url: url)
```

## Functions as values

```swift
func apply(_ f: (Int) -> Int, to value: Int) -> Int { f(value) }
apply(square, to: 5)                       // 25

let operation: (Int, Int) -> Int = add
```

## Closures

```swift
let doubled = [1, 2, 3].map({ (n: Int) -> Int in return n * 2 })   // full form
let doubled2 = [1, 2, 3].map { n in n * 2 }                        // inferred types, trailing closure
let doubled3 = [1, 2, 3].map { $0 * 2 }                            // shorthand argument names

let sorted = names.sorted { $0.count < $1.count }
let total = [1, 2, 3].reduce(0, +)                                 // an operator is a function too
```

**Trailing closure syntax:** if the last argument is a closure, write it after the brackets.

### Capturing and @escaping

Closures **capture** variables from their surroundings. A closure stored for later (e.g. a completion handler) must be marked `@escaping`:

```swift
var handlers: [() -> Void] = []
func onEvent(_ handler: @escaping () -> Void) {
    handlers.append(handler)
}
```

In classes, capture `self` weakly in escaping closures to avoid retain cycles: `{ [weak self] in self?.update() }` (see *Memory & ARC*).

## Nested functions and recursion

```swift
func factorial(_ n: Int) -> Int {
    n <= 1 ? 1 : n * factorial(n - 1)
}
```

## Quick recap

- `func name(label param: Type) -> Return`; `_` hides the label.
- Defaults, variadics (`Int...`), `inout` with `&`.
- `throws` / `async` in the signature; `try` / `await` at the call.
- Closures `{ x in ... }`, `$0` shorthand, trailing closures; `@escaping` for stored closures.
