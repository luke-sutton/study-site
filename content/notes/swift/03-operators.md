# Operators

> **Remember:** Swift's operators are familiar, but safer: `=` doesn't return a value (so `if x = 5` won't compile), arithmetic overflow **traps**, and there's **no `++` / `--`**. Use `??` and `?.` for optionals, and `...` / `..<` for ranges.

## Arithmetic

| Operator | Meaning | Example |
|---|---|---|
| `+` `-` `*` | Add, subtract, multiply | `2 * 3` → `6` |
| `/` | Divide | `7 / 2` → `3` (Ints) · `7.0 / 2` → `3.5` |
| `%` | Remainder (Int only) | `7 % 2` → `1` |
| `&+` `&-` `&*` | Overflow operators (wrap instead of crash) | `Int.max &+ 1` |

```swift
var x = 10
x += 5      // 15  (no x++ in Swift)
x -= 1
x *= 2
pow(2.0, 10.0)                  // 1024.0 (Foundation)
7.0.truncatingRemainder(dividingBy: 2)   // remainder for Doubles
```

## Comparison

`==`, `!=`, `>`, `<`, `>=`, `<=`

```swift
"apple" == "apple"     // true — strings compare by value
obj1 === obj2          // identity: same class instance?
```

Custom types get `==` by conforming to `Equatable`.

## Logical

```swift
isAdult && hasTicket
isAdmin || isOwner
!isBanned
```

Conditions must be `Bool` — `if count { }` doesn't compile.

## Ternary

```swift
let label = age >= 18 ? "adult" : "minor"
```

## Nil-coalescing and optional chaining

```swift
let name = nickname ?? "Guest"                // default if nil
let streetLength = user?.address?.street.count // Int? — nil if any link is nil
user?.notify()                                 // only calls if user isn't nil
```

## Range operators

```swift
1...5       // closed range: 1, 2, 3, 4, 5
1..<5       // half-open range: 1, 2, 3, 4
...5        // one-sided: up to and including 5
2...        // one-sided: from 2 onwards

for i in 1...3 { print(i) }
let slice = array[1..<3]
(1...10).contains(5)          // true
```

## Type checking and casting

```swift
if item is Movie { }                    // type check
if let movie = item as? Movie { }       // conditional cast → Movie?
let movie = item as! Movie              // forced cast — crashes if wrong ⚠️
let number = 42 as Double               // literal conversion
```

## Pattern matching operator

```swift
switch age {
case 0..<13: print("child")
case 13...19: print("teen")
default: print("adult")
}
if case 1...5 = rating { }
```

## Custom operators

Swift lets you **overload** operators for your types:

```swift
struct Vector { var x, y: Double }
extension Vector {
    static func + (lhs: Vector, rhs: Vector) -> Vector {
        Vector(x: lhs.x + rhs.x, y: lhs.y + rhs.y)
    }
}
```

## Quick recap

- No `++`; use `+= 1`. Int division truncates; overflow crashes unless you use `&+`.
- `==` value equality, `===` class identity.
- `??` default, `?.` optional chaining.
- `1...5` closed, `1..<5` half-open; `as?` safe cast, `as!` forced cast.
