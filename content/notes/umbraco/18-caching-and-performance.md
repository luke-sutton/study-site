# Caching & Performance

> **Remember:** Umbraco is fast when you read **published content from its cache** and don't walk the whole tree. Cache shared pieces with **`CachedPartialAsync`** (by member for anything personal), serve images at the size you need with **`GetCropUrl`** and a CDN, paginate long lists, and queue slow work instead of doing it while an editor waits. Measure before optimising.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Speed up a menu or footer | `@await Html.CachedPartialAsync("navigation", home, TimeSpan.FromMinutes(10))` |
| Cache something personal safely | `cacheByMember: true` |
| A different cached copy per page | `cacheByPage: true` |
| Send smaller images | `@image.GetCropUrl(width: 800, height: 450)` and `srcset` |
| Stop image-resizing abuse | `Umbraco:CMS:Imaging:HMACSecretKey` ([Sign-in & Security](/notes/umbraco/sign-in-and-security#sign-image-urls)) |
| Show a long list quickly | `Skip`/`Take` paging, or search |
| Find pages across the site | A search index, not `Descendants()` from the root |
| Cache CSS and JS for a long time | `asp-append-version="true"` |
| Reload the content cache | **Settings → Published Status → Memory Cache → Reload** (only if it looks stale) |
| See what's slow | The browser's developer tools, request timings in the logs |

## Cache a partial that's the same on every page

**`CachedPartialAsync`** stores a partial's HTML and reuses it:

```cshtml
@await Html.CachedPartialAsync("navigation", home, TimeSpan.FromMinutes(10))
@await Html.CachedPartialAsync("relatedPosts", Model, TimeSpan.FromMinutes(10), cacheByPage: true)
@await Html.CachedPartialAsync("memberPanel", Model, TimeSpan.FromMinutes(5), cacheByMember: true)
```

Umbraco clears these caches when content is published, so editors' changes still appear.

> **Gotcha:** Never cache a partial that shows something personal (a member's name, a basket) without `cacheByMember: true`. Otherwise one visitor's details can be shown to everyone.

## Send images at the right size

Umbraco resizes images on request with ImageSharp. Ask for the size the layout needs, and editors' **focal points** decide the crop:

```cshtml
<img src="@Model.MainImage.GetCropUrl(width: 800, height: 450)"
     srcset="@Model.MainImage.GetCropUrl(width: 400, height: 225) 400w,
             @Model.MainImage.GetCropUrl(width: 800, height: 450) 800w,
             @Model.MainImage.GetCropUrl(width: 1600, height: 900) 1600w"
     sizes="(min-width: 60rem) 800px, 100vw"
     alt="@(Model.MainImage.Value<string>("altText"))" />
```

- Resized images are cached on disk after the first request.
- Sign image URLs with `HMACSecretKey`, so nobody can make your server resize thousands of odd sizes.
- Put a CDN in front of media in production.

## Avoid slow queries

| Slow | Fast |
|---|---|
| `IContentService` to render pages | Published content (`IPublishedContent`, models): cached in memory |
| `Model.Root().Descendants<BlogPost>()` on every request | `Children<BlogPost>()` from a known parent, or a search index |
| A list of 2,000 posts on one page | `Skip((page - 1) * 20).Take(20)` with page links |
| A query inside a `foreach` over children | One query before the loop |

```cshtml
@{
    var page = int.TryParse(Context.Request.Query["page"], out var p) ? Math.Max(p, 1) : 1;
    var posts = Model.Children<BlogPost>()?
        .OrderByDescending(x => x.PublishDate)
        .Skip((page - 1) * 20)
        .Take(20)
        .ToList() ?? [];
}
```

## Keep editors from waiting

Notification handlers run **during** the editor's save or publish. Don't call slow external APIs or send emails there: record the work and let a background service do it ([Composers, Services & Notifications](/notes/umbraco/composers-services-and-notifications)).

## Reload the content cache

If published pages look out of date after an unusual event (a database restored underneath a running site), reload the cache:

1. Go to **Settings → Published Status**.
2. Under **Memory Cache**, select **Reload**.

You shouldn't need this in normal use: publishing updates the cache by itself.

## Other speed-ups

- Bundle and minify your own CSS and JavaScript, and use `asp-append-version="true"` so browsers cache them for a long time.
- Turn on response compression for your pages (the template disables .NET compression only for the backoffice's own pre-compressed files).
- Measure first: browser developer tools and request timings in the logs show which pages are actually slow.

## How it works

### Where Umbraco sites get slow

| Cause | Fix |
|---|---|
| `IContentService` used to render pages | Use published content: it's cached in memory |
| `Descendants()` from the root on every request | `Children()` from a known parent, or a search index |
| The same menu or footer built on every page | `CachedPartialAsync` |
| Full-size photos sent to phones | Image crops at the size you need |
| Slow work in notification handlers | Queue it for a background service |
| Big, unpaginated lists | Paginate (`Skip`/`Take`) or use search |

Umbraco keeps published content in memory, so reading it is cheap. Most performance problems come from doing too much of it on every request.

## Quick recap

- Render from the published content cache; avoid `IContentService` and root-level `Descendants()` on the front end.
- `CachedPartialAsync` for shared pieces (`cacheByMember` for anything personal, `cacheByPage` when it depends on the page).
- `GetCropUrl` at the size needed (+ `srcset`), signed image URLs, a CDN.
- Paginate long lists; queue slow work; measure before optimising.
