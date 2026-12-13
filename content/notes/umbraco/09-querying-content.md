# Querying Content

> **Remember:** The website reads **published content** from Umbraco's fast in-memory cache, as `IPublishedContent` or a generated model. In templates, navigate from `Model`; in controllers and services, inject **`IPublishedContentQuery`** (and call `EnsureUmbracoContext()` outside Umbraco's own routes). Store content **keys** (`Guid`), not ids. Use **`IContentService`** only to create or change content: it reads drafts from the database and is far slower.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Get pages near the current one | `Model.Root()`, `Model.Children<BlogPost>()`, `Model.Parent()` ([Templates & Partials](/notes/umbraco/templates-and-partials)) |
| Get content in a controller or service | Inject `IPublishedContentQuery` |
| Get the home page | `contentQuery.ContentAtRoot().OfType<Home>().FirstOrDefault()` |
| Get one page by its key | `contentQuery.Content(key)` (a `Guid`) |
| Find a page's key | **Content →** the page → **Info** → **Id** |
| Query from a plain API controller | `using var _ = umbracoContextFactory.EnsureUmbracoContext();` first |
| Filter and sort children | LINQ: `.Where(…).OrderByDescending(…).Take(5)` |
| All tags on the site | `ITagQuery.GetAllContentTags()` |
| Pages with a tag | `ITagQuery.GetContentByTag("events")` |
| Full-text or site-wide queries | A search index ([Search with Examine](/notes/umbraco/search-with-examine)) |
| Create or change content from code | `IContentService` ([Composers, Services & Notifications](/notes/umbraco/composers-services-and-notifications)) |

## Get content in a template

In a template you already have the current page as `Model`, so navigate from it:

```cshtml
@{
    var rooms = Model.Root().FirstChild<RoomList>()?.Children<Room>() ?? [];
}
@foreach (var room in rooms)
{
    <a href="@room.Url()">@room.Name</a>
}
```

The full list of tree methods is in [Templates & Partials](/notes/umbraco/templates-and-partials#moving-around-the-tree).

## Get content in a controller or service

Inject **`IPublishedContentQuery`**. It finds content by key or id, gives you the root nodes, and runs searches:

| Method | Returns |
|---|---|
| `ContentAtRoot()` | The root content items (usually one Home per site) |
| `Content(key)` / `Content(id)` | One content item, or `null` |
| `Search(term)` | Search results from the external index |

```csharp
// Services/RoomService.cs
using Umbraco.Cms.Core;
using Umbraco.Cms.Web.Common.PublishedModels;

public class RoomService(IPublishedContentQuery contentQuery)
{
    public IEnumerable<Room> AllRooms() =>
        contentQuery.ContentAtRoot().OfType<Home>().FirstOrDefault()
            ?.FirstChild<RoomList>()
            ?.Children<Room>() ?? [];
}
```

Inside an Umbraco page request (templates, surface controllers, render controllers) this just works. Register the service as **scoped** ([Composers, Services & Notifications](/notes/umbraco/composers-services-and-notifications)).

## Return content from your own API

A plain ASP.NET Core controller isn't routed by Umbraco, so create an Umbraco context first with **`IUmbracoContextFactory.EnsureUmbracoContext()`**:

```csharp
// Controllers/Api/RoomsApiController.cs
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

> **Tip:** Return small objects (like the anonymous type above), never the content model itself. Serialising a whole `IPublishedContent` produces a huge response with its parent, children and every property. For a full headless site, use [The Delivery API](/notes/umbraco/the-delivery-api) instead.

## Get one page by its key

Every content item has an `Id` (an `int`) and a `Key` (a `Guid`). Ids differ between environments; keys stay the same when content is moved between them. So when you store a reference to content anywhere else (a custom table, a setting, an external system), store the **key**:

```csharp
var room = contentQuery.Content(booking.RoomKey) as Room;
```

**To find a page's key:** go to **Content**, open the page, and select the **Info** view: the **Id** shown there is the `Guid`. For settings that point at one page (a "Terms and conditions" link), a **Content Picker** property on the home page is friendlier than a key in `appsettings.json`.

## Filter and sort children

Generated models are ordinary objects, so LINQ works:

```csharp
var upcoming = blog.Children<BlogPost>()?
    .Where(p => p.PublishDate <= DateTime.Now)
    .OrderByDescending(p => p.PublishDate)
    .Take(5)
    .ToList() ?? [];
```

This runs in memory on the cached content, which is fine for tens or hundreds of children. For thousands of items, or queries across the whole site ("every post tagged *events*"), use a search index ([Search with Examine](/notes/umbraco/search-with-examine)).

## Query tags across the site

The Tags data type stores tags so you can query them site-wide with **`ITagQuery`** (injected, or `Umbraco.TagQuery` in views):

```csharp
var allTags = tagQuery.GetAllContentTags().Select(t => t.Text).Order().ToList();
var tagged = tagQuery.GetContentByTag("events");
```

## How it works

### Published content or the content service?

| | `IPublishedContent` (and generated models) | `IContent` via `IContentService` |
|---|---|---|
| What it is | The **published** version, for the website | The **editable** version, including drafts |
| Where it comes from | The published content cache (in memory) | The database |
| Speed | Very fast | Slow; never use it to render pages |
| Use it to | Render pages, build menus, answer API requests | Create, update, publish or delete content from code |

> **Warning:** A common beginner mistake is using `IContentService.GetById` in a template or a frequently called API. Every call hits the database, and it returns unpublished drafts that visitors shouldn't see.

### The Umbraco context

Published content is read through the **Umbraco context** for the current request. Umbraco creates one for every request it routes (pages, surface controllers, the backoffice). Your own API controllers and background jobs don't get one automatically, which is what `EnsureUmbracoContext()` fixes; dispose it when you're done (the `using`).

## Quick recap

- Render from **published content** (`IPublishedContent`, generated models): cached and fast.
- In templates navigate from `Model`; in services inject `IPublishedContentQuery` (`ContentAtRoot()`, `Content(key)`); outside Umbraco routes call `EnsureUmbracoContext()` first.
- Return small objects from your own APIs, never whole content models.
- Store content **keys** (shown on the page's **Info** view), not ids.
- LINQ over children for small sets; `ITagQuery` for tags; search for site-wide queries.
- `IContentService` is for **changing** content; never render with it.
