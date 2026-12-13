# Caching

> **Remember:** A **cache** keeps a copy of something **expensive to make** that's **fine to be slightly out of date**, so the next request is fast. In an MVC app you can cache **data** (`IMemoryCache`, Redis, **`HybridCache`**), **whole pages** (`[OutputCache]` on an action), **parts of a view** (the `<cache>` tag helper) and **files in the browser** (`Cache-Control` headers). Always decide **how long** it may be stale and **how you'll clear** it when the data changes.

## When to cache

Caching trades **freshness** for **speed**. It's worth it when:

- the data is **read far more often** than it changes (the category menu on every page, a product catalogue, opening hours),
- making it is **slow or costly** (a heavy query, a call to a paid API),
- visitors can live with it being a little old (seconds or minutes).

Don't cache things that must always be exact (stock on the checkout page), or each user's private data in a shared cache.

> **Warning:** A cache that's never cleared shows old prices for ever. Plan **expiry** and **removal** before you add one.

## The options

| What | API | Where the copy lives | Good for |
|---|---|---|---|
| Data, one server | `IMemoryCache` | The app's memory | Lists used on many pages |
| Data, several servers | `IDistributedCache` (Redis, SQL Server) | A shared cache server | Same, when you run more than one copy |
| Data, both | `HybridCache` | Memory **and** distributed | New code: stampede protection and tags |
| Whole pages | `[OutputCache]` | The server | Public pages that are the same for everyone |
| Part of a view | `<cache>` tag helper | The server's memory | An expensive bit of a page, such as a menu |
| Static files, pages | `Cache-Control` headers | The browser or a CDN | CSS, JS, images |

## Caching data with `IMemoryCache`

The category menu appears on every page, but categories rarely change. Cache them:

```csharp
builder.Services.AddMemoryCache();

public class CachedCategoryService(AppDbContext db, IMemoryCache cache)
{
    public async Task<List<Category>> GetAllAsync() =>
        await cache.GetOrCreateAsync("categories:all", async entry =>
        {
            entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(10);
            return await db.Categories.OrderBy(c => c.Name).AsNoTracking().ToListAsync();
        }) ?? [];

    public async Task RenameAsync(int id, string name)
    {
        await db.Categories.Where(c => c.Id == id)
            .ExecuteUpdateAsync(s => s.SetProperty(c => c.Name, name));
        cache.Remove("categories:all");   // the next read fetches the new names
    }
}
```

`GetOrCreateAsync` returns the cached copy if there is one; otherwise it runs your code, stores the result and returns it. The menu's [view component](/notes/dotnet-mvc/razor-views) can call this service instead of the database.

### Expiry

| Setting | Meaning | Use for |
|---|---|---|
| `AbsoluteExpirationRelativeToNow` | Removed after a fixed time, however often it's read | Data that changes on its own (prices, stock) |
| `SlidingExpiration` | Removed if **not read** for this long | Data that only goes stale when unused |
| Both together | Sliding, but never longer than the absolute limit | Avoids "popular items never refresh" |

> **Gotcha:** Sliding expiration on its own means a popular entry is **never** refreshed: every read resets the timer. Add an absolute limit too.

### Cache keys

Make keys **predictable and specific**: `product:42`, `products:category:7:page:2`. Include everything that changes the result: page number, filters, language, and the **user id** if it's per user. A key that's too broad shows the wrong data to the wrong person.

## Several servers: Redis and `HybridCache`

With two or more copies of the app, each has its **own** memory cache: server A clears `categories:all` after a rename, but server B still has the old list. A **distributed cache** such as Redis is one shared store:

```csharp
builder.Services.AddStackExchangeRedisCache(o =>
    o.Configuration = builder.Configuration.GetConnectionString("Redis"));
// then inject IDistributedCache: it stores strings or bytes, so you serialise objects yourself
```

**`HybridCache`** (package `Microsoft.Extensions.Caching.Hybrid`) combines both: a fast in-memory copy on each server, a shared distributed copy (when one is registered), serialisation done for you, plus **stampede protection** and **tags**:

```csharp
builder.Services.AddHybridCache(o =>
{
    o.DefaultEntryOptions = new HybridCacheEntryOptions
    {
        Expiration = TimeSpan.FromMinutes(10),        // distributed copy
        LocalCacheExpiration = TimeSpan.FromMinutes(1) // in-memory copy on each server
    };
});

public class CatalogueService(HybridCache cache, AppDbContext db)
{
    public async Task<List<ProductSummary>> ByCategoryAsync(int categoryId, CancellationToken ct = default) =>
        await cache.GetOrCreateAsync(
            $"products:category:{categoryId}",
            async token => await db.Products
                .Where(p => p.CategoryId == categoryId)
                .Select(p => new ProductSummary(p.Id, p.Name, p.Price, p.Category.Name))
                .ToListAsync(token),
            tags: ["products"],
            cancellationToken: ct);

    public Task ClearProductsAsync() => cache.RemoveByTagAsync("products").AsTask();
}
```

- **Stampede protection:** when a popular entry expires, hundreds of requests might all miss at once and all hit the database. `HybridCache` lets **one** of them rebuild the entry while the others wait for it.
- **Tags** remove a whole group at once: after any product changes, `RemoveByTagAsync("products")`.

> **Tip:** For new code, `HybridCache` is usually the right choice. It works with memory only, and you can add Redis later without changing the calling code.

## Caching whole pages: `[OutputCache]`

**Output caching** stores the finished HTML. On a hit, the action and view don't run at all.

```csharp
builder.Services.AddOutputCache();
// …
app.UseAuthorization();
app.UseOutputCache();          // after authentication and authorisation
```

```csharp
public class HomeController : Controller
{
    [OutputCache(Duration = 60)]          // the same HTML for 60 seconds
    public IActionResult Index() => View();
}
```

Named **policies** add variations and tags you can clear:

```csharp
builder.Services.AddOutputCache(o =>
    o.AddPolicy("Catalogue", p => p
        .Expire(TimeSpan.FromMinutes(5))
        .SetVaryByQuery("page")          // a separate copy per ?page=
        .Tag("catalogue")));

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

By default output caching is careful: it only caches `GET`/`HEAD` requests that return **200**, and it **skips** requests from **signed-in** users and responses that **set cookies**. So one person's page is never shown to another.

> **Gotcha:** Pages with a form usually set an anti-forgery cookie, and pages that show a `TempData` message change after every redirect, so neither is a good candidate for output caching. Cache public, read-only pages: the home page, catalogue pages, articles.

## Caching part of a view: `<cache>`

The `<cache>` tag helper caches just the markup inside it, in the server's memory:

```cshtml
<p>Now: @DateTime.UtcNow.ToString("T")</p>          @* different every request *@

<cache expires-after="@TimeSpan.FromMinutes(5)">
    <vc:category-menu></vc:category-menu>             @* runs at most once every 5 minutes *@
</cache>

<cache expires-after="@TimeSpan.FromMinutes(5)" vary-by-user="true">
    <partial name="_Recommendations" />              @* a separate copy for each signed-in user *@
</cache>
```

Other attributes: `vary-by-route="id"`, `vary-by-query="page"`, `expires-sliding`. The `<distributed-cache name="…">` tag helper does the same using `IDistributedCache`, so the copy is shared by every server.

## Caching in the browser

`Cache-Control` headers let **browsers and CDNs** keep a copy, so the request may never reach you at all:

```csharp
[ResponseCache(Duration = 3600, Location = ResponseCacheLocation.Any)]   // Cache-Control: public,max-age=3600
public IActionResult Countries() => View();
```

For CSS, JS and images, the template already does the right thing: `MapStaticAssets()` serves files from `wwwroot` with caching headers and compression, and `asp-append-version="true"` adds a hash to the URL (`site.css?v=j6fh…`), so browsers can keep the file for a long time yet fetch it again the moment it changes. See [HTTP Headers & Caching](/notes/web-fundamentals/http-headers-and-caching) for `ETag`, `no-cache` and `no-store`.

> **Warning:** Never let browsers or CDNs cache pages with personal data. The template's `Error` action uses `[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]` for exactly this reason.

## Common mistakes

| Mistake | What goes wrong | Fix |
|---|---|---|
| No expiry | Old data for ever; memory grows | Always set an expiry |
| Forgetting to clear on update | Visitors see the old price after an edit | `Remove` / `RemoveByTagAsync` / `EvictByTagAsync` in the code that changes the data |
| Key missing the user id or filters | One user sees another's data | Put everything that affects the result in the key |
| Caching EF Core **tracked** entities | Odd bugs when one object is shared by many requests | Cache DTOs/view models, or use `AsNoTracking()` |
| `IMemoryCache` across several servers | Servers disagree | Redis or `HybridCache` |
| Output-caching pages with forms or messages | Missing tokens, stale "Saved!" messages | Cache read-only public pages only |

## Quick recap

- Cache data that's read often, slow to get and fine to be a little stale; plan expiry and clearing first.
- `IMemoryCache` with `GetOrCreateAsync` for one server; Redis (`IDistributedCache`) or `HybridCache` for several; `HybridCache` adds stampede protection and tags.
- Absolute expiry for data that changes on its own; add an absolute limit to sliding expiry.
- `[OutputCache]` caches whole pages (not for signed-in users or responses that set cookies); clear with tags.
- `<cache>` caches part of a view; `vary-by-user` for per-user fragments.
- `[ResponseCache]` and `MapStaticAssets` + `asp-append-version` let browsers cache safely.
