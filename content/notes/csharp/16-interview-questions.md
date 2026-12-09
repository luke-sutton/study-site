# Interview Questions

> **Remember:** C# interviews often ask "**X vs Y**" questions. Give the difference in one sentence, then when you'd use each.

## Language fundamentals

### Value types vs reference types?
Value types (`int`, `struct`, `enum`) hold their data and are **copied** on assignment. Reference types (`class`, `string`, arrays) hold a **reference** to an object on the heap, so copies share the same object. → [Variables & Data Types](/notes/csharp/variables-and-data-types)

### `class` vs `struct` vs `record`?
`class`: reference type with identity and inheritance. `struct`: small value type, copied. `record`: concise type with **value-based equality** and `with` copies — ideal for DTOs. → [Classes & Objects](/notes/csharp/classes-and-objects)

### `const` vs `readonly`?
`const` is a compile-time constant (implicitly static); `readonly` is set once at runtime, usually in the constructor.

### What are the four pillars of OOP?
**Encapsulation** (hide state), **Abstraction** (expose what, not how), **Inheritance** (reuse a base class), **Polymorphism** (one interface, many implementations via `virtual`/`override`).

### Interface vs abstract class?
A class can implement **many interfaces** (contracts, no state) but inherit **one** abstract class (shared code and state).

### `override` vs `new`?
`override` replaces a `virtual` member polymorphically; `new` **hides** it, so calls through a base reference still use the base version.

### `ref` vs `out` vs `in`?
All pass by reference. `ref` must be initialised first; `out` must be assigned by the method (e.g. `TryParse`); `in` is read-only. → [Functions](/notes/csharp/functions)

### What is boxing?
Wrapping a value type in an `object` on the heap. It costs an allocation; generics avoid it. → [Memory & Modern C#](/notes/csharp/memory-and-modern-csharp)

## Collections & LINQ

### `IEnumerable` vs `IQueryable`?
`IEnumerable` runs LINQ **in memory**; `IQueryable` builds an expression tree that a provider like EF Core **translates to SQL**. → [LINQ](/notes/csharp/linq)

### What is deferred execution?
Most LINQ queries don't run until you enumerate them (`foreach`, `ToList`, `Count`). Enumerating twice runs the query twice.

### `First` vs `Single` vs `FirstOrDefault`?
`First` takes the first match and throws if none; `Single` throws if there isn't **exactly one**; the `OrDefault` versions return `default` (null) instead of throwing when there are none.

### `List` vs `Dictionary` vs `HashSet`?
List: ordered, index access. Dictionary: O(1) lookup by key. HashSet: unique items, O(1) `Contains`. → [Collections](/notes/csharp/collections)

## Async & memory

### How does `async/await` work?
`await` frees the thread while waiting for I/O; the method resumes when the task completes. It improves **scalability**, not raw speed. → [Asynchronous Programming](/notes/csharp/asynchronous-programming)

### Why avoid `.Result` and `async void`?
`.Result`/`.Wait()` block threads and can deadlock. `async void` can't be awaited and its exceptions can't be caught — use it only for event handlers.

### `Task.Run` vs `await`ing I/O?
`Task.Run` moves **CPU-bound** work to a thread-pool thread. I/O should use real async APIs — wrapping I/O in `Task.Run` wastes a thread.

### How does garbage collection work?
The generational GC (Gen 0/1/2) frees unreachable heap objects; most objects die young, so Gen 0 collections are cheap. Unmanaged resources need `IDisposable` and `using`.

### `throw` vs `throw ex`?
`throw;` rethrows and keeps the original stack trace; `throw ex;` resets it. → [Error Handling](/notes/csharp/error-handling)

### What are delegates and events?
A delegate is a type-safe reference to a method (`Func`, `Action`). An event is a delegate others can subscribe to — remember to unsubscribe to avoid memory leaks. → [Generics & Delegates](/notes/csharp/generics-and-delegates)

## Quick recap

- Value vs reference; class vs struct vs record; interface vs abstract.
- `IEnumerable` vs `IQueryable`; deferred execution; `First` vs `Single`.
- async all the way; `throw;` not `throw ex;`; `using` for disposables.
