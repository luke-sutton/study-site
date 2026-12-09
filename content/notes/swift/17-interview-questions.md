# Interview Questions

> **Remember:** Swift interviews centre on **optionals**, **value vs reference types**, **ARC and retain cycles**, **protocols** and **concurrency**. Expect "struct or class?" and "how do you avoid a retain cycle?".

## Language fundamentals

### `let` vs `var`?
`let` declares a constant (can't be reassigned); `var` a variable. Prefer `let`. For a `let` struct, its properties can't change either; for a `let` class reference, the object's `var` properties still can. → [Variables & Data Types](/notes/swift/variables-and-data-types)

### What is an optional?
A type that holds a value **or `nil`** (`String?`). Swift forces you to unwrap it before use, preventing null-pointer crashes. → [Optionals](/notes/swift/optionals)

### How do you unwrap optionals?
`if let` / `guard let` (safe), `??` (default value), `?.` (optional chaining), or `!` (force unwrap — crashes if nil, avoid).

### `if let` vs `guard let`?
`if let` unwraps inside its block. `guard let` exits early if nil and keeps the unwrapped value available for the **rest of the scope** — good for preconditions.

### Struct vs class?
Structs are **value types** (copied, no inheritance, need `mutating` to change themselves). Classes are **reference types** (shared, inheritance, identity, `deinit`). Apple recommends starting with structs. → [Classes & Objects](/notes/swift/classes-and-objects)

### What is copy-on-write?
Value types like `Array` and `String` share their storage between copies until one is modified, making copies cheap.

### What does `mutating` mean?
It marks a struct/enum method that changes the instance's properties.

## Memory

### What is ARC?
**Automatic Reference Counting**: each class instance tracks strong references and is freed immediately when the count reaches zero. → [Memory & ARC](/notes/swift/memory-and-arc)

### What is a retain cycle and how do you fix it?
Two objects (or an object and a closure) holding **strong** references to each other so neither is freed. Break it with `weak` or `unowned` — e.g. `weak var delegate`, or `[weak self]` in stored closures.

### `weak` vs `unowned`?
`weak` is optional and becomes `nil` when the object is freed. `unowned` is non-optional and crashes if used after the object is freed — use it only when the other object always outlives this one.

## Protocols & functions

### What is protocol-oriented programming?
Designing with **protocols plus extensions** (default implementations) and value types, rather than class hierarchies. → [Protocols & Extensions](/notes/swift/protocols-and-extensions)

### `some` vs `any`?
`some Protocol` is one specific hidden type (fast, used by `some View`); `any Protocol` is a box that can hold any conforming type (for mixed collections).

### What is an escaping closure?
A closure stored or called after the function returns (completion handlers). Mark it `@escaping` and watch for capturing `self` strongly. → [Functions](/notes/swift/functions)

### How does error handling work?
Functions marked `throws` are called with `try` inside `do/catch`. `try?` turns errors into `nil`; `try!` crashes on error. → [Error Handling](/notes/swift/error-handling)

## Concurrency & UI

### Explain `async/await` and actors.
`async` functions can suspend at `await`. `async let` and task groups run work in parallel. **Actors** protect shared mutable state by allowing one task at a time; `@MainActor` keeps UI work on the main thread. → [Asynchronous Programming](/notes/swift/asynchronous-programming)

### `@State` vs `@Binding` vs `@Observable`?
`@State`: local state owned by a view. `@Binding`: a two-way reference to a parent's state (`$value`). `@Observable`: a model class whose changes update any views that read it. → [SwiftUI Basics](/notes/swift/swiftui-basics)

### SwiftUI vs UIKit?
SwiftUI is **declarative** (views are structs describing UI from state); UIKit is **imperative** (create and mutate `UIView` objects). They interoperate via `UIViewRepresentable` and `UIHostingController`.

## Quick recap

- Optionals and safe unwrapping; `guard let` for early exits.
- Structs (value) vs classes (reference); copy-on-write.
- ARC, retain cycles, `weak` vs `unowned`, `[weak self]`.
- Protocols + extensions; `some` vs `any`; actors and `@MainActor`.
