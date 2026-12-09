# Asynchronous Programming

> **Remember:** `async` / `await` frees threads while waiting on I/O (network, disk, database). Return `Task` or `Task<T>`, go **async all the way**, and never block with `.Result` or `.Wait()`.

## async / await

```csharp
public async Task<string> GetPageAsync(string url)
{
    using var client = new HttpClient();
    string html = await client.GetStringAsync(url);   // thread is freed while waiting
    return html;
}

string page = await GetPageAsync("https://example.com");
```

| Return type | Use |
|---|---|
| `Task` | Async method that returns nothing |
| `Task<T>` | Async method that returns a `T` |
| `ValueTask<T>` | Hot paths that often complete synchronously |
| `IAsyncEnumerable<T>` | Stream results with `await foreach` |
| `void` | **Only** for event handlers |

## Rules of thumb

- **Async all the way** — if you call an async method, make the caller async too.
- **Don't block** on async code with `.Result` / `.Wait()` — it wastes threads and can deadlock.
- **Suffix** async methods with `Async`.
- Pass a **`CancellationToken`** so work can be cancelled.
- `async` doesn't make CPU work faster — it's about not blocking while **waiting**.

## Sequential vs parallel

```csharp
// Sequential — the second call waits for the first
var user = await GetUserAsync(id);
var orders = await GetOrdersAsync(id);

// Parallel — both start immediately
var userTask = GetUserAsync(id);
var ordersTask = GetOrdersAsync(id);
await Task.WhenAll(userTask, ordersTask);
var (u, o) = (userTask.Result, ordersTask.Result);   // safe: already completed

var first = await Task.WhenAny(taskA, taskB);         // whichever finishes first
```

## Cancellation

```csharp
public async Task ProcessAsync(CancellationToken ct)
{
    foreach (var item in items)
    {
        ct.ThrowIfCancellationRequested();
        await SaveAsync(item, ct);
    }
}

using var cts = new CancellationTokenSource(TimeSpan.FromSeconds(10));   // timeout
await ProcessAsync(cts.Token);
```

## CPU-bound work

```csharp
var result = await Task.Run(() => CalculatePrimes(1_000_000));   // run on the thread pool
Parallel.ForEach(images, img => Resize(img));                   // many items across cores
```

Don't wrap I/O in `Task.Run` — use the real async API.

## Async streams

```csharp
async IAsyncEnumerable<int> CountAsync()
{
    for (int i = 0; i < 3; i++)
    {
        await Task.Delay(100);
        yield return i;
    }
}

await foreach (var n in CountAsync()) Console.WriteLine(n);
```

## Delays and timers

```csharp
await Task.Delay(1000);                 // non-blocking wait
Thread.Sleep(1000);                     // blocks the thread — avoid in async code
using var timer = new PeriodicTimer(TimeSpan.FromSeconds(5));
while (await timer.WaitForNextTickAsync()) { }
```

## ConfigureAwait

`ConfigureAwait(false)` avoids resuming on the captured synchronisation context — useful in **libraries**. ASP.NET Core has no sync context, so app code there doesn't need it.

## Thread safety basics

```csharp
private readonly Lock _lock = new();     // C# 13; older code uses `object`
lock (_lock) { _count++; }
Interlocked.Increment(ref _count);       // atomic increment
```

Use `ConcurrentDictionary`, `Channel<T>` and other concurrent collections for shared data.

## Quick recap

- `async Task` / `Task<T>`; never `async void` except event handlers.
- Don't block with `.Result` / `.Wait()`.
- `Task.WhenAll` for parallel I/O; `Task.Run` / `Parallel.ForEach` for CPU work.
- Pass `CancellationToken`s through.
- `IAsyncEnumerable<T>` + `await foreach` for streams.
