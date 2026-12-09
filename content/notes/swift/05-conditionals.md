# Conditionals

> **Remember:** `if` / `else if` / `else` with **no brackets** but **required braces**. `switch` must be **exhaustive**, doesn't fall through, and can match ranges, tuples and enum cases. Use `guard` for early exits.

## if / else if / else

```swift
let score = 72

if score >= 90 {
    print("A")
} else if score >= 70 {
    print("B")
} else {
    print("C")
}
```

Conditions must be `Bool`: `if items.count > 0` — or better, `if !items.isEmpty`.

## Combining conditions

```swift
if age >= 18 && hasTicket { }
if isAdmin || isOwner { }
if let user, user.isActive { }       // unwrap and check in one line (comma = AND)
```

## if as an expression (Swift 5.9+)

```swift
let label = if score >= 50 { "Pass" } else { "Fail" }
let label2 = score >= 50 ? "Pass" : "Fail"     // ternary
```

## guard — exit early

`guard` checks a condition and **must leave the scope** (`return`, `throw`, `break`) if it fails. Unwrapped values stay available after it:

```swift
func ship(_ order: Order?) -> String {
    guard let order else { return "No order" }
    guard order.isPaid else { return "Not paid" }
    return "Shipping order \(order.id)"       // `order` is unwrapped here
}
```

> **Tip:** `guard` keeps the "happy path" un-indented. Use it for preconditions at the top of functions.

## switch

```swift
switch day {
case "Sat", "Sun":                 // several values
    print("Weekend")
case "Mon":
    print("Back to work")
default:                            // required unless every case is covered
    print("Weekday")
}
```

- **No implicit fall-through** — no `break` needed. Use `fallthrough` explicitly if you really want it.
- Must be **exhaustive**: cover every value or add `default`.

### Powerful matching

```swift
switch score {
case 90...100: print("A")           // ranges
case 70..<90:  print("B")
default:       print("C")
}

switch point {                       // tuples
case (0, 0):       print("origin")
case (_, 0):       print("on the x-axis")     // _ matches anything
case let (x, y) where x == y:                 // bind values + where clause
    print("diagonal at \(x)")
default:           print("somewhere else")
}

switch result {                      // enum with associated values
case .success(let data): print(data)
case .failure(let error): print(error)
}
```

`switch` can also be used as an expression:

```swift
let grade = switch score {
    case 90...: "A"
    case 70..<90: "B"
    default: "C"
}
```

## Quick recap

- `if cond { }` — no brackets, braces required, `Bool` only.
- `guard ... else { return }` for early exits; unwrapped values stay in scope.
- `switch` is exhaustive, no fall-through, matches ranges, tuples, enums, `where` clauses.
- `if` and `switch` can be expressions.
