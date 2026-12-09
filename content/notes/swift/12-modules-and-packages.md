# Modules & Packages

> **Remember:** In Swift, a **module** is a unit of code you `import` (an app target, a framework, a package). Inside a module **every file can see every other file** — there are no per-file imports. Third-party code comes from the **Swift Package Manager (SPM)**.

## Importing modules

```swift
import Foundation        // dates, URLs, JSON, networking, formatting
import SwiftUI           // UI framework
import UIKit             // older iOS UI framework
import XCTest            // testing
```

You only import **other** modules. Types in your own module are visible everywhere in it without imports.

## Access control across modules

| Level | Visible to |
|---|---|
| `private` | The enclosing declaration |
| `fileprivate` | The same file |
| `internal` (default) | Anywhere in the **same module** |
| `public` | Other modules can use it |
| `open` | Other modules can use **and subclass/override** it |

When you write a library, mark the API `public`; everything else stays `internal`.

## Swift Package Manager

A package is described by `Package.swift`:

```swift
// swift-tools-version: 5.10
import PackageDescription

let package = Package(
    name: "MyTool",
    platforms: [.macOS(.v14)],
    dependencies: [
        .package(url: "https://github.com/apple/swift-argument-parser", from: "1.3.0"),
    ],
    targets: [
        .executableTarget(
            name: "MyTool",
            dependencies: [.product(name: "ArgumentParser", package: "swift-argument-parser")]
        ),
        .testTarget(name: "MyToolTests", dependencies: ["MyTool"]),
    ]
)
```

```bash
swift package init --type executable   # or --type library
swift build
swift run
swift test
swift package update                   # update dependencies within the allowed versions
```

`from: "1.3.0"` means "1.3.0 up to, but not including, 2.0.0" — semantic versioning.

In **Xcode**: *File → Add Package Dependencies…* and paste the repository URL. Versions are pinned in `Package.resolved` (commit it for apps).

## Project structure

```text
MyTool/
  Package.swift
  Sources/
    MyTool/
      main.swift
      Models.swift
  Tests/
    MyToolTests/
      MyToolTests.swift
```

## Other dependency managers

**CocoaPods** and **Carthage** were common before SPM; you'll still see them in older iOS projects (`Podfile`).

## Common Apple frameworks

| Framework | For |
|---|---|
| Foundation | Strings, dates, URLs, JSON (`Codable`), networking |
| SwiftUI | Declarative UI |
| UIKit / AppKit | Imperative UI (iOS / macOS) |
| Combine | Reactive streams (older; often replaced by async/await) |
| SwiftData / Core Data | Persistence |
| XCTest / Swift Testing | Tests |

## Quick recap

- `import` other modules only; files in the same module see each other.
- `internal` is the default; `public` / `open` expose API to other modules.
- SPM: `Package.swift`, `swift build` / `run` / `test`; Xcode adds packages by URL.
