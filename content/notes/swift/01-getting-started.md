# Getting Started

> **Remember:** Swift is Apple's modern, **statically typed**, **compiled** language for iOS, macOS, watchOS and server apps. It's designed to be **safe** (no unexpected nulls, no unchecked overflows) and readable — no semicolons needed.

## Where Swift runs

| Environment | How to run code |
|---|---|
| **Xcode** (macOS) | Create an App or Command Line Tool project; ⌘R to run |
| **Xcode Playgrounds** / Swift Playgrounds | Try code and see results instantly |
| Terminal | `swift run` in a Swift package, or `swift file.swift` to run a script |
| Linux / Windows | Install the toolchain from swift.org |

## Your first program

```swift
// main.swift
let name = "World"
print("Hello, \(name)!")
```

```bash
swift main.swift          # Hello, World!
swift package init --type executable   # create a package
swift run                 # build and run it
```

## Syntax basics

```swift
// Single-line comment
/* Multi-line comment */
/// Documentation comment — shows in Xcode's Quick Help

var count = 0             // no semicolons needed
if count == 0 {           // no brackets around the condition, braces required
    print("zero")
}
```

| Rule | Detail |
|---|---|
| Statements | No semicolons (allowed but unneeded) |
| Blocks | `{ }` are **always** required, even for one line |
| Conditions | No brackets: `if x > 0 { }` |
| Naming | `camelCase` for variables/functions, `UpperCamelCase` for types and protocols |
| Strings | `"double quotes"` only; `"""` for multi-line |
| Case-sensitive | `name` ≠ `Name` |

## Printing output

```swift
print("Hello")
print("a", "b", 3)                   // a b 3
print("a", "b", separator: "-")      // a-b
print("No newline", terminator: "")
print("Total: \(total)")             // string interpolation
debugPrint(someValue)                // more detail for debugging
dump(someObject)                     // prints nested structure
```

## Reading input (command-line tools)

```swift
if let line = readLine() {           // returns String? — nil at end of input
    print("You typed \(line)")
}
CommandLine.arguments                // command-line arguments
```

## Swift's design goals

- **Safety:** variables must be initialised, arrays are bounds-checked, integer overflow traps, `nil` is only allowed in **optionals**.
- **Value types first:** structs and enums are used far more than classes.
- **Expressive:** type inference, closures, protocols with extensions, powerful enums.

## Tooling

| Tool | Purpose |
|---|---|
| **Xcode** | IDE, simulator, debugger, Interface Builder |
| **Swift Package Manager (SPM)** | Dependencies and builds (`Package.swift`) |
| **SwiftUI** / **UIKit** | UI frameworks for Apple platforms |
| **XCTest** / **Swift Testing** | Testing |
| **SwiftLint** / **swift-format** | Linting and formatting |

## Quick recap

- Run in Xcode, a Playground, or `swift file.swift`.
- No semicolons; braces always; no brackets round conditions.
- `print("\(value)")` for output; `readLine()` for input.
- Safety by default: initialised variables, bounds checks, optionals for nil.
