# Error Handling

> **Remember:** Functions that can fail are marked **`throws`**. Call them with **`try`** inside **`do / catch`**. Use `try?` to turn an error into `nil`, and avoid `try!` unless failure is truly impossible.

## Defining errors

Any type conforming to `Error` can be thrown — usually an **enum**:

```swift
enum BankError: Error {
    case insufficientFunds(needed: Double)
    case accountLocked
}
```

## Throwing

```swift
func withdraw(_ amount: Double, from balance: Double) throws -> Double {
    guard amount <= balance else {
        throw BankError.insufficientFunds(needed: amount - balance)
    }
    return balance - amount
}
```

## do / try / catch

```swift
do {
    let newBalance = try withdraw(100, from: 50)
    print(newBalance)
} catch BankError.insufficientFunds(let needed) {
    print("You need \(needed) more")
} catch BankError.accountLocked {
    print("Account locked")
} catch {
    print("Something else went wrong: \(error)")   // `error` is available automatically
}
```

## try? and try!

```swift
let maybeData = try? loadFile("a.txt")     // Data? — nil if it threw
let data = try! loadFile("bundled.json")    // crashes if it throws ⚠️
```

| Form | On error |
|---|---|
| `try` | Propagates — must be inside `do/catch` or a `throws` function |
| `try?` | Returns `nil` |
| `try!` | Crashes the app |

## Propagating errors

```swift
func loadSettings() throws -> Settings {
    let data = try loadFile("settings.json")     // any error passes up to the caller
    return try JSONDecoder().decode(Settings.self, from: data)
}
```

### Typed throws (Swift 6)

```swift
func withdraw(_ amount: Double) throws(BankError) -> Double { ... }
```

## defer — clean-up

`defer` runs when the current scope exits, whether normally or by throwing:

```swift
func process(file: FileHandle) throws {
    defer { file.closeFile() }       // always runs
    try doWork(file)
}
```

## Result type

Useful when storing or passing around an outcome (e.g. in completion handlers):

```swift
func fetchUser(completion: (Result<User, NetworkError>) -> Void) { ... }

fetchUser { result in
    switch result {
    case .success(let user): print(user.name)
    case .failure(let error): print(error)
    }
}
```

## Errors vs optionals vs crashes

| Situation | Use |
|---|---|
| "Not found" / no value is a normal outcome | Return an **optional** |
| The caller needs to know *why* it failed | **throw** an error |
| A programmer mistake that should never happen | `precondition` / `fatalError` (crash) |

## Quick recap

- `throws` functions, `throw` an `Error` (usually an enum).
- `do { try ... } catch Pattern { }`; bare `catch` gets `error`.
- `try?` → nil, `try!` → crash.
- `defer` for clean-up; `Result` for stored outcomes.
