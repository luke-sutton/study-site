# SwiftUI Basics

> **Remember:** SwiftUI is **declarative**: a view is a **struct** whose `body` describes the UI for the current **state**. When state changes, SwiftUI re-renders the body. Store local state in `@State`, pass bindings with `@Binding`, and share models with `@Observable`.

## A simple view

```swift
import SwiftUI

struct CounterView: View {
    @State private var count = 0              // state owned by this view

    var body: some View {
        VStack(spacing: 16) {
            Text("Count: \(count)")
                .font(.largeTitle)
            Button("Increment") {
                count += 1                    // changing state re-renders the view
            }
            .buttonStyle(.borderedProminent)
        }
        .padding()
    }
}
```

## Layout

| View | Arranges children |
|---|---|
| `VStack` | Vertically |
| `HStack` | Horizontally |
| `ZStack` | On top of each other |
| `List` | Scrollable rows |
| `ScrollView` | Scrollable content |
| `LazyVGrid` / `LazyHGrid` | Grids |
| `Spacer()` | Flexible empty space |

**Modifiers** (`.padding()`, `.font()`, `.foregroundStyle()`) return a new modified view — order matters: `.padding().background(.blue)` differs from `.background(.blue).padding()`.

## State and data flow

| Property wrapper | Use |
|---|---|
| `@State` | Simple local state owned by a view |
| `@Binding` | A two-way reference to state owned by a parent |
| `@Observable` class (iOS 17+) | A shared model; views update when properties they read change |
| `@Environment` | Read values from the environment (colour scheme, dismiss, shared models) |
| `@StateObject` / `@ObservedObject` / `@Published` | The older `ObservableObject` approach |

```swift
struct ToggleRow: View {
    @Binding var isOn: Bool                    // doesn't own the value
    var body: some View { Toggle("Notifications", isOn: $isOn) }
}

struct SettingsView: View {
    @State private var notifications = true
    var body: some View {
        ToggleRow(isOn: $notifications)        // $ passes a binding
    }
}
```

```swift
@Observable
final class CartModel {
    var items: [String] = []
}

struct CartView: View {
    @State private var cart = CartModel()
    var body: some View {
        List(cart.items, id: \.self) { Text($0) }
    }
}
```

## Lists and navigation

```swift
struct Product: Identifiable { let id = UUID(); let name: String }

struct ProductList: View {
    let products: [Product]
    var body: some View {
        NavigationStack {
            List(products) { product in
                NavigationLink(product.name) {
                    Text("Details for \(product.name)")
                }
            }
            .navigationTitle("Products")
        }
    }
}
```

## Loading data

```swift
struct UserView: View {
    @State private var user: User?
    var body: some View {
        Group {
            if let user { Text(user.name) } else { ProgressView() }
        }
        .task {                                  // runs when the view appears; cancelled when it disappears
            user = try? await fetchUser(id: 1)
        }
    }
}
```

## Previews

```swift
#Preview {
    CounterView()
}
```

Xcode renders previews live as you type.

## SwiftUI vs UIKit

| | SwiftUI | UIKit |
|---|---|---|
| Style | Declarative (describe the UI) | Imperative (create and mutate views) |
| Views | Value-type structs | `UIView` / `UIViewController` classes |
| Layout | Stacks, modifiers | Auto Layout constraints |
| Interop | `UIViewRepresentable` wraps UIKit views | `UIHostingController` hosts SwiftUI |

## Quick recap

- Views are structs with a `body`; modifiers build up appearance (order matters).
- `@State` for local state, `@Binding` (`$value`) to share it with children, `@Observable` for models.
- `List`, `NavigationStack`, `NavigationLink`; `.task { }` for async loading.
- `#Preview` for live previews.
