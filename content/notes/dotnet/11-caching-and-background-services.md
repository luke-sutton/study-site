# Caching & Background Services

> **Remember:** Cache data that's **expensive to get and OK to be slightly stale**. Run recurring or queued work in a **`BackgroundService`**, creating a DI **scope** for each unit of work. Expose **health checks** so hosts and load balancers know the app is working.

## Caching

| Type | API | Notes |
|---|---|---|
| In-memory | `IMemoryCache` | Per server; lost on restart |
| Distributed | `IDistributedCache` (Redis, SQL) | Shared between servers |
| Hybrid | `HybridCache` (.NET 9) | In-memory + distributed, stampede protection |
| Output caching | `app.UseOutputCache()`, `.CacheOutput()` | Caches whole responses on the server |
| Response caching | `Cache-Control` headers | Lets clients/proxies cache |

```csharp
var product = await cache.GetOrCreateAsync($"product:{id}", async entry =>
{
    entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
    return await db.Products.FindAsync(id);
});
```

## Background work

```csharp
public class CleanupWorker(IServiceScopeFactory scopes) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            using var scope = scopes.CreateScope();
            // use scoped services...
            await Task.Delay(TimeSpan.FromHours(1), ct);
        }
    }
}
```

## Health checks

```csharp
builder.Services.AddHealthChecks().AddDbContextCheck<AppDbContext>();
app.MapHealthChecks("/health");
```

## Quick recap

- `IMemoryCache` (one server), `IDistributedCache` / Redis (shared), `HybridCache` (both + stampede protection), output caching for whole responses.
- `BackgroundService` + `IServiceScopeFactory` for scoped services like `DbContext`.
- `AddHealthChecks()` + `MapHealthChecks("/health")`.
