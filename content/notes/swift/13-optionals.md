# Optionals

> **Remember:** An **optional** (`String?`) holds either a value **or `nil`**. Swift forces you to **unwrap** it before use, which eliminates most null-pointer crashes. Prefer `if let`, `guard let` and `??`; avoid force-unwrapping with `!`.

## Declaring optionals

```swift
var nickname: String? = nil       // may be nil
var name: String = "Ann"          // can NEVER be nil
name = nil                        // ❌ compile error

let age = Int("42")               // Int? — conversion might fail
let first = [Int]().first         // Int? — the array might be empty
let value = dict["key"]           // V? — the key might not exist
```

## Ways to unwrap

### if let

```swift
if let nickname {                       // Swift 5.7 shorthand for `if let nickname = nickname`
    print("Hi \(nickname)")             // nickname is a String here
} else {
    print("No nickname")
}

if let age = Int(input), age >= 18 {   // unwrap and check together
    print("Adult")
}
```

### guard let

```swift
func greet(_ name: String?) {
    guard let name else {
        print("No name")
        return
    }
    print("Hello \(name)")             // name stays unwrapped for the rest of the function
}
```

### Nil-coalescing ??

```swift
let display = nickname ?? "Guest"
let count = Int(input) ?? 0
```

### Optional chaining ?.

```swift
let length = user?.address?.street.count    // Int? — nil if anything in the chain is nil
user?.sendWelcomeEmail()                     // only runs if user isn't nil
```

### Force unwrap ! (avoid)

```swift
let url = URL(string: "https://apple.com")!   // OK only when it truly can't fail
let crash = nickname!                         // 💥 crashes if nil
```

> **Warning:** Every `!` is a potential crash. Use it only when `nil` would mean a programmer bug — and consider `guard let ... else { fatalError("explain why") }` to document it.

## Optionals and collections

```swift
let numbers = ["1", "two", "3"].compactMap { Int($0) }   // [1, 3] — drops nils
let ages = people.map(\.age)                              // key path shorthand
```

## Optional map

```swift
let upper = nickname.map { $0.uppercased() }   // String? — transforms only if non-nil
```

## Implicitly unwrapped optionals

```swift
@IBOutlet weak var label: UILabel!    // String! — used where a value is set after init (Interface Builder)
```

They're unwrapped automatically on use and crash if nil — avoid them in new code.

## Under the hood

An optional is just an enum:

```swift
enum Optional<Wrapped> {
    case none          // nil
    case some(Wrapped)
}

switch nickname {
case .some(let value): print(value)
case .none: print("nil")
}
```

## Quick recap

- `Type?` may be nil; plain types can't.
- `if let` / `guard let` to unwrap; `??` for defaults; `?.` to chain.
- `!` crashes on nil — avoid it.
- `compactMap` drops nils; optionals are enums (`.some` / `.none`).
