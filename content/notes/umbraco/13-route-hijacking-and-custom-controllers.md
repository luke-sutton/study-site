# Route Hijacking & Custom Controllers

> **Remember:** **Route hijacking** puts your own controller in front of a document type's template: name a class `<DocumentTypeAlias>Controller`, inherit **`RenderController`**, override `Index()`, and return **`CurrentTemplate(viewModel)`**. Use it when a page needs data or logic beyond its own properties. For JSON endpoints and non-content URLs, use ordinary ASP.NET Core controllers.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Prepare data before a page renders | A `<DocumentTypeAlias>Controller : RenderController` overriding `Index()` |
| Pass extra data to the template | A view model that extends the generated model; `return CurrentTemplate(viewModel);` |
| Read the query string for a page | `Request.Query["capacity"]` in the render controller |
| Run code before every page | Replace the default render controller via `UmbracoRenderingDefaultsOptions` |
| A JSON endpoint | An ordinary `[ApiController]` + `ControllerBase`, with `EnsureUmbracoContext()` before reading content |
| Handle a form post | A surface controller ([Forms & Validation](/notes/umbraco/forms-and-validation)) |

## Prepare data before a page renders

A **Room List** page should filter its rooms by a minimum capacity from the query string (`/rooms/?capacity=10`). First, a view model that **extends the generated model**, so the template still has `Title`, `Name`, `Url()` and everything else:

```csharp
using Umbraco.Cms.Core.Models.PublishedContent;
using Umbraco.Cms.Web.Common.PublishedModels;

namespace Northwind.Web.Models;

// Extends the generated RoomList model, so the view still has Title, Name, Url()…
public class RoomListViewModel(RoomList content, IPublishedValueFallback fallback) : RoomList(content, fallback)
{
    public IReadOnlyList<Room> Rooms { get; init; } = [];
    public int? MinCapacity { get; init; }
}
```

Then the controller. Its name matches the document type alias (`roomList` → `RoomListController`), which is how Umbraco finds it:

```csharp
// Named after the document type alias (roomList), so Umbraco sends RoomList pages here
public class RoomListController(
    ILogger<RoomListController> logger,
    ICompositeViewEngine compositeViewEngine,
    IUmbracoContextAccessor umbracoContextAccessor,
    IPublishedValueFallback publishedValueFallback)
    : RenderController(logger, compositeViewEngine, umbracoContextAccessor)
{
    public override IActionResult Index()
    {
        var page = (RoomList)CurrentPage!;
        int? minCapacity = int.TryParse(Request.Query["capacity"], out var c) ? c : null;

        var rooms = page.Children<Room>()?
            .Where(r => minCapacity is null || r.Capacity >= minCapacity)
            .OrderBy(r => r.Name)
            .ToList() ?? [];

        return CurrentTemplate(new RoomListViewModel(page, publishedValueFallback) { Rooms = rooms, MinCapacity = minCapacity });
    }
}
```

- `CurrentPage` is the content item Umbraco matched to the URL.
- `CurrentTemplate(model)` renders the page's own template (`roomList.cshtml`) with your model.
- The controller is created through dependency injection, so add any services you need to the constructor.

The template now inherits the view model and stays simple:

```cshtml
@using Northwind.Web.Models
@inherits UmbracoViewPage<RoomListViewModel>
@{
    Layout = "master.cshtml";
}
<h1>@Model.Title</h1>

<form method="get">
    <label for="capacity">At least</label>
    <input id="capacity" name="capacity" type="number" min="1" value="@Model.MinCapacity" />
    <button type="submit">Filter</button>
</form>

<ul>
    @foreach (var room in Model.Rooms)
    {
        <li><a href="@room.Url()">@room.Name</a> (@room.Capacity seats)</li>
    }
</ul>
```

> **Gotcha:** if the controller's name doesn't exactly match the document type alias (for example `RoomsController` for `roomList`), Umbraco silently ignores it and renders the template with the plain model. The template then fails because `Model` isn't a `RoomListViewModel`.

## Run code before every page

To run code before **every** page (for example to add data the layout needs), you can replace Umbraco's default render controller in a composer with `builder.Services.Configure<UmbracoRenderingDefaultsOptions>(...)`. Use it sparingly: hijacking specific document types keeps the logic where it belongs.

## Add a JSON endpoint

For JSON endpoints (a room availability check called from JavaScript) or URLs that aren't content pages, write a normal controller with `[ApiController]` and `[Route]`. Umbraco is ASP.NET Core, so these work alongside it. Remember to call `EnsureUmbracoContext()` before reading content, as shown in [Querying Content](/notes/umbraco/querying-content).

> **Note:** older tutorials use `UmbracoApiController` for this. It's marked **obsolete** in current versions (the compiler warns you), so use a standard `ControllerBase` instead.

## How it works

### When templates aren't enough

By default Umbraco renders a page's template straight away with the page as the model. That's perfect while a page only shows its own content. It gets messy when a template starts doing real work: reading the query string, calling services, filtering lists, checking the signed-in member. That logic belongs in a controller, where it can be tested, not in Razor.

| Need | Use |
|---|---|
| Show the page's own properties | Just the template |
| Prepare extra data or apply logic before rendering a page | **Route hijacking** (`RenderController`) |
| Handle a form post on a page | A surface controller ([Forms & Validation](/notes/umbraco/forms-and-validation)) |
| Return JSON, or answer URLs that aren't content pages | An ordinary ASP.NET Core controller |

## Quick recap

- Route hijacking: `<DocumentTypeAlias>Controller : RenderController`, override `Index()`, return `CurrentTemplate(viewModel)`.
- Make the view model **extend the generated model**, so templates keep all the usual properties.
- The controller name must match the alias exactly, or Umbraco ignores it.
- Use surface controllers for form posts, and plain ASP.NET Core controllers for JSON and non-content URLs.
