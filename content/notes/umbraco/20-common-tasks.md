# Common Tasks

> **Remember:** Most everyday Umbraco work is a handful of moves: read properties from the **generated model**, move around the tree with **`Children()`** and **`Root()`**, share HTML with a **layout** and **partial views**, render **blocks** with `GetBlockListHtmlAsync`, handle forms with a **surface controller**, prepare data with **route hijacking**, and plug C# in with **composers**, **services** and **notification handlers**. This page is a quick reference; each section links to the full explanation.

## Show a property on a page

Properties are read from the page's **generated model** (Models Builder), which is `Model` in the template.

```cshtml
@inherits UmbracoViewPage<BlogPost>
@{
    Layout = "master.cshtml";
}
<h1>@Model.Name</h1>
<p>@Model.Summary</p>
<p>@Model.PublishDate.ToString("d MMMM yyyy")</p>
@Model.BodyText
```

`Model.Name` is the page's name in the tree; the others are properties on the Blog Post document type. Rich text (`BodyText`) is output as HTML; plain text is escaped.

> **Gotcha:** without a generated model, `Model.Value<string>("summary")` works too, but a misspelt alias quietly returns `null` (or `0`, or 1 January 0001) instead of failing to compile. Wrap generic calls in `@( )` in Razor.

More: [Razor Templates & Views](/notes/umbraco/razor-templates-and-views).

## Show an image at the right size

An image from a **Media Picker** is a `MediaWithCrops`; **`GetCropUrl`** asks Umbraco for a resized copy that respects the editor's focal point.

```cshtml
@if (Model.MainImage is not null)
{
    <img src="@Model.MainImage.GetCropUrl(width: 800, height: 450)"
         alt="@(Model.MainImage.Value<string>("altText"))"
         width="800" height="450" />
}
```

> **Gotcha:** pickers return `null` when the editor hasn't picked anything, so always check first. A missing check works on your test page and throws on the first page without an image.

More: [Performance, Caching & Security](/notes/umbraco/performance-caching-and-security).

## Link to another page

Every content item has a **`Url()`** method. Links the editor chooses come from a **Content Picker** (`IPublishedContent`) or a **Multi URL Picker** (`Link`).

```cshtml
<a href="@Model.Root().Url()">Home</a>

@if (Model.FeaturedPage is not null)
{
    <a href="@Model.FeaturedPage.Url()">@Model.FeaturedPage.Name</a>
}

@if (Model.CallToAction is not null)
{
    <a href="@Model.CallToAction.Url" target="@Model.CallToAction.Target">@Model.CallToAction.Name</a>
}
```

> **Gotcha:** don't type URLs like `/blog/` into templates. Editors can rename or move pages, which changes their URLs. Link to content (`Url()` or a picker) and the link follows the page.

More: [Razor Templates & Views](/notes/umbraco/razor-templates-and-views).

## Use the same header and footer on every page

Shared HTML goes in a **layout** (a template other templates set as their `Layout`), which calls **`RenderBody()`** where each page's own HTML goes.

```cshtml
@* Views/master.cshtml *@
@inherits UmbracoViewPage
@{
    Layout = null;
}
<!doctype html>
<html lang="en-GB">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>@Model.Name</title>
    <link rel="stylesheet" href="~/css/site.css" asp-append-version="true" />
</head>
<body>
    <header><a href="@Model.Root().Url()">Northwind</a></header>
    <main>
        @RenderBody()
    </main>
    <footer>&copy; @DateTime.Now.Year Northwind</footer>
</body>
</html>
```

Each template then starts with `Layout = "master.cshtml";`.

> **Gotcha:** the layout inherits plain `UmbracoViewPage` (no `<T>`), because it renders every kind of page. `UmbracoViewPage<Home>` would fail on every page that isn't Home.

More: [Razor Templates & Views](/notes/umbraco/razor-templates-and-views).

## Show a reusable piece of a page

A piece of HTML used in several places is a **partial view** in `Views/Partials/`, rendered with **`Html.PartialAsync`**.

```cshtml
@* Views/Partials/pageHeader.cshtml *@
@inherits UmbracoViewPage
<header class="page-header">
    <h1>@Model.Name</h1>
    <p>Last updated @Model.UpdateDate.ToString("d MMMM yyyy")</p>
</header>
```

```cshtml
@await Html.PartialAsync("pageHeader", Model)
```

The second argument is the partial's model. Pass a different page (`Model.Root()`) or your own class, and declare its type in the partial.

> **Tip:** if the partial looks the same on every page (a footer, a menu), use `Html.CachedPartialAsync("footer", Model.Root(), TimeSpan.FromMinutes(10))` to cache its HTML. Umbraco clears the cache when content is published.

More: [Razor Templates & Views](/notes/umbraco/razor-templates-and-views).

## Loop through child pages

**`Children<T>()`** returns the pages directly below a page, as their generated models; LINQ sorts and filters them.

```cshtml
@inherits UmbracoViewPage<BlogList>
@{
    Layout = "master.cshtml";
    var posts = Model.Children<BlogPost>()?
        .Where(p => p.IsVisible())
        .OrderByDescending(p => p.PublishDate)
        .ToList() ?? [];
}
<h1>@Model.Title</h1>

@foreach (var post in posts)
{
    <article>
        <h2><a href="@post.Url()">@post.Name</a></h2>
        <p>@post.Summary</p>
    </article>
}
```

> **Gotcha:** don't name the loop variable `page`. `@page` is a Razor directive, so `@page.Url()` doesn't compile.

More: [Razor Templates & Views](/notes/umbraco/razor-templates-and-views).

## Build a menu

A menu is the **home page's children**, filtered with **`IsVisible()`** (which hides pages with `umbracoNaviHide` ticked), in a cached partial.

```cshtml
@* Views/Partials/navigation.cshtml, with the home page as its model *@
@inherits UmbracoViewPage
<nav aria-label="Main">
    <ul>
        <li><a href="@Model.Url()">@Model.Name</a></li>
        @foreach (var item in Model.Children().Where(x => x.IsVisible()))
        {
            <li><a href="@item.Url()">@item.Name</a></li>
        }
    </ul>
</nav>
```

In the layout:

```cshtml
@await Html.CachedPartialAsync("navigation", Model.Root(), TimeSpan.FromMinutes(10))
```

> **Gotcha:** the cached HTML is shared by every page. If the menu highlights the current page, pass `cacheByPage: true`, or every page shows the highlight from whichever page was cached first.

More: [Razor Templates & Views](/notes/umbraco/razor-templates-and-views).

## Render blocks

A Block List property renders with **`Html.GetBlockListHtmlAsync`**, which renders one partial view per block, named after the block's element type alias.

```cshtml
@await Html.GetBlockListHtmlAsync(Model.MainContent)
```

```cshtml
@* Views/Partials/blocklist/Components/quote.cshtml *@
@using Umbraco.Cms.Core.Models.Blocks
@inherits UmbracoViewPage<BlockListItem<Quote>>
<blockquote>
    <p>@Model.Content.QuoteText</p>
    <footer>@Model.Content.Author</footer>
</blockquote>
```

> **Gotcha:** an element type can't have a property with the same alias as itself: a `quote` block with a `quote` property stops Models Builder generating models ("C# does not support using the same name for the property"). Call the property `quoteText`.

More: [Block List & Block Grid](/notes/umbraco/block-list-and-block-grid).

## Handle a form

Form posts on an Umbraco page are handled by a **surface controller**, and the form is rendered with **`Html.BeginUmbracoForm<TController>(action)`**.

```csharp
public class NewsletterFormModel
{
    [Required, EmailAddress]
    public string Email { get; set; } = "";
}

public class NewsletterSurfaceController(
    IUmbracoContextAccessor umbracoContextAccessor,
    IUmbracoDatabaseFactory databaseFactory,
    ServiceContext services,
    AppCaches appCaches,
    IProfilingLogger profilingLogger,
    IPublishedUrlProvider publishedUrlProvider)
    : SurfaceController(umbracoContextAccessor, databaseFactory, services, appCaches, profilingLogger, publishedUrlProvider)
{
    [HttpPost, ValidateAntiForgeryToken]
    public IActionResult Subscribe(NewsletterFormModel model)
    {
        if (!ModelState.IsValid)
            return CurrentUmbracoPage();          // same page, with the errors

        // save the email address here
        TempData["Subscribed"] = true;
        return RedirectToCurrentUmbracoPage();    // Post/Redirect/Get
    }
}
```

The form is a partial view with the form model:

```cshtml
@* Views/Partials/newsletterForm.cshtml *@
@using Northwind.Web.Controllers
@model NewsletterFormModel
@using (Html.BeginUmbracoForm<NewsletterSurfaceController>(nameof(NewsletterSurfaceController.Subscribe)))
{
    <label asp-for="Email"></label>
    <input asp-for="Email" />
    <span asp-validation-for="Email"></span>
    <button type="submit">Subscribe</button>
}
```

> **Gotcha:** never `return View()` from a surface controller. Umbraco pages are rendered by their templates, so use `CurrentUmbracoPage()` for errors and a redirect for success.

More: [Surface Controllers & Forms](/notes/umbraco/surface-controllers-and-forms).

## Prepare extra data before a page is shown

To run C# before a document type's template, use **route hijacking**: a `RenderController` named after the document type alias that returns **`CurrentTemplate(model)`**.

```csharp
// Named after the alias "blogList", so Umbraco sends Blog List pages here
public class BlogListController(
    ILogger<BlogListController> logger,
    ICompositeViewEngine compositeViewEngine,
    IUmbracoContextAccessor umbracoContextAccessor,
    IPublishedValueFallback publishedValueFallback)
    : RenderController(logger, compositeViewEngine, umbracoContextAccessor)
{
    public override IActionResult Index()
    {
        var blog = (BlogList)CurrentPage!;
        string? tag = Request.Query["tag"];

        var posts = blog.Children<BlogPost>()?
            .Where(p => tag is null || (p.Tags?.Contains(tag) ?? false))
            .OrderByDescending(p => p.PublishDate)
            .ToList() ?? [];

        return CurrentTemplate(new BlogListViewModel(blog, publishedValueFallback) { Posts = posts, Tag = tag });
    }
}

// Extends the generated model, so the template still has Title, Name, Url()…
public class BlogListViewModel(BlogList content, IPublishedValueFallback fallback) : BlogList(content, fallback)
{
    public IReadOnlyList<BlogPost> Posts { get; init; } = [];
    public string? Tag { get; init; }
}
```

The template then inherits `UmbracoViewPage<BlogListViewModel>` and loops over `Model.Posts`.

> **Gotcha:** the class name must match the alias exactly (`blogList` → `BlogListController`). Get it wrong and Umbraco silently skips the controller, so the template receives the plain model and fails.

More: [Route Hijacking & Custom Controllers](/notes/umbraco/route-hijacking-and-custom-controllers).

## Register your own service

Services are registered in a **composer**, a class implementing `IComposer` that Umbraco finds and runs at start-up.

```csharp
public interface IOpeningHours
{
    bool IsOpen(DateTime when);
}

public class OpeningHours : IOpeningHours
{
    public bool IsOpen(DateTime when) =>
        when.DayOfWeek is not (DayOfWeek.Saturday or DayOfWeek.Sunday) && when.Hour is >= 9 and < 17;
}

public class SiteComposer : IComposer
{
    public void Compose(IUmbracoBuilder builder)
    {
        builder.Services.AddSingleton<IOpeningHours, OpeningHours>();
    }
}
```

Use it by adding it to a controller's constructor, or in a view with `@inject IOpeningHours OpeningHours`.

> **Tip:** you can register services in `Program.cs` instead (before `.Build()`). Composers keep each feature's registrations next to its code.

More: [Composers, Services & Notifications](/notes/umbraco/composers-services-and-notifications).

## Get content by its key in a service

Outside a template, read published content with **`IPublishedContentQuery`**. Look items up by **key** (a `Guid`), which stays the same in every environment.

```csharp
public interface IRoomLookup
{
    Room? Find(Guid roomKey);
}

public class RoomLookup(IPublishedContentQuery contentQuery) : IRoomLookup
{
    public Room? Find(Guid roomKey) => contentQuery.Content(roomKey) as Room;
}
```

Register it as **scoped** (`builder.Services.AddScoped<IRoomLookup, RoomLookup>()`), because `IPublishedContentQuery` is scoped to the request.

> **Gotcha:** this works inside Umbraco's own requests (templates, surface and render controllers). In a plain API controller or a background job, call `IUmbracoContextFactory.EnsureUmbracoContext()` first, and never use `IContentService` to read content for the website: it's slow and returns drafts.

More: [Querying Published Content](/notes/umbraco/querying-published-content).

## Run code when content is published

Umbraco sends **notifications** before and after operations; handle **`ContentPublishedNotification`** to react to publishing.

```csharp
public class LogPublishedHandler(ILogger<LogPublishedHandler> logger)
    : INotificationHandler<ContentPublishedNotification>
{
    public void Handle(ContentPublishedNotification notification)
    {
        foreach (var item in notification.PublishedEntities)
            logger.LogInformation("{Name} was published", item.Name);
    }
}
```

Register it in a composer:

```csharp
builder.AddNotificationHandler<ContentPublishedNotification, LogPublishedHandler>();
```

> **Gotcha:** the editor waits while handlers run. Keep them quick, and queue slow work (emails, calls to other systems) for a background service. To **stop** a publish, handle `ContentPublishingNotification` instead and call `CancelOperation`.

More: [Composers, Services & Notifications](/notes/umbraco/composers-services-and-notifications).

## Show something only to signed-in members

**`IMemberManager.GetCurrentMemberAsync()`** returns the signed-in member, or `null`.

```cshtml
@inherits UmbracoViewPage
@using Umbraco.Cms.Core.Security
@inject IMemberManager MemberManager
@{
    var member = await MemberManager.GetCurrentMemberAsync();
}
@if (member is null)
{
    <a href="/login/">Sign in to book a room</a>
}
else
{
    <p>Hello @member.Name</p>
}
```

> **Gotcha:** hiding a link doesn't protect a page. To protect whole pages, use **Public access** on the page in the backoffice, and `[UmbracoMemberAuthorize]` on your own controllers.

More: [Members & Protected Content](/notes/umbraco/members-and-protected-content).

## Add a site search

**`IPublishedContentQuery.Search(term)`** searches the published content in Examine's External index and returns the best matches first.

```cshtml
@inherits UmbracoViewPage
@using Umbraco.Cms.Core
@inject IPublishedContentQuery ContentQuery
@{
    Layout = "master.cshtml";
    var term = Context.Request.Query["q"].ToString();
    var results = string.IsNullOrWhiteSpace(term) ? [] : ContentQuery.Search(term).Take(20).ToList();
}
<form method="get">
    <label for="q">Search</label>
    <input id="q" name="q" type="search" value="@term" />
    <button type="submit">Search</button>
</form>

@foreach (var result in results)
{
    <p><a href="@result.Content.Url()">@result.Content.Name</a></p>
}
```

> **Gotcha:** on a fresh start Umbraco rebuilds the indexes in the background, so search returns nothing for a minute or so. Check **Settings → Examine Management** before assuming search is broken.

More: [Search with Examine](/notes/umbraco/search-with-examine).

## Quick recap

- Read properties from the generated model (`Model.Summary`); check pickers for `null`; size images with `GetCropUrl`.
- Link with `Url()` and pickers, never hard-coded URLs; share HTML with a layout (`RenderBody()`) and partials (`Html.PartialAsync`).
- Loop with `Children<T>()`, build menus from `Root().Children()` filtered by `IsVisible()`, and cache shared partials.
- Render blocks with `GetBlockListHtmlAsync` and one partial per element type alias.
- Forms: a surface controller with `CurrentUmbracoPage()` and a redirect; extra page data: a `RenderController` named after the alias.
- Register services in a composer, read content by key with `IPublishedContentQuery`, react to publishing with notification handlers.
- Use `IMemberManager` for the current member and `IPublishedContentQuery.Search` for site search.
