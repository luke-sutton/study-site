# Querying Published Content

> **Remember:** The website reads **published content** from Umbraco's fast in-memory cache as `IPublishedContent` (or a generated model). In templates you navigate from `Model`; in controllers and services you use **`IPublishedContentQuery`**. Use **`IContentService`** only to create or change content: it reads drafts from the database and is far slower.

## Two ways to get content

| | `IPublishedContent` (and generated models) | `IContent` via `IContentService` |
|---|---|---|
| What it is | The **published** version, for the website | The **editable** version, including drafts |
| Where it comes from | The published content cache (in memory) | The database |
| Speed | Very fast | Slow; never use it to render pages |
| Use it to | Render pages, build menus, answer API requests | Create, update, publish or delete content from code |

> **Warning:** a common beginner mistake is using `IContentService.GetById` in a template or a frequently called API. Every call hits the database, and it returns unpublished drafts that visitors shouldn't see.

## In templates

In a template you already have the current page as `Model`, so you navigate from it (see [Razor Templates & Views](/notes/umbraco/razor-templates-and-views)):

```cshtml
var rooms = Model.Root().FirstChild<RoomList>()?.Children<Room>() ?? [];
```

## In controllers and services

Inject **`IPublishedContentQuery`**. It finds content by id or key, gives you the root nodes, and runs searches:

| Method | Returns |
|---|---|
| `ContentAtRoot()` | The root content items (usually one Home per site) |
| `Content(key)` / `Content(id)` | One content item, or `null` |
| `Search(term)` | Search results from the external index (see [Search with Examine](/notes/umbraco/search-with-examine)) |

Inside an Umbraco page request (templates, surface controllers, render controllers) this just works. In a plain ASP.NET Core controller, which Umbraco doesn't route, create an Umbraco context first with **`IUmbracoContextFactory.EnsureUmbracoContext()`**:

```csharp
// A plain ASP.NET Core controller outside Umbraco's page routing
[ApiController]
[Route("api/rooms")]
public class RoomsApiController(IUmbracoContextFactory umbracoContextFactory, IPublishedContentQuery contentQuery) : ControllerBase
{
    [HttpGet]
    public IActionResult Get(int minCapacity = 0)
    {
        using var _ = umbracoContextFactory.EnsureUmbracoContext();   // needed outside Umbraco's own routes

        var rooms = contentQuery.ContentAtRoot().OfType<Home>().FirstOrDefault()
            ?.FirstChild<RoomList>()
            ?.Children<Room>() ?? [];

        return Ok(rooms
            .Where(r => r.Capacity >= minCapacity)
            .Select(r => new { r.Key, r.Name, r.Capacity, Url = r.Url() }));
    }
}
```

`GET /api/rooms?minCapacity=10` returns:

```json
[{"key":"c9deaea1-852f-4820-bc45-5ece1cdbd71b","name":"Elm","capacity":12,"url":"/rooms/elm/"}]
```

> **Tip:** return small objects (like the anonymous type above), never the content model itself. Serialising a whole `IPublishedContent` produces a huge response with its parent, children and every property.

## Store keys, not ids

Every content item has an `Id` (an `int`) and a `Key` (a `Guid`). Ids differ between environments (your laptop, staging, production), but keys stay the same when content is moved between them. When you save a reference to content anywhere else (a custom table, a setting, an external system), store the **key**:

```csharp
var room = contentQuery.Content(booking.RoomKey) as Room;
```

## Filtering and sorting

Generated models are ordinary objects, so LINQ works:

```csharp
var upcoming = blog.Children<BlogPost>()?
    .Where(p => p.PublishDate <= DateTime.Now)
    .OrderByDescending(p => p.PublishDate)
    .Take(5)
    .ToList() ?? [];
```

This runs in memory on the cached content, which is fine for tens or hundreds of children. For thousands of items, or queries across the whole site ("every post tagged *events*"), use a search index instead.

## Tags

The Tags property editor stores tags so you can query them across the site with **`ITagQuery`** (injected, or `Umbraco.TagQuery` in views):

```csharp
var allTags = tagQuery.GetAllContentTags().Select(t => t.Text).Order().ToList();
var tagged = tagQuery.GetContentByTag("events");
```

## Quick recap

- Render from **published content** (`IPublishedContent`, generated models): it's cached in memory and fast.
- `IContentService` is for **changing** content; it's slow and returns drafts, so never render with it.
- In controllers and services use **`IPublishedContentQuery`**; outside Umbraco routes, call `EnsureUmbracoContext()` first.
- Store content **keys** (`Guid`), not ids, in anything outside Umbraco.
- LINQ over children is fine for small sets; use search or tags for site-wide queries.
