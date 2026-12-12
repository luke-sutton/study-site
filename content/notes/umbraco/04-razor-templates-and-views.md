# Razor Templates & Views

> **Remember:** Each document type has a **template**: a Razor view in `Views/` named after its alias (`blogPost.cshtml`). It inherits `UmbracoViewPage<T>`, so `Model` is the current page as a typed model. A **layout** (`master.cshtml`) holds the shared HTML, **partial views** hold reusable pieces, and methods like `Children()`, `Parent()` and `Url()` move around the content tree.

## Templates are Razor views

When a visitor requests `/blog/hello-world/`, Umbraco finds the content item at that URL, sees it uses the `blogPost` template, and renders `Views/blogPost.cshtml` with the page as the model:

```cshtml
@inherits UmbracoViewPage<BlogPost>
@{
    Layout = "master.cshtml";
    var blog = Model.Parent<BlogList>();
}
<article>
    <h1>@Model.Name</h1>
    <p><time datetime="@Model.PublishDate.ToString("yyyy-MM-dd")">@Model.PublishDate.ToString("d MMMM yyyy")</time></p>

    @if (Model.MainImage is not null)
    {
        <img src="@Model.MainImage.GetCropUrl(width: 800, height: 450)" alt="@Model.MainImage.Name" />
    }

    @Model.BodyText

    @if (Model.Tags?.Any() == true)
    {
        <ul class="tags">
            @foreach (var tag in Model.Tags)
            {
                <li>@tag</li>
            }
        </ul>
    }

    <p><a href="@blog?.Url()">Back to @blog?.Name</a></p>
</article>
```

- `UmbracoViewPage<BlogPost>` makes `Model` a `BlogPost`, a class generated from the document type (see [Models Builder](/notes/umbraco/models-builder)).
- `Model.Name` is the page's name in the tree; every content item has `Name`, `Key` (a `Guid`), `Id`, `CreateDate` and `UpdateDate`.
- `@Model.BodyText` outputs the rich text **as HTML**: rich text properties return `IHtmlEncodedString`, so Razor doesn't escape them. Plain text properties are escaped as usual.

> **Note:** `@inherits UmbracoViewPage` without `<T>` makes `Model` an `IPublishedContent`, the general interface for any content item. Use it for layouts and partials that work with any page.

## Layouts

A layout is a template other templates set as their `Layout`. It holds the `<html>`, `<head>`, header and footer, and calls `RenderBody()` where the page's own HTML goes:

```cshtml
@inherits UmbracoViewPage
@{
    Layout = null;
    var home = Model.Root();
}
<!doctype html>
<html lang="en-GB">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>@Model.Name | @home.Name</title>
    <link rel="stylesheet" href="~/css/site.css" asp-append-version="true" />
</head>
<body>
    @await Html.CachedPartialAsync("navigation", home, TimeSpan.FromMinutes(10))
    <main>
        @RenderBody()
    </main>
</body>
</html>
```

Create the layout in **Settings → Templates** (as a template with no document type), and set "Master template" on the others. Layouts can define `@RenderSection("scripts", required: false)` for pages to add their own scripts.

## Partial views

Partial views live in `Views/Partials/` and are rendered with `Html.PartialAsync` or `Html.CachedPartialAsync`. This navigation partial lists the home page's children:

```cshtml
@inherits UmbracoViewPage
<nav>
    <a href="@Model.Url()">@Model.Name</a>
    @foreach (var item in Model.Children().Where(x => x.IsVisible()))
    {
        <a href="@item.Url()">@item.Name</a>
    }
</nav>
```

`CachedPartialAsync` caches the rendered HTML (here for 10 minutes), which suits navigation that's the same on every page. Umbraco clears these caches when content is published.

> **Gotcha:** don't call a Razor variable `page`. `@page` is a Razor directive, so `<a href="@page.Url()">` fails to compile with "The '@page' directive must precede all other elements". Use `item` or `child` instead.

## Moving around the tree

These methods work on any content item:

| Method | Returns |
|---|---|
| `Model.Root()` | The root of this site (usually Home) |
| `Model.Parent()` / `Model.Parent<BlogList>()` | The page above |
| `Model.Children()` / `Model.Children<BlogPost>()` | The pages directly below (of that type) |
| `Model.FirstChild<RoomList>()` | The first child of that type |
| `Model.Ancestor<Home>()` | The nearest page above of that type |
| `Model.Descendants<BlogPost>()` | **Every** page below, at any depth |
| `Model.Url()` | The page's URL |
| `Model.IsVisible()` | `false` if `umbracoNaviHide` is ticked |

A blog list template, for example:

```cshtml
@inherits UmbracoViewPage<BlogList>
@{
    Layout = "master.cshtml";
    var posts = Model.Children<BlogPost>()?
        .OrderByDescending(p => p.PublishDate)
        .ToList() ?? [];
}
<h1>@Model.Title</h1>

@foreach (var post in posts)
{
    <article>
        <h2><a href="@post.Url()">@post.Name</a></h2>
        <p><time datetime="@post.PublishDate.ToString("yyyy-MM-dd")">@post.PublishDate.ToString("d MMMM yyyy")</time></p>
        <p>@post.Summary</p>
    </article>
}
```

> **Warning:** `Descendants()` walks the whole branch. On a big site, calling it from the root on every request is slow. Prefer `Children()` from a known parent, or a search index for "all posts tagged X" (see [Querying Published Content](/notes/umbraco/querying-published-content)).

## Rendering common property values

Each property editor gives the generated model a different C# type, and each type is rendered in its own way:

| Property editor | C# type | Render it with |
|---|---|---|
| Textstring, Textarea | `string` | `@Model.Summary` (HTML-encoded) |
| Rich Text Editor | `IHtmlEncodedString` | `@Model.BodyText` (output as HTML) |
| Toggle | `bool` | `@if (Model.ShowBanner) { … }` |
| Numeric / Date Picker | `int` / `DateTime` | `@Model.PublishDate.ToString("d MMMM yyyy")` |
| Content Picker | `IPublishedContent` | `.Url()` and `.Name` |
| Multi URL Picker | `Link` (max one link) or `IEnumerable<Link>` | `.Url`, `.Name` and `.Target` |
| Media Picker | `MediaWithCrops` (one item) or `IEnumerable<MediaWithCrops>` | `.Url()` or `.GetCropUrl(...)` |
| Tags | `IEnumerable<string>` | a `foreach` loop |

Pickers return `null` (or an empty list) when nothing is picked, so check before using them:

```cshtml
@if (Model.FeaturedPage is not null)
{
    <a href="@Model.FeaturedPage.Url()">@Model.FeaturedPage.Name</a>
}

@if (Model.CallToAction is not null)
{
    <a href="@Model.CallToAction.Url" target="@Model.CallToAction.Target">@Model.CallToAction.Name</a>
}

@foreach (var image in Model.Gallery ?? [])
{
    <img src="@image.GetCropUrl(width: 400, height: 300)" alt="@(image.Value<string>("altText"))" />
}
```

Here `altText` is a property added to the Image media type (see [Content, Media & Publishing](/notes/umbraco/content-media-and-publishing)).

To skip markup when an optional property is empty, check it with `HasValue`:

```cshtml
@if (Model.HasValue("subtitle"))
{
    <h2>@(Model.Value<string>("subtitle"))</h2>
}
```

## Reading properties by alias

When you don't have a generated model, read values by alias with `Value<T>()`. Wrap generic calls in `@( )`, because Razor reads `<string>` as an HTML tag otherwise:

```cshtml
<h1>@(Model.Value<string>("title"))</h1>
```

> **Gotcha:** `Value<T>()` returns `default(T)` when there's no value, and it doesn't check the alias. A misspelt `Model.Value<int>("capcity")` quietly gives `0`, and an empty date gives 1 January 0001. Generated models (`Model.Capacity`) turn the typo into a compile error.

## The `Umbraco` helper

Views that inherit `UmbracoViewPage` also get an `@Umbraco` helper (an `UmbracoHelper`) for things like dictionary items: `@Umbraco.GetDictionaryValue("Footer.Copyright")`. It isn't available in a plain `@model` partial view.

## Quick recap

- A template is `Views/<alias>.cshtml` inheriting `UmbracoViewPage<T>`; `Model` is the current page.
- Rich text is `IHtmlEncodedString` and outputs as HTML; other values are escaped.
- A layout (`master.cshtml`) calls `RenderBody()`; partials live in `Views/Partials/`; `CachedPartialAsync` caches shared pieces.
- Navigate with `Root()`, `Parent()`, `Children()`, `FirstChild()`, `Ancestor()`; avoid `Descendants()` from the root.
- Pickers give `IPublishedContent`, `Link` or `MediaWithCrops` (or lists of them); check for `null` and use `HasValue` for optional properties.
- Don't name a variable `page`, and wrap generic calls like `@(Model.Value<string>("title"))`.
