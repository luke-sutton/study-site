# Caching & Performance

> **Remember:** Cache data that's **read often, slow to get and fine to be a little stale**. **`HybridCache`** (memory + optional Redis, stampede protection, tags) suits most code; **output caching** stores whole responses (`.CacheOutput()` / `[OutputCache]`); `Cache-Control` lets browsers and CDNs help. Every cache needs an **expiry** and a way to **remove** entries when data changes. For speed: async all the way, `AsNoTracking` + projections, paging, compression, and **measure** before optimising.

## Cheat sheet

| I want to… | Minimal API | Controller |
|---|---|---|
| Cache data in a service | `HybridCache.GetOrCreateAsync("product:42", …)` | Same |
| Simple in-memory cache | `AddMemoryCache()` + `IMemoryCache.GetOrCreateAsync(…)` | Same |
| Share the cache between servers | `AddStackExchangeRedisCache(…)` (HybridCache uses it automatically) | Same |
| Clear a group of entries | `tags: ["products"]`, then `RemoveByTagAsync("products")` | Same |
| Cache a whole response | `AddOutputCache()`, `app.UseOutputCache()`, `.CacheOutput("Products")` | `[OutputCache(PolicyName = "Products")]` |
| Clear cached responses | `IOutputCacheStore.EvictByTagAsync("products", ct)` | Same |
| Let browsers and CDNs cache | Set `CacheControl` on the response | `[ResponseCache(Duration = 3600)]` |
| Compress responses | `AddResponseCompression()` + `app.UseResponseCompression()` | Same |
| Faster reads | `AsNoTracking()`, `Select` into DTOs, paging | Same |
| See where time goes | Logs with timings, `dotnet-counters`, OpenTelemetry traces | Same |

## Cache data in a service

**`HybridCache`** keeps a fast **in-memory** copy on each server and, if you add Redis, a shared distributed copy. It serialises for you and lets only **one** request rebuild a missing entry (stampede protection):

```bash
dotnet add package Microsoft.Extensions.Caching.Hybrid
```

```csharp
// Program.cs
builder.Services.AddHybridCache(o =>
{
    o.DefaultEntryOptions = new HybridCacheEntryOptions
    {
        Expiration = TimeSpan.FromMinutes(10),         // distributed copy
        LocalCacheExpiration = TimeSpan.FromMinutes(1) // in-memory copy on each server
    };
});
```

```csharp
// Features/Products/CatalogueService.cs
using Microsoft.Extensions.Caching.Hybrid;

public class CatalogueService(HybridCache cache, ShopDb db)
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

    public async Task UpdatePriceAsync(int id, decimal price, CancellationToken ct)
    {
        await db.Products.Where(p => p.Id == id)
            .ExecuteUpdateAsync(s => s.SetProperty(p => p.Price, price), ct);
        await cache.RemoveByTagAsync("products", ct);   // every cached product list is now out of date
    }
}
```

The service is used the same way from both styles: a parameter in a Minimal API endpoint, the constructor in a controller.

> **Tip:** For new code, `HybridCache` is usually the right choice. It works with memory only, and you can add Redis later without changing the calling code.

## Use a simple in-memory cache

**`IMemoryCache`** is the built-in, single-server cache:

```csharp
builder.Services.AddMemoryCache();

public class ProductService(ShopDb db, IMemoryCache cache)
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

| Expiry setting | Meaning | Use for |
|---|---|---|
| `AbsoluteExpirationRelativeToNow` | Removed after a fixed time, however often it's read | Data that changes on its own (prices, stock) |
| `SlidingExpiration` | Removed if **not read** for this long | Data that only goes stale when unused |
| Both together | Sliding, but never longer than the absolute limit | Avoids "popular items never refresh" |

> **Gotcha:** Sliding expiration on its own means a popular item is **never** refreshed, because every read resets the timer. Add an absolute limit too.

## Share the cache between servers

With two or more servers, each has its **own** memory cache: server A removes `product:42` after an update, but server B still has the old copy. A **distributed** cache is one shared store, usually Redis:

```csharp
// dotnet add package Microsoft.Extensions.Caching.StackExchangeRedis
builder.Services.AddStackExchangeRedisCache(o =>
    o.Configuration = builder.Configuration.GetConnectionString("Redis"));
```

`HybridCache` picks up a registered Redis cache automatically. Using `IDistributedCache` directly, you store **strings or bytes**, so you serialise objects yourself:

```csharp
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

Each distributed read is a network call: faster than a database, slower than memory.

## Cache a whole response

**Output caching** stores the finished HTTP response on the server. On a hit, the endpoint doesn't run at all:

```csharp
// Program.cs
builder.Services.AddOutputCache(o =>
    o.AddPolicy("Products", p => p.Expire(TimeSpan.FromMinutes(5)).Tag("products")));

var app = builder.Build();
app.UseOutputCache();   // after UseCors / UseAuthentication
```

**Minimal API:**

```csharp
app.MapGet("/products", async (ShopDb db) => await db.Products.ToListAsync())
   .CacheOutput("Products");

app.MapPut("/products/{id:int}", async (int id, ProductDto dto, IOutputCacheStore store, CancellationToken ct) =>
{
    // … save the change …
    await store.EvictByTagAsync("products", ct);   // clear every cached product response
    return TypedResults.NoContent();
});
```

**Controller:**

```csharp
using Microsoft.AspNetCore.OutputCaching;

[ApiController]
[Route("api/products")]
public class ProductsController(ShopDb db, IOutputCacheStore store) : ControllerBase
{
    [HttpGet]
    [OutputCache(PolicyName = "Products")]
    public async Task<List<Product>> List() => await db.Products.ToListAsync();

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, ProductDto dto, CancellationToken ct)
    {
        // … save the change …
        await store.EvictByTagAsync("products", ct);
        return NoContent();
    }
}
```

By default, output caching only caches `GET` and `HEAD` requests that return **200**, and **skips** requests with an `Authorization` header (or a signed-in user) and responses that set cookies, so one caller's data isn't returned to another. Vary the cache by query string with `p.SetVaryByQuery("page")`.

## Let browsers and CDNs cache

`Cache-Control` headers tell **browsers and CDNs** they may keep a copy, so the request may never reach you.

**Minimal API:** set the header on the response:

```csharp
using Microsoft.Net.Http.Headers;

app.MapGet("/countries", (HttpResponse response) =>
{
    response.GetTypedHeaders().CacheControl = new CacheControlHeaderValue
    {
        Public = true,
        MaxAge = TimeSpan.FromHours(1),
    };
    return countries;
});
// Cache-Control: public, max-age=3600
```

**Controller:** the **`[ResponseCache]`** attribute:

```csharp
[HttpGet]
[ResponseCache(Duration = 3600)]   // Cache-Control: public, max-age=3600
public string[] Get() => countries;
```

> **Gotcha:** `[ResponseCache]` is a controller filter. Adding it to a Minimal API endpoint with `.WithMetadata(…)` compiles but sends no header.

Only do this for responses that are the **same for everyone**. Anything personal needs `Cache-Control: private` or `no-store`, or a shared CDN could hand one user's data to another. See [HTTP Headers & Caching](/notes/web-fundamentals/http-headers-and-caching) for `ETag`, `no-cache` and `no-store`.

## Compress responses

Large JSON responses shrink a lot with compression. Many hosts and proxies (IIS, Nginx, Azure Front Door) compress for you; if yours doesn't:

```csharp
builder.Services.AddResponseCompression(o => o.EnableForHttps = true);

var app = builder.Build();
app.UseResponseCompression();   // early in the pipeline
```

> **Warning:** Compressing HTTPS responses that mix secrets with text an attacker controls can leak the secret (the BREACH attack). Keep tokens out of compressed bodies, or leave compression to a proxy.

## Make the API faster

Most API slowness is in the database or in calls to other services, not in C#:

- **Async all the way.** `await` database and HTTP calls; never `.Result` or `.Wait()`, which block threads and can exhaust the thread pool under load.
- **Fetch less.** `AsNoTracking()`, `Select` into DTOs, and paging ([Database with EF Core](/notes/dotnet-api/database-with-ef-core)); no N+1 queries.
- **Index** the columns you filter and sort by (see [Indexes](/notes/mssql/indexes)).
- **Reuse connections**: `AddHttpClient` instead of `new HttpClient()` ([Calling Other APIs](/notes/dotnet-api/calling-other-apis)).
- **Cache** what's read often (above), and move slow work to the background ([Background Jobs, Files & Email](/notes/dotnet-api/background-jobs-files-and-email)).

## Find out what's slow

**Measure before optimising.** Start with request timings in your logs (`UseHttpLogging` with `Duration`, or Serilog request logging), then:

```bash
dotnet tool install --global dotnet-counters
dotnet-counters monitor -n ShopApi --counters Microsoft.AspNetCore.Hosting,System.Runtime
```

This shows live request rates, durations, thread-pool queue length and garbage collections. In production, **OpenTelemetry** traces show which part of each slow request took the time: the SQL, the HTTP call, or your code ([Build & Deploy](/notes/dotnet-api/build-and-deploy)).

## How it works

### When to cache

Caching trades **freshness** for **speed**. It's worth it when the data is **read far more often** than it changes, getting it is **slow or costly**, and users can live with it being a little old. Don't cache data that must always be exact (a balance before a payment), or data that's rarely read twice.

> **Warning:** "There are only two hard things in computer science: cache invalidation and naming things." A cache that's never cleared shows old prices for ever. Plan **expiry** and **removal** before you add one.

### The options

| Type | API | Where the copy lives | Shared between servers? |
|---|---|---|---|
| In-memory | `IMemoryCache` | The app's own memory | No; lost on restart |
| Distributed | `IDistributedCache` (Redis, SQL Server) | A separate cache server | Yes |
| Hybrid | `HybridCache` (.NET 9+) | Memory **and** distributed | Yes, with a fast local copy |
| Output caching | `AddOutputCache()` / `.CacheOutput()` / `[OutputCache]` | Whole HTTP responses on the server | Memory by default; Redis possible |
| HTTP caching | `Cache-Control` headers | The browser, CDN or proxy | Outside your app |

**Stampede protection:** when a popular entry expires, 500 requests might all miss the cache at once and all hit the database. `HybridCache` lets **one** request fetch the data while the others wait for its result. **Tags** remove a whole group at once.

### Cache keys

Make keys **predictable and specific**: `product:42`, `products:category:7:page:1`. Include everything that changes the result (page, filters, **culture**, **user id** if it's per user). A key that's too broad returns the wrong data to the wrong person.

### Common mistakes

| Mistake | What goes wrong | Fix |
|---|---|---|
| No expiry | Old data for ever; memory grows | Always set an expiry |
| Forgetting to remove on update | Users see the old price after an edit | `Remove` / `RemoveByTagAsync` / `EvictByTagAsync` in the update code |
| Key missing the user id or filters | One user sees another's data | Put everything that affects the result in the key |
| Caching EF Core **tracked** entities | Odd bugs when one object is shared between requests | Cache DTOs, or use `AsNoTracking()` |
| `IMemoryCache` across several servers | Servers disagree | Distributed cache or `HybridCache` |
| Caching errors or empty results by accident | A brief outage is remembered for 10 minutes | Don't cache failures, or only very briefly |

## Quick recap

- Cache data that's read often, slow to get and fine to be a little stale; always set an expiry and remove entries on change.
- `HybridCache` (memory + Redis, stampede protection, tags) for most code; `IMemoryCache` for simple single-server cases; Redis to share between servers.
- Output caching: `.CacheOutput("Policy")` or `[OutputCache(PolicyName = …)]`; evict with tags.
- HTTP caching: set `CacheControl` (Minimal API) or `[ResponseCache]` (controller), only for responses that are the same for everyone.
- Speed: async all the way, fetch less, index, reuse connections, compress; measure with logs, `dotnet-counters` and OpenTelemetry first.
