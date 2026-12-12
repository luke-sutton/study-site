# Caching

> **Remember:** A **cache** keeps a copy of data that's **expensive to get** and **OK to be slightly out of date**, so the next request is fast. Use **`IMemoryCache`** for one server, a **distributed cache** (Redis) for several, **`HybridCache`** for both with stampede protection, and **output caching** for whole responses. Always decide **how long** data may be stale and **how you'll remove** it when it changes.

## When to cache

Caching trades **freshness** for **speed**. It's worth it when:

- the data is **read far more often** than it changes (product catalogue, settings, exchange rates),
- getting it is **slow or costly** (a heavy SQL query, a paid external API),
- users can live with it being a little old (seconds or minutes).

Don't cache data that must always be exact (a bank balance on the payment page), or every user's unique data that's rarely read twice.

> **Warning:** "There are only two hard things in computer science: cache invalidation and naming things." A cache that's never cleared shows old prices for ever. Plan **expiry** and **removal** before you add one.

## The options

| Type | API | Where the copy lives | Shared between servers? |
|---|---|---|---|
| In-memory | `IMemoryCache` | The app's own memory | No; lost on restart |
| Distributed | `IDistributedCache` (Redis, SQL Server) | A separate cache server | Yes |
| Hybrid | `HybridCache` (.NET 9+) | Memory **and** distributed | Yes, with a fast local copy |
| Output caching | `AddOutputCache()` / `.CacheOutput()` | Whole HTTP responses on the server | Memory by default; Redis possible |
| HTTP caching | `Cache-Control` headers | The browser, CDN or proxy | Outside your app |

## In-memory caching with `IMemoryCache`

```csharp
builder.Services.AddMemoryCache();

public class ProductService(AppDbContext db, IMemoryCache cache)
{
    public async Task<Product?> GetAsync(int id) =>
        await cache.GetOrCreateAsync($"product:{id}", async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
            return await db.Products.AsNoTracking().FirstOrDefaultAsync(p => p.Id == id);
        });

    public async Task UpdatePriceAsync(int id, decimal price)
    {
        await db.Products.Where(p => p.Id == id)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.Price, price));
        cache.Remove($"product:{id}");   // the next read fetches the new price
    }
}
```

`GetOrCreateAsync` returns the cached copy if there is one; otherwise it runs your code, stores the result and returns it.

### Expiry

| Setting | Meaning | Use for |
|---|---|---|
| `AbsoluteExpirationRelativeToNow` | Removed after a fixed time, however often it's read | Data that changes on its own (prices, stock) |
| `SlidingExpiration` | Removed if **not read** for this long | Data that only goes stale when unused (a user's session data) |
| Both together | Sliding, but never longer than the absolute limit | Avoids "popular items never refresh" |

> **Gotcha:** Sliding expiration on its own means a popular item is **never** refreshed, because every read resets the timer. Add an absolute limit too.

### Cache keys

Make keys **predictable and specific**: `product:42`, `products:category:7:page:1`. Include everything that changes the result (page, filters, **culture**, **user ID** if it's per user). A key that's too broad returns the wrong data to the wrong person.

## Distributed caching with Redis

With two or more servers, each has its **own** `IMemoryCache`. Server A removes `product:42` after an update, but server B still has the old copy. A **distributed** cache is one shared store.

```csharp
builder.Services.AddStackExchangeRedisCache(o =>
    o.Configuration = builder.Configuration.GetConnectionString("Redis"));

public class RatesService(IDistributedCache cache, RatesApi api)
{
    public async Task<Rates> GetAsync()
    {
        var cached = await cache.GetStringAsync("rates:gbp");
        if (cached is not null)
            return JsonSerializer.Deserialize<Rates>(cached)!;

        var rates = await api.FetchAsync();
        await cache.SetStringAsync("rates:gbp", JsonSerializer.Serialize(rates),
            new DistributedCacheEntryOptions { AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(10) });
        return rates;
    }
}
```

`IDistributedCache` stores **bytes or strings**, so you serialise objects yourself (see [Serialisation & Deserialisation](/notes/dotnet/serialisation-and-deserialisation)). Each read is a network call: faster than a database, slower than memory.

## `HybridCache`: the best of both

`HybridCache` (package `Microsoft.Extensions.Caching.Hybrid`) keeps a fast **in-memory** copy on each server **and** a shared distributed copy, handles serialisation, and adds **stampede protection**.

```csharp
builder.Services.AddHybridCache(o =>
{
    o.DefaultEntryOptions = new HybridCacheEntryOptions
    {
        Expiration = TimeSpan.FromMinutes(10),        // distributed copy
        LocalCacheExpiration = TimeSpan.FromMinutes(1) // in-memory copy on each server
    };
});
// If a Redis IDistributedCache is registered, HybridCache uses it automatically.

public class CatalogueService(HybridCache cache, AppDbContext db)
{
    public async Task<List<ProductDto>> ByCategoryAsync(int categoryId, CancellationToken ct) =>
        await cache.GetOrCreateAsync(
            $"products:category:{categoryId}",
            async token => await db.Products
                .Where(p => p.CategoryId == categoryId)
                .Select(p => new ProductDto(p.Id, p.Name, p.Price))
                .ToListAsync(token),
            tags: ["products"],
            cancellationToken: ct);

    public Task ClearProductsAsync() => cache.RemoveByTagAsync("products").AsTask();
}
```

**Stampede protection:** when a popular entry expires, 500 requests might all miss the cache at once and all hit the database. `HybridCache` lets **one** request fetch the data while the others wait for its result.

**Tags** let you remove a whole group at once: after any product changes, `RemoveByTagAsync("products")`.

> **Tip:** For new code, `HybridCache` is usually the right choice. It works with memory only, and you can add Redis later without changing the calling code.

## Output caching: whole responses

Output caching stores the **finished HTTP response** on the server. The endpoint doesn't run at all on a cache hit.

```csharp
builder.Services.AddOutputCache(o =>
    o.AddPolicy("Products", p => p.Expire(TimeSpan.FromMinutes(5)).Tag("products")));

var app = builder.Build();
app.UseOutputCache();   // after UseCors / UseAuthentication

app.MapGet("/products", async (AppDbContext db) => await db.Products.ToListAsync())
   .CacheOutput("Products");

app.MapPut("/products/{id:int}", async (int id, ProductDto dto, IOutputCacheStore store, CancellationToken ct) =>
{
    // … save the change …
    await store.EvictByTagAsync("products", ct);   // clear every cached product response
    return Results.NoContent();
});
```

By default, output caching only caches `GET` and `HEAD` requests that return **200**, and **skips** requests from signed-in users and responses that set cookies, so one person's page isn't shown to another. Vary the cache by query string or header with `p.SetVaryByQuery("page")`.

## HTTP caching: let the browser help

`Cache-Control` headers tell **browsers and CDNs** they can keep a copy, so the request may never reach you at all.

```csharp
app.MapGet("/countries", () => countries)
   .WithMetadata(new ResponseCacheAttribute { Duration = 3600 }); // Cache-Control: public,max-age=3600

app.UseResponseCaching(); // optional: also cache on the server using those headers
```

For static files with a hash in the name (`app.3f9a.js`), use a long `max-age` with `immutable`. Read [HTTP Headers & Caching](/notes/web-fundamentals/http-headers-and-caching) in Web Fundamentals for `ETag`, `no-cache` and `no-store`.

## Common mistakes

| Mistake | What goes wrong | Fix |
|---|---|---|
| No expiry | Old data for ever; memory grows | Always set an expiry |
| Forgetting to remove on update | Users see the old price after an edit | `Remove` / `RemoveByTagAsync` / `EvictByTagAsync` in the update code |
| Key missing the user ID or filters | One user sees another's data | Put everything that affects the result in the key |
| Caching EF Core **tracked** entities | Odd bugs when the same object is shared between requests | Cache DTOs, or use `AsNoTracking()` |
| `IMemoryCache` across several servers | Servers disagree | Distributed cache or `HybridCache` |
| Caching errors or empty results by accident | A brief outage is remembered for 10 minutes | Don't cache failures, or cache them very briefly |

## Quick recap

- Cache data that's read often, slow to get and fine to be a little stale.
- `IMemoryCache` (one server), `IDistributedCache` with Redis (shared), `HybridCache` (both, with stampede protection and tags).
- Output caching stores whole responses; clear it with tags. HTTP `Cache-Control` lets browsers and CDNs cache.
- Absolute expiry for data that changes on its own; add an absolute limit to sliding expiry.
- Clear or update the cache whenever the data changes, and put everything that affects the result in the key.
