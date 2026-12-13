# Caching & Performance

> **Remember:** Cache data that's **read often, slow to get and fine to be a little stale**. **`HybridCache`** (memory + optional Redis, stampede protection, tags) suits most code; **output caching** stores whole pages (`[OutputCache]`), and the `<cache>` tag helper stores part of a view; `Cache-Control` lets browsers help. Every cache needs an **expiry** and a way to **remove** entries when data changes. For speed: async all the way, `AsNoTracking` + view models, paging, and **measure** before optimising.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Cache data in a service | `HybridCache.GetOrCreateAsync("product:42", …)` |
| Simple in-memory cache | `AddMemoryCache()` + `IMemoryCache.GetOrCreateAsync(…)` |
| Share the cache between servers | `AddStackExchangeRedisCache(…)` (HybridCache uses it automatically) |
| Clear a group of entries | `tags: ["products"]`, then `RemoveByTagAsync("products")` |
| Cache a whole page | `AddOutputCache()`, `app.UseOutputCache()`, `[OutputCache(Duration = 60)]` on the action |
| A separate copy per `?page=` | An output cache policy with `.SetVaryByQuery("page")` |
| Clear cached pages after an edit | `IOutputCacheStore.EvictByTagAsync("catalogue", ct)` |
| Cache part of a view (a menu) | `<cache expires-after="@TimeSpan.FromMinutes(5)">…</cache>` |
| …a copy per signed-in user | `<cache vary-by-user="true">` |
| Let browsers cache a page | `[ResponseCache(Duration = 3600)]` |
| Make CSS and JS cache well | `app.MapStaticAssets()` (the template does it) and `asp-append-version` |
| Faster pages | `AsNoTracking()`, `Select` into view models, paging, no N+1 queries |
| See where time goes | Request timings in logs, `dotnet-counters`, OpenTelemetry traces |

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

public class CatalogueService(HybridCache cache, AppDbContext db)
{
    public async Task<List<ProductSummary>> ByCategoryAsync(int categoryId, CancellationToken ct) =>
        await cache.GetOrCreateAsync(
            $"products:category:{categoryId}",
            async token => await db.Products
                .Where(p => p.CategoryId == categoryId)
                .Select(p => new ProductSummary(p.Id, p.Name, p.Price, p.Category.Name))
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

Inject the service into controllers (or view components) as usual.

> **Tip:** For new code, `HybridCache` is usually the right choice. It works with memory only, and you can add Redis later without changing the calling code.

## Use a simple in-memory cache

**`IMemoryCache`** is the built-in, single-server cache:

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

## Cache a whole page

**Output caching** stores the finished HTML on the server. On a hit, the action and view don't run at all:

```csharp
// Program.cs
builder.Services.AddOutputCache();
// …
app.UseAuthorization();
app.UseOutputCache();          // after authentication and authorisation
```

```csharp
using Microsoft.AspNetCore.OutputCaching;

public class HomeController : Controller
{
    [OutputCache(Duration = 60)]          // the same HTML for 60 seconds
    public IActionResult Index() => View();
}
```

Named **policies** add variations and tags you can clear:

```csharp
// Program.cs
builder.Services.AddOutputCache(o =>
    o.AddPolicy("Catalogue", p => p
        .Expire(TimeSpan.FromMinutes(5))
        .SetVaryByQuery("page")          // a separate copy per ?page=
        .Tag("catalogue")));
```

```csharp
using Microsoft.AspNetCore.OutputCaching;

public class CatalogueController(IOutputCacheStore store) : Controller
{
    [OutputCache(PolicyName = "Catalogue")]
    public IActionResult Index(int page = 1) => View(page);

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Rename(int id, string name, CancellationToken ct)
    {
        // … save the change …
        await store.EvictByTagAsync("catalogue", ct);   // clear every cached catalogue page
        return RedirectToAction(nameof(Index));
    }
}
```

By default output caching is careful: it only caches `GET`/`HEAD` requests that return **200**, and it **skips** requests from **signed-in** users and responses that **set cookies**, so one person's page is never shown to another.

> **Gotcha:** Pages with a form set an anti-forgery cookie, and pages that show a `TempData` message change after every redirect, so neither is a good candidate. Cache public, read-only pages: the home page, catalogue pages, articles.

## Cache part of a page

The **`<cache>` tag helper** caches just the markup inside it, in the server's memory:

```cshtml
<p>Now: @DateTime.UtcNow.ToString("T")</p>          @* different every request *@

<cache expires-after="@TimeSpan.FromMinutes(5)">
    <vc:category-menu></vc:category-menu>             @* runs at most once every 5 minutes *@
</cache>

<cache expires-after="@TimeSpan.FromMinutes(5)" vary-by-user="true">
    <partial name="_Recommendations" />              @* a separate copy for each signed-in user *@
</cache>
```

Other attributes: `vary-by-route="id"`, `vary-by-query="page"`, `expires-sliding`. The `<distributed-cache name="…">` tag helper does the same with `IDistributedCache`, so the copy is shared by every server.

## Let browsers cache

`Cache-Control` headers tell **browsers and CDNs** they may keep a copy, so the request may never reach you. On an action, use **`[ResponseCache]`**:

```csharp
[ResponseCache(Duration = 3600)]   // Cache-Control: public, max-age=3600
public IActionResult Terms() => View();
```

Only do this for pages that are the **same for everyone**. Anything personal needs `[ResponseCache(Location = ResponseCacheLocation.None, NoStore = true)]` (the template's Error action uses it), or a shared CDN could hand one user's page to another.

For CSS, JavaScript and images, the template's `app.MapStaticAssets()` already sends long cache headers with fingerprinted URLs, and `asp-append-version="true"` makes browsers fetch a file again when it changes. See [HTTP Headers & Caching](/notes/web-fundamentals/http-headers-and-caching) for `ETag`, `no-cache` and `no-store`.

## Compress responses

Large JSON responses shrink a lot with compression. Many hosts and proxies (IIS, Nginx, Azure Front Door) compress for you; if yours doesn't:

```csharp
builder.Services.AddResponseCompression(o => o.EnableForHttps = true);

var app = builder.Build();
app.UseResponseCompression();   // early in the pipeline
```

> **Warning:** Compressing HTTPS pages that mix secrets (such as an anti-forgery token) with text an attacker controls can leak the secret (the BREACH attack). Leave compression of dynamic pages to a proxy, or keep it off; static files from `MapStaticAssets()` are already compressed safely.

## Make the site faster

Most slowness is in the database or in calls to other services, not in C#:

- **Async all the way.** `await` database and HTTP calls; never `.Result` or `.Wait()`, which block threads and can exhaust the thread pool under load.
- **Fetch less.** `AsNoTracking()`, `Select` into view models, and paging ([Database with EF Core](/notes/dotnet-mvc/database-with-ef-core)); no N+1 queries, including ones triggered by a view reading navigation properties.
- **Index** the columns you filter and sort by (see [Indexes](/notes/mssql/indexes)).
- **Reuse connections**: `AddHttpClient` instead of `new HttpClient()` ([Calling Other APIs](/notes/dotnet-api/calling-other-apis) in .NET API).
- **Cache** what's read often (above), and move slow work to the background ([Background Jobs, Files & Email](/notes/dotnet-mvc/background-jobs-files-and-email)).

## Find out what's slow

**Measure before optimising.** Start with request timings in your logs (`UseHttpLogging` with `Duration`, or Serilog request logging), then:

```bash
dotnet tool install --global dotnet-counters
dotnet-counters monitor -n Shop --counters Microsoft.AspNetCore.Hosting,System.Runtime
```

This shows live request rates, durations, thread-pool queue length and garbage collections. In production, **OpenTelemetry** traces show which part of each slow request took the time: the SQL, the HTTP call, or your code ([Build & Deploy](/notes/dotnet-mvc/build-and-deploy)).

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
| Output caching | `AddOutputCache()` / `[OutputCache]` | Whole pages on the server | Memory by default; Redis possible |
| Partial page caching | `<cache>` / `<distributed-cache>` tag helpers | Markup inside the tag | `<distributed-cache>` yes |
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
- Output caching: `[OutputCache(Duration = …)]` or `[OutputCache(PolicyName = …)]`; evict with tags; not for pages with forms or TempData messages.
- `<cache>` tag helper for part of a view, `vary-by-user` for per-user copies.
- `[ResponseCache]` lets browsers cache pages that are the same for everyone; `MapStaticAssets()` handles static files.
- Speed: async all the way, fetch less, index, reuse connections; measure with logs, `dotnet-counters` and OpenTelemetry first.
