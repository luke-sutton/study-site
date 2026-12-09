# Error Handling

> **Remember:** Use exceptions for **unexpected** failures: `throw` them, catch **specific** types with `try / catch`, use `finally` (or `using`) for clean-up, and rethrow with `throw;` to keep the stack trace.

## try / catch / finally

```csharp
try
{
    var text = File.ReadAllText(path);
    var number = int.Parse(text);
}
catch (FileNotFoundException ex)              // most specific first
{
    Console.WriteLine($"Missing file: {ex.FileName}");
}
catch (FormatException)
{
    Console.WriteLine("File didn't contain a number");
}
catch (Exception ex) when (ex is IOException) // exception filter
{
    logger.LogError(ex, "IO problem");
    throw;                                    // rethrow — keeps the stack trace
}
finally
{
    Console.WriteLine("Always runs");
}
```

> **Gotcha:** `throw ex;` resets the stack trace. Use `throw;` to rethrow.

## Throwing exceptions

```csharp
public void Withdraw(decimal amount)
{
    ArgumentOutOfRangeException.ThrowIfNegativeOrZero(amount);   // built-in guard helpers
    if (amount > Balance)
        throw new InvalidOperationException("Insufficient funds");
    Balance -= amount;
}

ArgumentNullException.ThrowIfNull(customer);
```

## Common exception types

| Exception | When |
|---|---|
| `ArgumentException` / `ArgumentNullException` / `ArgumentOutOfRangeException` | Bad method arguments |
| `InvalidOperationException` | Object is in the wrong state for this call |
| `NullReferenceException` | Using a null reference (a bug — don't throw it yourself) |
| `KeyNotFoundException` | Missing dictionary key |
| `IndexOutOfRangeException` | Bad array index |
| `FormatException` | `int.Parse("abc")` |
| `NotImplementedException` | Placeholder for unfinished code |
| `IOException`, `FileNotFoundException` | File problems |
| `HttpRequestException` | HTTP failures |
| `OperationCanceledException` | A `CancellationToken` was cancelled |

## Custom exceptions

```csharp
public class OrderNotFoundException(int orderId)
    : Exception($"Order {orderId} was not found")
{
    public int OrderId { get; } = orderId;
}

throw new OrderNotFoundException(42);
```

Wrap low-level exceptions while keeping the original as `InnerException`:

```csharp
catch (SqlException ex)
{
    throw new DataAccessException("Could not save order", ex);
}
```

## Clean-up with using

```csharp
using var stream = File.OpenRead(path);   // Dispose() called at the end of the scope
using (var conn = new SqlConnection(cs))  // or at the end of this block
{
}
```

## Avoiding exceptions for expected cases

Exceptions are relatively expensive and make control flow hard to follow. For **expected** failures, prefer:

```csharp
if (int.TryParse(input, out var n)) { }             // Try pattern
if (dict.TryGetValue(key, out var value)) { }
var user = users.FirstOrDefault(u => u.Id == id);  // null instead of throwing
```

…or return a **result object** (`Result<T>` with success/error).

## Async exceptions

```csharp
try
{
    await SaveAsync();          // exceptions surface at the await
}
catch (HttpRequestException ex) { }
```

Avoid `async void` — its exceptions can't be caught by the caller.

## Quick recap

- Catch specific exceptions first; use `when` filters.
- `throw;` rethrows correctly; `throw ex;` loses the stack trace.
- `ArgumentNullException.ThrowIfNull` and friends for guard clauses.
- `using` / `finally` for clean-up.
- Use `TryParse` / `TryGetValue` for expected failures.
