# Classes & Objects

> **Remember:** Swift has **structs** (value types, copied) and **classes** (reference types, shared). **Prefer structs** unless you need identity, inheritance or shared mutable state. Enums are powerful types too.

## Structs

```swift
struct Point {
    var x: Double
    var y: Double

    func distance(to other: Point) -> Double {
        ((x - other.x) * (x - other.x) + (y - other.y) * (y - other.y)).squareRoot()
    }

    mutating func moveBy(dx: Double, dy: Double) {   // methods that change a struct need `mutating`
        x += dx
        y += dy
    }
}

var p = Point(x: 0, y: 0)          // memberwise initialiser is generated for you
p.moveBy(dx: 3, dy: 4)
var q = p                           // a copy
q.x = 100                           // p.x is still 3
```

## Classes

```swift
class BankAccount {
    let owner: String
    private(set) var balance: Double = 0      // readable outside, settable only inside

    init(owner: String) {                     // classes need their own init
        self.owner = owner
    }

    func deposit(_ amount: Double) {
        guard amount > 0 else { return }
        balance += amount
    }
}

let account = BankAccount(owner: "Ann")
account.deposit(50)                 // ✅ allowed even though `account` is a let — the reference is constant
let other = account                 // same object
other.deposit(10)                   // account.balance is 60 too
```

## Struct vs class

| | `struct` | `class` |
|---|---|---|
| Type | Value — copied on assignment | Reference — shared |
| Inheritance | ❌ | ✅ |
| Memberwise init | Generated | Write your own |
| Mutating methods | Need `mutating` | No keyword needed |
| Identity (`===`) | ❌ | ✅ |
| Deinitialiser | ❌ | `deinit` |
| Memory | Usually stack/inline | Heap, reference counted (ARC) |

> **Tip:** Apple's guidance: start with a **struct**; use a class when you need inheritance, identity, or Objective-C interop.

## Inheritance

```swift
class Animal {
    let name: String
    init(name: String) { self.name = name }
    func speak() -> String { "..." }
}

class Dog: Animal {
    override func speak() -> String { "Woof" }
}

final class Puppy: Dog { }          // final: can't be subclassed
```

Call the parent with `super.speak()` / `super.init(name:)`.

## Properties

```swift
struct Rectangle {
    var width: Double
    var height: Double
    var area: Double { width * height }                // computed property

    var label = "" {
        didSet { print("Changed from \(oldValue) to \(label)") }   // property observer
    }

    lazy var expensive = loadData()                     // computed on first access (var only)
    static let unit = "cm"                              // type property
}
```

## Access control

| Level | Visible to |
|---|---|
| `open` | Anywhere; can be subclassed/overridden outside the module |
| `public` | Anywhere |
| `internal` (default) | The same module |
| `fileprivate` | The same file |
| `private` | The enclosing declaration (and its extensions in the same file) |

## Enums

```swift
enum Direction { case north, south, east, west }

enum Result {
    case success(data: String)             // associated values
    case failure(code: Int)
}

enum Planet: Int, CaseIterable {           // raw values
    case mercury = 1, venus, earth
}
Planet.earth.rawValue                      // 3
Planet.allCases.count                      // 3
```

Enums can have methods and computed properties too.

## Initialisers

```swift
struct Temperature {
    var celsius: Double
    init(fahrenheit: Double) { celsius = (fahrenheit - 32) * 5 / 9 }
    init?(text: String) {                  // failable initialiser → Temperature?
        guard let value = Double(text) else { return nil }
        celsius = value
    }
}
```

## Quick recap

- Structs are value types (prefer them); classes are reference types (inheritance, identity).
- `mutating` for struct methods that change properties.
- Computed properties, `didSet` observers, `lazy`, `static`.
- Access: `private`, `fileprivate`, `internal` (default), `public`, `open`.
- Enums with associated values and raw values.
