# Razor Views

> **Remember:** A **Razor view** (`.cshtml`) is HTML with C# mixed in: `@` switches to C#, and everything it outputs is **HTML-encoded**, which protects against XSS. Declare the model with `@model`, wrap pages in a **layout** (`@RenderBody()`, optional **sections**), reuse markup with **partial views**, build self-contained widgets with **view components**, and write links and forms with **tag helpers** (`asp-action`, `asp-for`). `_ViewStart.cshtml` sets the layout and `_ViewImports.cshtml` holds shared `@using` and `@addTagHelper` lines.

## A first view

The controller passes a model; the view declares its type with `@model` and reads it through `Model`:

```csharp
// ProductsController
public async Task<IActionResult> Index()
{
    ViewData["Title"] = "Products";
    return View(await products.GetAllAsync());   // a List<ProductSummary>
}
```

```cshtml
@* Views/Products/Index.cshtml *@
@model IEnumerable<ProductSummary>

<h1>@ViewData["Title"] (@Model.Count())</h1>

@if (!Model.Any())
{
    <p>No products yet.</p>
}
else
{
    <ul>
        @foreach (var p in Model)
        {
            <li>
                <a asp-action="Details" asp-route-id="@p.Id">@p.Name</a>
                (@p.Category) @p.Price.ToString("C")
            </li>
        }
    </ul>
    <p>Total: @(Model.Sum(p => p.Price).ToString("C"))</p>
}
@* A Razor comment: never sent to the browser *@
```

With a strongly typed `@model`, the editor gives you IntelliSense and the build catches typos such as `@p.Nmae`.

## Razor syntax

| Syntax | Meaning |
|---|---|
| `@Model.Name` | **Implicit expression**: output a value (encoded) |
| `@(Model.Price * 2)` | **Explicit expression**: for anything with spaces or operators |
| `@{ var count = 3; }` | Code block: C# statements, no output |
| `@if`, `@foreach`, `@switch`, `@for` | Control flow; HTML inside the braces is output |
| `@model T` | The view's model type |
| `@using Shop.Models` | Import a namespace |
| `@inject IMyService Service` | Ask DI for a service |
| `@* … *@` | Razor comment (not sent to the browser) |
| `@@` | A literal `@` |
| `<text>…</text>` | Output plain text inside a code block without an HTML tag |

An implicit expression stops at the first character that can't continue a C# name or member access, so some output surprises people. With a price of `1.5`:

```cshtml
<p>@Model.Price * 2</p>      @* <p>1.5 * 2</p>  the " * 2" is plain text *@
<p>@(Model.Price * 2)</p>    @* <p>3.0</p> *@
<p>ann@example.com</p>       @* Razor recognises email addresses and leaves them alone *@
```

> **Tip:** If output looks half-evaluated, wrap the expression in `@( … )`.

## Encoding protects you from XSS

Everything written with `@` is **HTML-encoded**. If someone names a product `<script>alert(1)</script>`, the page shows the text instead of running it:

```cshtml
@{ var comment = "<b>bold</b>"; }
<p>@comment</p>             @* <p>&lt;b&gt;bold&lt;/b&gt;</p>: shown as text *@
<p>@Html.Raw(comment)</p>   @* <p><b>bold</b></p>: NOT encoded *@
```

> **Warning:** `@Html.Raw` switches the protection off. Never use it with anything a user typed, unless it has been cleaned with an HTML sanitiser first. See [Security & Authentication](/notes/dotnet-mvc/security-and-authentication).

## Layouts

A **layout** is the shared page shell: `<head>`, navigation and footer. Each view's output goes where the layout calls `@RenderBody()`.

```cshtml
@* Views/Shared/_Layout.cshtml (simplified) *@
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8" />
    <title>@ViewData["Title"] - Shop</title>
    <link rel="stylesheet" href="~/css/site.css" asp-append-version="true" />
    @await RenderSectionAsync("Styles", required: false)
</head>
<body>
    <partial name="_Nav" />
    <main>@RenderBody()</main>
    <footer>&copy; Shop</footer>
    <script src="~/js/site.js" asp-append-version="true"></script>
    @await RenderSectionAsync("Scripts", required: false)
</body>
</html>
```

- `~/` means the root of the site, so `~/css/site.css` becomes `/css/site.css` (the file lives in `wwwroot/css/`).
- A view sets the title with `ViewData["Title"] = "…"` and the layout reads it. That's what `ViewData` is best for.

### Sections

A **section** lets a view put content into a named slot of the layout, such as page-specific scripts at the bottom of `<body>`:

```cshtml
@* In Views/Products/Create.cshtml *@
@section Scripts {
    <partial name="_ValidationScriptsPartial" />
}
```

With `required: false` the section is optional. If the layout says `required: true` and a view leaves it out, rendering throws an error.

### `_ViewStart.cshtml` and `_ViewImports.cshtml`

| File | Runs / applies to | Typical content |
|---|---|---|
| `Views/_ViewStart.cshtml` | Runs before **every** view in its folder and below | `@{ Layout = "_Layout"; }` |
| `Views/_ViewImports.cshtml` | Every view in its folder and below | `@using Shop.Models`, `@addTagHelper *, Microsoft.AspNetCore.Mvc.TagHelpers` |

A view can choose another layout with `@{ Layout = "_AdminLayout"; }`, or none with `Layout = null`.

## Partial views

A **partial view** is a reusable piece of markup, by convention named with a leading underscore. It gets its data from whoever renders it:

```cshtml
@* Views/Shared/_ProductCard.cshtml *@
@model Product

<article class="card">
    <h2>@Model.Name</h2>
    <p>@Model.Category.Name · @Model.Price.ToString("C")</p>
</article>
```

```cshtml
@* In any view *@
<partial name="_ProductCard" model="product" />
```

Partial views are found like views: the current controller's folder first, then `Views/Shared/`. Use them to split a long view, or to share a form between Create and Edit pages.

## View components

A **view component** is a mini controller with its own view, for widgets that need **their own data**: a category menu, a basket summary in the header. The layout can't easily get that data from every controller, so the component fetches it itself.

```csharp
// ViewComponents/CategoryMenuViewComponent.cs
public class CategoryMenuViewComponent(AppDbContext db) : ViewComponent
{
    public async Task<IViewComponentResult> InvokeAsync(int max = 10)
    {
        var names = await db.Categories
            .OrderBy(c => c.Name)
            .Select(c => c.Name)
            .Take(max)
            .ToListAsync();
        return View(names);          // Views/Shared/Components/CategoryMenu/Default.cshtml
    }
}
```

```cshtml
@* Views/Shared/Components/CategoryMenu/Default.cshtml *@
@model List<string>

<nav aria-label="Categories">
    @foreach (var name in Model)
    {
        <a asp-controller="Products" asp-action="Index" asp-route-category="@name">@name</a>
    }
</nav>
```

Use it in the layout, either as a tag (after `@addTagHelper *, Shop` in `_ViewImports.cshtml`, where `Shop` is your project's assembly name) or with a method call:

```cshtml
<vc:category-menu max="5"></vc:category-menu>
@await Component.InvokeAsync("CategoryMenu", new { max = 5 })
```

| | Partial view | View component |
|---|---|---|
| Has its own C# logic and services | No | Yes |
| Gets its data from | The view that renders it | Itself (`InvokeAsync`) |
| Use for | Repeated markup | Independent widgets, often in the layout |

## Tag helpers

**Tag helpers** are server-side code that looks like HTML attributes starting with `asp-`. They're turned on for all views by `@addTagHelper *, Microsoft.AspNetCore.Mvc.TagHelpers` in `_ViewImports.cshtml`.

### Links and URLs

```cshtml
<a asp-controller="Products" asp-action="Details" asp-route-id="7">View</a>
@* <a href="/Products/Details/7">View</a> *@

<a asp-action="Search" asp-route-q="pens" asp-route-page="2">Page 2</a>
@* <a href="/Products/Search?q=pens&amp;page=2">: values with no route slot go in the query string *@
```

Leave out `asp-controller` to link within the current controller. Because the URL comes from your routes, it stays correct if they change.

### Forms

```cshtml
<form asp-action="Create" method="post">
    <div asp-validation-summary="ModelOnly"></div>

    <label asp-for="Name"></label>
    <input asp-for="Name" />
    <span asp-validation-for="Name"></span>

    <select asp-for="CategoryId" asp-items="Model.Categories"></select>

    <button type="submit">Save</button>
</form>
```

`asp-for` reads the model property and writes the matching HTML. For `[Required, StringLength(100)] public string Name` it produces:

```html
<label for="Name">Name</label>
<input type="text" data-val="true"
       data-val-length="The field Name must be a string with a maximum length of 100." data-val-length-max="100"
       data-val-required="The Name field is required." id="Name" maxlength="100" name="Name" value="" />
```

| Property | `<input asp-for>` type |
|---|---|
| `string` | `text` |
| `string` with `[EmailAddress]` | `email` |
| `string` with `[DataType(DataType.Password)]` | `password` (its value is never written back) |
| `int` | `number` |
| `bool` | `checkbox`, plus a hidden `false` field so unticked boxes still post a value |
| `DateTime` | `datetime-local` |

A `<form method="post">` built with tag helpers also gets a hidden **anti-forgery token** automatically. Forms, validation messages and that token are covered on [Forms & Validation](/notes/dotnet-mvc/forms-and-validation).

### Other useful tag helpers

```cshtml
<link rel="stylesheet" href="~/css/site.css" asp-append-version="true" />
@* href="/css/site.css?v=j6fhJSuu…": a hash of the file, so browsers fetch it again when it changes *@

<environment include="Development"><p>Running locally</p></environment>
<environment exclude="Development"><script src="~/js/analytics.js"></script></environment>

<partial name="_ProductCard" model="product" />
```

**HTML helpers** are the older way of doing the same job, and you'll still see them: `@Html.TextBoxFor(m => m.Name)`, `@Html.ActionLink("Home", "Index", "Home")`, `@Html.Partial(...)`. Tag helpers are preferred in new code because the markup stays readable HTML.

## Quick recap

- `@` switches to C#; use `@( … )` for expressions with operators; `@{ }` for statements; `@* *@` for comments.
- Output is HTML-encoded; `@Html.Raw` is not, so never use it with user input.
- `@model` gives a typed `Model`; `ViewData["Title"]` is read by the layout.
- Layout: `@RenderBody()` plus optional `@RenderSectionAsync("Scripts", required: false)`; `_ViewStart` sets it, `_ViewImports` shares `@using` and tag helpers.
- Partial views (`<partial name="_X" model="…" />`) for repeated markup; view components (`<vc:category-menu>`) for widgets with their own data.
- Tag helpers: `asp-controller`/`asp-action`/`asp-route-*` for links, `asp-for` for fields and labels, `asp-append-version` for cache busting, `<environment>` for per-environment markup.
