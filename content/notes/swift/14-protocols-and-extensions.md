# Protocols & Extensions

> **Remember:** A **protocol** defines what a type can do (like an interface). **Extensions** add functionality to existing types — even ones you don't own. Combined, they give Swift's **protocol-oriented programming**: share behaviour through protocols with default implementations rather than class inheritance.

## Protocols

```swift
protocol Shape {
    var name: String { get }          // property requirement (read-only here)
    func area() -> Double             // method requirement
}

struct Circle: Shape {
    let radius: Double
    var name: String { "Circle" }
    func area() -> Double { .pi * radius * radius }
}

struct Square: Shape {
    let side: Double
    let name = "Square"
    func area() -> Double { side * side }
}

let shapes: [any Shape] = [Circle(radius: 1), Square(side: 2)]
for shape in shapes {
    print(shape.name, shape.area())
}
```

Structs, classes **and** enums can all conform to protocols, and a type can conform to many.

## Extensions

```swift
extension Int {
    var isEven: Bool { self % 2 == 0 }
    func times(_ action: () -> Void) {
        for _ in 0..<self { action() }
    }
}

4.isEven                   // true
3.times { print("Hi") }

extension String {
    var isBlank: Bool { trimmingCharacters(in: .whitespaces).isEmpty }
}
```

Extensions can add methods, computed properties, initialisers, nested types and **protocol conformances** — but not stored properties.

Organising conformances in extensions is common style:

```swift
struct User { let id: Int; let name: String }

extension User: CustomStringConvertible {
    var description: String { "User(\(name))" }
}
```

## Protocol extensions — default implementations

```swift
protocol Greeter {
    var name: String { get }
}

extension Greeter {
    func greet() -> String { "Hello, \(name)!" }    // every conforming type gets this
}

struct Person: Greeter { let name: String }
Person(name: "Ann").greet()
```

## Key standard protocols

| Protocol | Gives you |
|---|---|
| `Equatable` | `==` (synthesised automatically for simple structs/enums) |
| `Hashable` | Use in `Set` and as `Dictionary` keys |
| `Comparable` | `<`, `sorted()`, `min()`, `max()` |
| `Codable` (`Encodable` + `Decodable`) | JSON encoding/decoding |
| `Identifiable` | An `id` — required by SwiftUI lists |
| `CustomStringConvertible` | Custom `description` for printing |
| `CaseIterable` | `allCases` for enums |
| `Sendable` | Safe to pass between concurrent tasks |

```swift
struct Product: Codable, Hashable, Identifiable {
    let id: Int
    let name: String
    let price: Double
}

let products = try JSONDecoder().decode([Product].self, from: data)
```

## Generics with protocols

```swift
func largest<T: Comparable>(_ items: [T]) -> T? {
    items.max()
}

func describe(_ shape: some Shape) -> String {    // opaque type: one concrete Shape
    "\(shape.name): \(shape.area())"
}
```

| Syntax | Means |
|---|---|
| `some Shape` | One specific (hidden) type that conforms — fast, used by SwiftUI's `some View` |
| `any Shape` | A box that can hold **any** conforming type — e.g. mixed arrays |

## Quick recap

- Protocols define requirements; structs, classes and enums conform.
- Extensions add methods, computed properties and conformances to any type.
- Protocol extensions provide default implementations.
- Know `Equatable`, `Hashable`, `Comparable`, `Codable`, `Identifiable`.
- `some Protocol` = one hidden concrete type; `any Protocol` = any conforming value.
