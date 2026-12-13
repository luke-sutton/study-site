# Templates & Partials

> **Remember:** Each document type gets a **template**: a Razor view at `Views/<alias>.cshtml` that inherits `UmbracoViewPage<T>`, so `Model` is the current page as a typed model. A **layout** (`master.cshtml`) holds the shared HTML around `@RenderBody()`, **partial views** in `Views/Partials/` hold reusable pieces (`CachedPartialAsync` for ones that are the same on every page), and `Root()`, `Children()` and `Url()` move around the content tree. Templates, layouts, partials and dictionary items can all be created in the **Settings** and **Translation** sections of the backoffice, or as files.

## Cheat sheet

| I want to… | Backoffice | Code |
|---|---|---|
| Add a new page type with a template | **Settings → Document Types → … → Create → Document Type with Template** | `Views/<alias>.cshtml` |
| Give an existing type a template | Its document type → **Templates** → **Allowed Templates → Choose** | Create the file, then allow it |
| Choose the template for one page | **Content →** the page → **Info → Template** | |
| Say what the page is | | `@inherits UmbracoViewPage<BlogPost>` |
| Show a text property | Template editor → **Insert → Value** | `@Model.Title` |
| Show rich text | | `@Model.BodyText` (it's already HTML) |
| Show a property without a generated model | | `@(Model.Value<string>("title"))` |
| Only show something when it's filled in | | `@if (Model.HasValue("subtitle")) { … }` |
| Use one layout for every page | **Settings → Templates →** template → **Master template** | `Layout = "master.cshtml";` + `@RenderBody()` |
| Add page-specific scripts | | `@RenderSection("scripts", required: false)` + `@section scripts { … }` |
| Add a partial view | **Settings → Partial Views → … → Create → Empty partial view** | `Views/Partials/<name>.cshtml` + `@await Html.PartialAsync("name", model)` |
| Cache a partial that's the same everywhere | | `@await Html.CachedPartialAsync("navigation", home, TimeSpan.FromMinutes(10))` |
| Let editors hide a page from menus | Add a **True/false** property with alias `umbracoNaviHide` | `Children().Where(x => x.IsVisible())` |
| List child pages | | `Model.Children<BlogPost>()` |
| Link to a page | | `<a href="@item.Url()">@item.Name</a>` |
| Show a picked image at a set size | | `@image.GetCropUrl(width: 800, height: 450)` |
| Show site-wide settings (footer text) | Add the property to the **Home** document type | `Model.Root().Value<string>("footerText")` |
| Show a translated label | **Translation → Dictionary → … → Create** | `@Umbraco.GetDictionaryValue("Blog.ReadMore")` |

> **Note:** In the backoffice tree, hovering over an item shows a **…** (actions) button. "**… → Create**" below means: hover over the item, select **…**, then **Create**.

## Add a new page type with its template

Every kind of page (a blog post, a contact page) is a **document type**. Creating one "with Template" makes the Razor view at the same time.

**In the backoffice:**

1. Go to the **Settings** section.
2. Hover over **Document Types** in the tree, select **…**, then **Create**.
3. Choose **Document Type with Template**.
4. Type the name at the top, for example **Blog Post**. The alias (`blogPost`) is filled in for you; it becomes the C# class name and the view's file name.
5. On the **Design** view, select **Add group**, name it **Content**, then **Add property** for each field (see [Content Modelling](/notes/umbraco/content-modelling) for properties).
6. Select **Save**.

Umbraco creates `Views/blogPost.cshtml` and makes it the default template of the type. Open it from **Settings → Templates → Blog Post** to edit it in the backoffice, or open the file in your IDE.

**The file it creates**, once you've filled it in:

```cshtml
@* Views/blogPost.cshtml *@
@using Umbraco.Cms.Web.Common.PublishedModels
@inherits UmbracoViewPage<BlogPost>
@{
    Layout = "master.cshtml";
}
<article>
    <h1>@Model.Name</h1>
    <p><time datetime="@Model.PublishDate.ToString("yyyy-MM-dd")">@Model.PublishDate.ToString("d MMMM yyyy")</time></p>

    @Model.BodyText
</article>
```

- `UmbracoViewPage<BlogPost>` makes `Model` a `BlogPost`, a class **Models Builder** generates from the document type ([Models Builder](/notes/umbraco/models-builder)).
- `Model.Name` is the page's name in the tree; every content item also has `Key` (a `Guid`), `Id`, `CreateDate` and `UpdateDate`.

## Give an existing page type a template

If the document type was made without a template (or you want a second one):

1. Go to **Settings → Document Types** and open the type.
2. Select the **Templates** view (top right of the editor).
3. Under **Allowed Templates**, select **Choose**, and pick an existing template, or create a new one from there.
4. Make it the **default template** if it's the only one, so new pages use it.
5. Select **Save**.

To make the file yourself instead, create `Views/blogPost.cshtml`, then do the steps above to allow it. Umbraco lists `.cshtml` files in `Views/` as templates.

> **Gotcha:** A page whose type has no template allowed returns **404** ("No template exists to render the document") even though it's published, and it still appears in menus. Check its document type's **Templates** view.

## Choose the template for one page

When a type allows several templates (a normal and a "landing page" layout):

1. Go to the **Content** section and open the page.
2. Select the **Info** view (top right).
3. Under **Template**, choose the template.
4. Select **Save and publish**.

## Show a property on the page

With a generated model, each property is a C# property named after its alias:

```cshtml
<h1>@Model.Title</h1>          @* Textstring: HTML-encoded *@
@Model.BodyText                @* Rich Text Editor: output as HTML *@
@if (Model.ShowBanner)         @* True/false: a bool *@
{
    <div class="banner">…</div>
}
```

Rich text properties return `IHtmlEncodedString`, so Razor doesn't escape them; everything else is escaped as usual. The table under [How it works](/notes/umbraco/templates-and-partials#property-types) lists what each editor returns.

**In the backoffice template editor**, you can insert a property without typing it:

1. Open the template in **Settings → Templates**.
2. Place the cursor where the value should go.
3. Select **Insert → Value**, pick the property, and select **Submit**.
4. Select **Save**.

It writes `@Model.Value("alias")`, which works without a generated model. Typed properties (`@Model.Title`) are easier to read once you're in an IDE.

## Only show something when it's filled in

Optional properties are `null` or empty when an editor leaves them blank. **`HasValue`** checks by alias; for pickers, check for `null`:

```cshtml
@if (Model.HasValue("subtitle"))
{
    <h2>@Model.Subtitle</h2>
}

@if (Model.FeaturedPage is not null)
{
    <a href="@Model.FeaturedPage.Url()">@Model.FeaturedPage.Name</a>
}

@foreach (var tag in Model.Tags ?? [])
{
    <span class="tag">@tag</span>
}
```

## Read a property without a generated model

In a layout or partial that works for any page (`@inherits UmbracoViewPage`), read values by alias with **`Value<T>()`**. Wrap generic calls in `@( )`, because Razor reads `<string>` as an HTML tag otherwise:

```cshtml
<h1>@(Model.Value<string>("title"))</h1>
<p>Seats @(Model.Value<int>("capacity"))</p>
```

> **Gotcha:** `Value<T>()` returns `default(T)` when there's no value, and it doesn't check the alias. A misspelt `Model.Value<int>("capcity")` quietly gives `0`, and an empty date gives 1 January 0001. Generated models (`Model.Capacity`) turn the typo into a compile error.

## Use one layout for every page

A **layout** is a template that other templates set as their `Layout`. It holds the `<html>`, `<head>`, header and footer, and calls **`RenderBody()`** where the page's own HTML goes.

**In the backoffice:**

1. Go to **Settings**, hover over **Templates**, select **…**, then **Create**.
2. Name it **Master**, paste in the layout below, and select **Save**.
3. Open each page template (for example **Blog Post**).
4. At the top of the editor, select **Master template: No master**, and choose **Master**.
5. Select **Save**. This writes the `Layout = "master.cshtml";` line for you.

**The layout:**

```cshtml
@* Views/master.cshtml *@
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
    <footer>@(home.Value<string>("footerText"))</footer>
    @RenderSection("scripts", required: false)
</body>
</html>
```

The layout inherits plain `UmbracoViewPage`, so `Model` is an `IPublishedContent`: whichever page is being shown.

## Add scripts to one page

The layout above has a `scripts` **section**. A page template fills it:

```cshtml
@* Views/contact.cshtml *@
@section scripts {
    <script src="~/js/contact-form.js" asp-append-version="true"></script>
}
```

## Add a partial view

**Partial views** live in `Views/Partials/` and hold markup used in several places.

**In the backoffice:**

1. Go to **Settings**, hover over **Partial Views**, select **…**, then **Create**.
2. Choose **Empty partial view**.
3. Name it **postSummary**, paste in the markup below, and select **Save**.

**The partial:**

```cshtml
@* Views/Partials/postSummary.cshtml *@
@using Umbraco.Cms.Web.Common.PublishedModels
@inherits UmbracoViewPage<BlogPost>

<article class="summary">
    <h2><a href="@Model.Url()">@Model.Name</a></h2>
    <p>@Model.Summary</p>
</article>
```

Render it from any template, passing the model it expects:

```cshtml
@foreach (var post in posts)
{
    @await Html.PartialAsync("postSummary", post)
}
```

`<partial name="postSummary" model="post" />` does the same as a tag helper. In the template editor, **Insert → Partial view** writes the call for you.

## Cache a partial that's the same on every page

Navigation and footers are the same on every page, so rendering them for every request is wasted work. **`CachedPartialAsync`** keeps the rendered HTML:

```cshtml
@await Html.CachedPartialAsync("navigation", home, TimeSpan.FromMinutes(10))
```

Umbraco clears these caches when content is published, so a new page appears in the menu straight away.

> **Gotcha:** Don't cache a partial whose output depends on the current page (a "you are here" highlight) or the visitor (a "Hello, Ann"), unless you pass `cacheByPage: true` or `cacheByMember: true`.

## Build the main menu

```cshtml
@* Views/Partials/navigation.cshtml *@
@inherits UmbracoViewPage
<nav>
    <a href="@Model.Url()">@Model.Name</a>
    @foreach (var item in Model.Children().Where(x => x.IsVisible()))
    {
        <a href="@item.Url()">@item.Name</a>
    }
</nav>
```

> **Gotcha:** Don't call a Razor variable `page`. `@page` is a Razor directive, so `<a href="@page.Url()">` fails to compile with "The '@page' directive must precede all other elements". Use `item` or `child`.

## Let editors hide a page from menus

`IsVisible()` is `false` for pages whose `umbracoNaviHide` property is ticked. Add that property to the document types editors might want to hide:

1. Go to **Settings → Document Types** and open the type (for example **Blog List**).
2. On the **Design** view, in a group, select **Add property**.
3. Enter the name **Hide in navigation**, and change the alias to exactly `umbracoNaviHide`.
4. Select **Select editor**, choose **True/false**, and select **Submit**.
5. Select **Save**.

Editors then tick **Hide in navigation** on a page, and select **Save and publish**.

## List child pages

A blog list template shows its children, newest first:

```cshtml
@* Views/blogList.cshtml *@
@using Umbraco.Cms.Web.Common.PublishedModels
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
    @await Html.PartialAsync("postSummary", post)
}
```

For posts to be created under the blog list, allow them on its type: **Settings → Document Types → Blog List → Structure → Allowed child node types → Choose → Blog Post → Save**.

> **Warning:** `Descendants()` walks the whole branch below a page. Calling it from the root on every request is slow on a big site. Prefer `Children()` from a known parent, or a search index for "all posts tagged X" ([Querying Content](/notes/umbraco/querying-content)).

## Link to another page

Every content item has a **`Url()`**. Content pickers give you the page itself; Multi URL Pickers give you a **`Link`**:

```cshtml
<a href="@Model.Parent()?.Url()">Back to @Model.Parent()?.Name</a>

@if (Model.CallToAction is not null)
{
    <a href="@Model.CallToAction.Url" target="@Model.CallToAction.Target">@Model.CallToAction.Name</a>
}
```

`Url()` gives a relative URL (`/blog/hello-world/`); `Url(mode: UrlMode.Absolute)` includes the domain, for emails and sitemaps.

## Show an image at the right size

A Media Picker gives you **`MediaWithCrops`**. Ask for the size you need, and Umbraco's image processor resizes it:

```cshtml
@if (Model.MainImage is not null)
{
    <img src="@Model.MainImage.GetCropUrl(width: 800, height: 450)" alt="@Model.MainImage.Name" />
}

@foreach (var image in Model.Gallery ?? [])
{
    <img src="@image.GetCropUrl(width: 400, height: 300)" alt="@(image.Value<string>("altText"))" />
}
```

`GetCropUrl("banner")` uses a named crop set up on the Image Cropper data type. Here `altText` is a property added to the Image media type.

## Show site-wide settings

Put settings editors should control (footer text, social links, the logo) on the **home** page's document type:

1. Go to **Settings → Document Types → Home**.
2. Select **Add tab**, name it **Settings** (so it's apart from the page content).
3. Select **Add group**, then **Add property**: name **Footer text**, alias `footerText`, **Select editor → Textstring → Submit**.
4. Select **Save**, then fill it in on the home page in **Content** and **Save and publish**.

Read it from the root in any template:

```cshtml
@{ var home = Model.Root(); }
<footer>
    <p>@(home.Value<string>("footerText"))</p>
</footer>
```

With Models Builder, cast it for typed access: `var home = (Home)Model.Root();`, then `@home.FooterText`.

## Show a translated label

Fixed text in templates ("Read more", "Search") can come from **dictionary items**, so editors can change and translate it:

1. Go to the **Translation** section.
2. Hover over **Dictionary**, select **…**, then **Create**.
3. Name it `Blog.ReadMore` (a dot groups related items).
4. Fill in the value for each language, for example **Read more**.
5. Select **Save**.

```cshtml
<a href="@post.Url()">@Umbraco.GetDictionaryValue("Blog.ReadMore")</a>
```

The `@Umbraco` helper is available in views that inherit `UmbracoViewPage`. In the template editor, **Insert → Dictionary item** writes the call for you.

## How it works

### From URL to template

```text
GET /blog/hello-world/
  → Umbraco's router finds the published content at that URL
  → reads its template (blogPost)
  → renders Views/blogPost.cshtml with Model = the page (a BlogPost)
  → which sets Layout = "master.cshtml" → master renders around @RenderBody()
```

To run your own C# before the view (load extra data, handle a form), use a **controller** for the document type: see [Route Hijacking & Custom Controllers](/notes/umbraco/route-hijacking-and-custom-controllers).

### Backoffice or files?

Templates and partial views are **files** (`Views/*.cshtml`, `Views/Partials/*.cshtml`). The backoffice editor and your IDE edit the same files, so use whichever suits: the backoffice when you're working on a live site without a deployment, the IDE (with IntelliSense and Git) for development. Document types and dictionary items live in the **database**, so they're created in the backoffice and moved between environments with a tool such as uSync or Umbraco Deploy ([Build & Deploy](/notes/umbraco/build-and-deploy)).

### Which class should a view inherit?

| Inherits | `Model` is | Use for |
|---|---|---|
| `UmbracoViewPage<BlogPost>` | The generated `BlogPost` model | A document type's own template; partials for one type |
| `UmbracoViewPage` | `IPublishedContent` (any page) | Layouts, menus, partials that work with any page |

### Property types

Each property editor gives the generated model a different C# type:

| Data type (Select editor) | C# type | Render it with |
|---|---|---|
| Textstring, Textarea | `string` | `@Model.Summary` (HTML-encoded) |
| Richtext editor | `IHtmlEncodedString` | `@Model.BodyText` (output as HTML) |
| True/false | `bool` | `@if (Model.ShowBanner) { … }` |
| Numeric / Date Picker | `int` / `DateTime` | `@Model.PublishDate.ToString("d MMMM yyyy")` |
| Content Picker | `IPublishedContent` | `.Url()` and `.Name` |
| Multi URL Picker | `Link` (max one link) or `IEnumerable<Link>` | `.Url`, `.Name` and `.Target` |
| Image Media Picker | `MediaWithCrops` (one item) or `IEnumerable<MediaWithCrops>` | `.Url()` or `.GetCropUrl(…)` |
| Tags | `IEnumerable<string>` | a `foreach` loop |
| Block List / Block Grid | `BlockListModel` / `BlockGridModel` | `@await Html.GetBlockListHtmlAsync(Model.Blocks)` ([Block Lists & Grids](/notes/umbraco/block-lists-and-grids)) |

### Moving around the tree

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

## Quick recap

- **Settings → Document Types → … → Create → Document Type with Template** makes the type and `Views/<alias>.cshtml`; allow templates in the type's **Templates** view, or the page 404s.
- Templates inherit `UmbracoViewPage<T>`; `@Model.Title` for text (encoded), `@Model.BodyText` for rich text; `HasValue` and `null` checks; `@(Model.Value<T>("alias"))` without a model.
- A layout (`master.cshtml`, `Layout = null`) calls `@RenderBody()` and `@RenderSection("scripts", required: false)`; set it with **Master template** in each template.
- Partials (**Settings → Partial Views → Create → Empty partial view**) via `Html.PartialAsync`; `CachedPartialAsync` for menus and footers.
- `Root()`, `Children<T>()`, `Parent()`, `Url()`, `IsVisible()` (a **True/false** `umbracoNaviHide` property); avoid `Descendants()` from the root; don't name a variable `page`.
- Images with `GetCropUrl`; site settings on the Home type; labels from **Translation → Dictionary**.
