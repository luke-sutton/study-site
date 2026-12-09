# Memory & ARC

> **Remember:** Swift manages class memory with **ARC** (Automatic Reference Counting): an object is freed when nothing holds a **strong** reference to it. Two objects that strongly reference each other form a **retain cycle** and leak — break it with **`weak`** or **`unowned`**.

## How ARC works

- Every class instance has a **reference count**.
- Each **strong** reference (the default) adds one; when a reference goes away, it subtracts one.
- At zero, the object is deallocated and its `deinit` runs.
- Structs and enums are value types — ARC mostly doesn't apply to them.

```swift
class Person {
    let name: String
    init(name: String) { self.name = name }
    deinit { print("\(name) is being freed") }
}

var ann: Person? = Person(name: "Ann")   // count = 1
var alias = ann                          // count = 2
ann = nil                                // count = 1
alias = nil                              // count = 0 → "Ann is being freed"
```

ARC is **not** garbage collection: freeing happens immediately and deterministically, with no background collector.

## Retain cycles

```swift
class Owner {
    var pet: Pet?
}
class Pet {
    var owner: Owner?          // strong — creates a cycle!
}

var o: Owner? = Owner()
var p: Pet? = Pet()
o?.pet = p
p?.owner = o
o = nil
p = nil                         // neither is freed — they keep each other alive (a leak)
```

### Fix with weak

```swift
class Pet {
    weak var owner: Owner?      // doesn't increase the count; becomes nil when Owner is freed
}
```

| Reference | Increases count? | Can be nil? | Use when |
|---|---|---|---|
| `strong` (default) | Yes | If optional | Ownership |
| `weak` | No | **Always optional**; set to nil automatically | The other object may be freed first (delegates, parent links) |
| `unowned` | No | No — crashes if accessed after free | The other object always outlives this one |

> **Tip:** **Delegates** are almost always `weak var delegate: SomeDelegate?`.

## Closures and capture lists

Closures **strongly capture** what they use — including `self`. A class that stores a closure which uses `self` creates a cycle:

```swift
class ViewModel {
    var onUpdate: (() -> Void)?
    var count = 0

    func setUp() {
        onUpdate = { [weak self] in          // capture self weakly
            guard let self else { return }
            self.count += 1
        }
    }
}
```

`[weak self]` is the standard pattern in escaping closures stored by classes (timers, network callbacks, notification observers). Non-escaping closures like `map { }` don't need it.

## Finding leaks

- Add `deinit { print("freed") }` and check it's called.
- Xcode's **Memory Graph Debugger** shows objects and the references keeping them alive.
- **Instruments → Leaks / Allocations**.

## Value types and copy-on-write

Arrays, strings and dictionaries are structs that share their storage until one copy changes — **copy-on-write** — so passing them around is cheap and safe.

## Quick recap

- ARC frees a class instance when its strong reference count reaches zero.
- Retain cycles leak; break them with `weak` (optional, auto-nil) or `unowned`.
- Delegates are `weak`; use `[weak self]` in stored escaping closures.
- Check `deinit` and the Memory Graph Debugger to find leaks.
