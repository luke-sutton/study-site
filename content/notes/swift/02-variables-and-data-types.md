# Variables & Data Types

> **Remember:** Use **`let`** for constants (the default choice) and **`var`** only for values that change. Swift is statically typed with strong **type inference**, and a normal variable can **never be nil** — only optionals can.

## let and var

```swift
let pi = 3.14159           // constant — can't be reassigned
var score = 0              // variable
score = 10
pi = 3                     // ❌ error: cannot assign to value: 'pi' is a 'let' constant

let name: String = "Ann"   // explicit type annotation
var age = 30               // inferred as Int
age = "thirty"             // ❌ type can't change
```

> **Tip:** Xcode warns when a `var` is never changed — switch it to `let`.

## Basic types

| Type | Example | Notes |
|---|---|---|
| `Int` | `42`, `1_000_000` | 64-bit on modern devices |
| `Double` | `3.14` | Default for decimals (64-bit) |
| `Float` | `3.14` as Float | 32-bit, less precise |
| `Bool` | `true`, `false` | |
| `String` | `"Hello"` | Value type, Unicode-correct |
| `Character` | `"A"` as Character | One user-perceived character |
| `Decimal` | `Decimal(string: "19.99")` | Exact — use for money (Foundation) |

Others: `Int8`…`Int64`, `UInt`, `Date`, `UUID`, `Data`, `URL` (Foundation).

## Type inference and conversion

```swift
let a = 5          // Int
let b = 2.5        // Double
let c = a + b      // ❌ no implicit conversion between Int and Double
let d = Double(a) + b    // ✅ 7.5
let e = Int(2.9)         // 2 (truncates)
let f = Int("42")        // Int? — Optional, because the string may not be a number
let g = String(42)       // "42"
```

> **Gotcha:** Swift **never** converts numeric types implicitly. Convert explicitly with `Double(x)`, `Int(x)`.

## Optionals (preview)

A type followed by `?` can hold a value **or `nil`**:

```swift
var nickname: String? = nil
nickname = "Annie"

if let nickname {                    // unwrap safely
    print("Hi \(nickname)")
}
let display = nickname ?? "Guest"    // default if nil
```

See the *Optionals* page for everything about them.

## Tuples

```swift
let point = (x: 3, y: 4)
print(point.x)
let (status, message) = (404, "Not Found")    // decompose
```

## Type aliases

```swift
typealias UserID = String
let id: UserID = "u_123"
```

## Value types vs reference types

| Value types (copied) | Reference types (shared) |
|---|---|
| `struct`, `enum`, tuples | `class`, `actor`, closures |
| `Int`, `String`, `Array`, `Dictionary` (all structs!) | `UIView`, your own classes |

```swift
var a = [1, 2]
var b = a
b.append(3)          // a is still [1, 2] — arrays are value types
```

Swift uses **copy-on-write**, so copying a big array is cheap until one copy changes.

## Integer overflow

```swift
let max = Int.max
let boom = max + 1            // ❌ crashes at runtime (overflow trap)
let wrapped = max &+ 1        // overflow operator: wraps around deliberately
```

## Quick recap

- `let` by default, `var` when it changes.
- `Int`, `Double`, `Bool`, `String`, `Character`; no implicit numeric conversion.
- Normal types can't be nil — use `Type?` optionals.
- Structs (including `Array`, `String`) are value types; classes are reference types.
