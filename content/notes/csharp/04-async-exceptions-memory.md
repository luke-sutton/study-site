# Async/Await, Exceptions & Memory

> **Remember:** `async`/`await` frees up threads while waiting on I/O. It's about **scalability**, not making a single operation faster.

## async / await

```csharp
public async Task<string> GetPageAsync(string url)
{
    using var client = new HttpClient();
    string html = await client.GetStringAsync(url);  // thread is freed while waiting
    return html;
}
```

| Return type | Use when |
|---|---|
| `Task` | Async method that returns nothing |
| `Task<T>` | Async method that returns `T` |
| `ValueTask<T>` | Hot paths that often complete synchronously |
| `void` | **Only** for event handlers — exceptions can't be caught by callers |
| `IAsyncEnumerable<T>` | Stream results with `await foreach` |

### Rules of thumb

- **Async all the way** — don't block on async code with `.Result` or `.Wait()`; it can deadlock and wastes threads.
- Name async methods with an `Async` suffix.
- Pass a `CancellationToken` through so work can be cancelled.
- Run independent tasks in parallel with `Task.WhenAll`.

```csharp
var userTask = GetUserAsync(id, ct);
var ordersTask = GetOrdersAsync(id, ct);
await Task.WhenAll(userTask, ordersTask);   // both run at once
var user = userTask.Result;                 // safe: already completed
```

- `Task.Run(...)` pushes **CPU-bound** work onto a thread-pool thread. Don't wrap I/O in `Task.Run`.
- `ConfigureAwait(false)` avoids capturing the synchronisation context — useful in libraries; not needed in ASP.NET Core apps (which have no sync context).

## Exceptions

```csharp
try
{
    var data = await File.ReadAllTextAsync(path);
}
catch (FileNotFoundException ex)              // most specific first
{
    logger.LogWarning(ex, "Missing {Path}", path);
}
catch (Exception ex) when (ex is IOException) // exception filter
{
    throw;                                    // rethrow, keeps the stack trace
}
finally
{
    // always runs
}
```

> **Gotcha:** `throw ex;` resets the stack trace. Use `throw;` to rethrow.

Custom exceptions:

```csharp
public class OrderNotFoundException(int id)
    : Exception($"Order {id} was not found") { }
```

Don't use exceptions for normal control flow — prefer `TryParse`-style patterns or result objects for expected failures.

## `IDisposable` and `using`

Classes holding **unmanaged resources** (files, sockets, DB connections) implement `IDisposable`.

```csharp
using (var conn = new SqlConnection(cs)) { ... }   // Dispose called at end of block
using var file = File.OpenRead(path);             // using declaration — disposed at end of scope
await using var stream = ...;                     // IAsyncDisposable
```

## Memory & garbage collection

- **Stack:** method call frames, local value types. Freed automatically when a method returns.
- **Heap:** objects (reference types). Freed by the **Garbage Collector (GC)**.
- The GC is **generational**: Gen 0 (new, collected often) → Gen 1 → Gen 2 (long-lived). Most objects die young, so this is efficient.
- Large objects (≥85 KB) go on the **Large Object Heap**.

**Boxing** wraps a value type in an object on the heap (e.g. storing an `int` as `object`). It costs allocations — generics avoid it.

## Delegates & events

```csharp
public class Button
{
    public event EventHandler? Clicked;
    public void Click() => Clicked?.Invoke(this, EventArgs.Empty);
}

button.Clicked += (sender, e) => Console.WriteLine("clicked");
```

> **Warning:** Unsubscribe (`-=`) from events on long-lived publishers, or subscribers can't be garbage collected (memory leak).

## Quick recap

- `async Task`/`Task<T>`; never `async void` except event handlers.
- Don't block with `.Result`/`.Wait()`; use `await` and `Task.WhenAll`.
- Catch specific exceptions; `throw;` to rethrow.
- `using` disposes resources; GC handles memory.
