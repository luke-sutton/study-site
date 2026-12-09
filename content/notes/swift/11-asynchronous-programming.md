# Asynchronous Programming

> **Remember:** Swift's **structured concurrency** uses `async` / `await`. Run work in parallel with **`async let`** or **task groups**, start async work from sync code with **`Task { }`**, and protect shared mutable state with **actors**. UI updates belong on the **`@MainActor`**.

## async / await

```swift
func fetchUser(id: Int) async throws -> User {
    let url = URL(string: "https://api.example.com/users/\(id)")!
    let (data, response) = try await URLSession.shared.data(from: url)
    guard (response as? HTTPURLResponse)?.statusCode == 200 else {
        throw URLError(.badServerResponse)
    }
    return try JSONDecoder().decode(User.self, from: data)
}

let user = try await fetchUser(id: 1)
```

- `async` marks a function that can **suspend**.
- `await` marks each point where it might suspend — other work can run meanwhile.
- `async throws` → call with `try await`.

## Calling async code from sync code

```swift
Button("Load") {
    Task {                                  // starts a new asynchronous task
        do {
            user = try await fetchUser(id: 1)
        } catch {
            print(error)
        }
    }
}
```

In SwiftUI, the `.task { }` modifier starts work when a view appears and cancels it when it disappears.

## Running work in parallel

```swift
// async let — a fixed number of concurrent calls
async let user = fetchUser(id: 1)
async let orders = fetchOrders(userId: 1)
let (u, o) = try await (user, orders)      // both ran at the same time

// Task group — a dynamic number of calls
let users = try await withThrowingTaskGroup(of: User.self) { group in
    for id in ids {
        group.addTask { try await fetchUser(id: id) }
    }
    var results: [User] = []
    for try await user in group { results.append(user) }
    return results
}
```

## Actors

An **actor** is like a class that only lets **one task at a time** touch its state — preventing data races:

```swift
actor Counter {
    private var value = 0
    func increment() -> Int {
        value += 1
        return value
    }
}

let counter = Counter()
let n = await counter.increment()          // calls from outside need await
```

## MainActor

UI must be updated on the main thread. Mark UI code with `@MainActor`:

```swift
@MainActor
final class ProfileViewModel: ObservableObject {
    @Published var name = ""
    func load() async {
        name = (try? await fetchUser(id: 1).name) ?? "Unknown"   // safe: runs on the main actor
    }
}
```

## Cancellation

Tasks are cancelled cooperatively — check for it in long work:

```swift
let task = Task { try await longRunningWork() }
task.cancel()

func longRunningWork() async throws {
    for item in items {
        try Task.checkCancellation()     // throws CancellationError if cancelled
        await process(item)
    }
}
```

## Async sequences

```swift
for try await line in url.lines {          // read a file/URL line by line
    print(line)
}
```

## Before async/await

Older code uses **completion handlers** (closures called later) and **Grand Central Dispatch**:

```swift
DispatchQueue.global().async {
    let result = heavyWork()
    DispatchQueue.main.async { label.text = result }   // back to the main thread for UI
}
```

## Sendable and Swift 6

Swift 6's strict concurrency checking uses the **`Sendable`** protocol to prove values are safe to pass between tasks. Value types made of Sendable parts are Sendable automatically; classes usually aren't.

## Quick recap

- `async` / `await`; `try await` for async throwing functions.
- `Task { }` from sync code; `.task { }` in SwiftUI.
- `async let` and task groups for parallel work.
- Actors protect shared state; `@MainActor` for UI.
- Cancellation is cooperative — `Task.checkCancellation()`.
