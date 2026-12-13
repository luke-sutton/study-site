# Layouts & Partials

> **Remember:** A **layout** (`Views/Shared/_Layout.cshtml`) is the page shell; each view appears where it calls `@RenderBody()`, and `_ViewStart.cshtml` picks the default layout. **Sections** (`@section Scripts { }` + `@RenderSectionAsync("Scripts", required: false)`) let a view add to named slots. Reuse markup with **partial views** (`<partial name="_ProductCard" model="p" />`) and build widgets that load their own data with **view components** (`<vc:category-menu />`).

## Cheat sheet

| I want to… | Do this |
|---|---|
| Change the header, menu or footer on every page | Edit `Views/Shared/_Layout.cshtml` |
| Use the layout for every view | `Views/_ViewStart.cshtml`: `@{ Layout = "_Layout"; }` (the template does this) |
| A different layout for one view | `@{ Layout = "_AdminLayout"; }` at the top of the view |
| A different layout for a folder | A `_ViewStart.cshtml` in that folder |
| No layout | `@{ Layout = null; }` |
| Add JavaScript to one page | `@section Scripts { <script src="~/js/gallery.js"></script> }` |
| Add a slot to the layout | `@await RenderSectionAsync("Styles", required: false)` |
| Set the page title | `ViewData["Title"] = "…"` in the view; `<title>@ViewData["Title"]</title>` in the layout |
| Reuse a piece of markup | `Views/Shared/_ProductCard.cshtml` + `<partial name="_ProductCard" model="p" />` |
| Share a form between Create and Edit | A `_ProductForm.cshtml` partial used by both views |
| A widget with its own data (basket, menu) | A view component: `CategoryMenuViewComponent` + `<vc:category-menu />` |
| Highlight the current menu item | Compare `ViewContext.RouteData.Values["controller"]` |
| Render a partial from an action | `return PartialView("_Row", model);` |
| Add site-wide CSS or JS | `wwwroot/css/site.css`, `wwwroot/js/site.js` (already in the layout) |

## Change what's on every page

The **layout** is the shared page shell: `<head>`, navigation and footer. Each view's output goes where the layout calls **`@RenderBody()`**:

```cshtml
@* Views/Shared/_Layout.cshtml (simplified) *@
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>@ViewData["Title"] - Shop</title>
    <link rel="stylesheet" href="~/css/site.css" asp-append-version="true" />
    @await RenderSectionAsync("Styles", required: false)
</head>
<body>
    <header>
        <a asp-controller="Home" asp-action="Index">Shop</a>
        <partial name="_Nav" />
    </header>
    <main>@RenderBody()</main>
    <footer>&copy; Shop</footer>
    <script src="~/js/site.js" asp-append-version="true"></script>
    @await RenderSectionAsync("Scripts", required: false)
</body>
</html>
```

`Views/_ViewStart.cshtml` runs before every view in its folder and below, and sets the layout:

```cshtml
@* Views/_ViewStart.cshtml *@
@{
    Layout = "_Layout";
}
```

A view sets the title with `ViewData["Title"] = "…"`, and the layout reads it. That's what `ViewData` is best for.

## Use a different layout for some pages

```cshtml
@* One view *@
@{
    Layout = "_AdminLayout";   // Views/Shared/_AdminLayout.cshtml
}

@* Or no layout at all (a print view, an email preview) *@
@{
    Layout = null;
}
```

For a whole folder, add a `_ViewStart.cshtml` there (`Views/Admin/_ViewStart.cshtml` with `Layout = "_AdminLayout";`). The nearest one wins.

A layout can itself use another layout: `_AdminLayout.cshtml` can set `Layout = "_Layout";` and add a sidebar around its own `@RenderBody()`.

## Add JavaScript or CSS to one page

A **section** puts content into a named slot of the layout. The template's layout has a `Scripts` slot at the end of `<body>`:

```cshtml
@* In Views/Products/Gallery.cshtml *@
@section Scripts {
    <script src="~/js/product-gallery.js" asp-append-version="true"></script>
}
```

| Layout call | Meaning |
|---|---|
| `@await RenderSectionAsync("Scripts", required: false)` | Optional: views can leave it out |
| `@await RenderSectionAsync("Scripts", required: true)` | Every view must define it, or rendering throws |
| `@if (IsSectionDefined("Sidebar")) { … }` | Show extra markup only when a view filled the slot |

> **Gotcha:** A section a view defines must be rendered by its layout. A view with `@section Scripts { … }` and a layout with no `RenderSectionAsync("Scripts", …)` throws "The following sections have been defined but have not been rendered".

## Reuse a piece of markup

A **partial view** is a reusable piece of markup, named with a leading underscore. It gets its data from whoever renders it:

```cshtml
@* Views/Shared/_ProductCard.cshtml *@
@model ProductSummary

<article class="card">
    <h2>@Model.Name</h2>
    <p>@Model.Category · @Model.Price.ToString("C")</p>
</article>
```

```cshtml
@* In any view *@
@foreach (var p in Model)
{
    <partial name="_ProductCard" model="p" />
}
```

Partials are found like views: the current controller's folder first, then `Views/Shared/`. Leave out `model` and the partial gets the parent view's model. Pass small extras with `view-data`.

## Share a form between Create and Edit

Put the fields in a partial, and the two views add their own heading and button:

```cshtml
@* Views/Products/_ProductForm.cshtml *@
@model ProductForm

<label asp-for="Name"></label>
<input asp-for="Name" />
<span asp-validation-for="Name"></span>

<label asp-for="Price"></label>
<input asp-for="Price" />
<span asp-validation-for="Price"></span>
```

```cshtml
@* Views/Products/Create.cshtml *@
@model ProductForm

<h1>New product</h1>
<form asp-action="Create" method="post">
    <partial name="_ProductForm" />
    <button type="submit">Create</button>
</form>
```

Forms themselves are covered in [Forms & Validation](/notes/dotnet-mvc/forms-and-validation).

## Add a widget that loads its own data

A **view component** is a mini controller with its own view, for widgets that need **their own data**: a category menu, a basket summary in the header. The layout can't easily get that data from every controller, so the component fetches it itself:

```csharp
// ViewComponents/CategoryMenuViewComponent.cs
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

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

Use it in the layout (or any view), as a tag or a method call:

```cshtml
<vc:category-menu max="5"></vc:category-menu>
@await Component.InvokeAsync("CategoryMenu", new { max = 5 })
```

> **Gotcha:** The `<vc:…>` tag only works after `@addTagHelper *, Shop` in `_ViewImports.cshtml`, where `Shop` is your project's assembly name. Without it, the tag is sent to the browser as-is and nothing appears.

The class name ends in `ViewComponent`, which is dropped from its name; `CategoryMenu` becomes `<vc:category-menu>` in kebab-case.

## Highlight the current page in the menu

```cshtml
@* Views/Shared/_Nav.cshtml *@
@{
    var controller = ViewContext.RouteData.Values["controller"]?.ToString();
}

<nav>
    <a asp-controller="Home" asp-action="Index" class="@(controller == "Home" ? "active" : null)">Home</a>
    <a asp-controller="Products" asp-action="Index" class="@(controller == "Products" ? "active" : null)"
       aria-current="@(controller == "Products" ? "page" : null)">Products</a>
</nav>
```

## Update part of a page without reloading it

An action can return just a partial, so a little JavaScript can swap part of the page:

```csharp
// GET /Products/Rows?page=2
public async Task<IActionResult> Rows(int page) =>
    PartialView("_ProductRows", await products.GetPageAsync(page));   // no layout
```

```js
// wwwroot/js/load-more.js
const res = await fetch(`/Products/Rows?page=${page}`)
document.querySelector('#rows').insertAdjacentHTML('beforeend', await res.text())
```

Libraries such as **htmx** do this with attributes instead of hand-written JavaScript.

## How it works

### The order a page is built in

```text
action returns View(model)
  → _ViewStart.cshtml runs (sets Layout)
  → the view renders (sections are collected)
  → the layout renders: @RenderBody() = the view's HTML, RenderSectionAsync = its sections
  → partials and view components render where they're called
```

### Partial view or view component?

| | Partial view | View component |
|---|---|---|
| Has its own C# logic and services | No | Yes |
| Gets its data from | The view that renders it | Itself (`InvokeAsync`) |
| Files | `Views/…/_Name.cshtml` | `ViewComponents/NameViewComponent.cs` + `Views/Shared/Components/Name/Default.cshtml` |
| Use for | Repeated markup, shared form fields | Independent widgets, often in the layout |

### Static files

Files in `wwwroot/` are served as they are: `wwwroot/css/site.css` is `/css/site.css`. The template maps them with `app.MapStaticAssets()`, which also compresses them and adds long cache headers with fingerprinted URLs.

## Quick recap

- `_Layout.cshtml` is the shell with `@RenderBody()`; `_ViewStart.cshtml` sets `Layout`; a view can choose another layout or `null`.
- Sections: `@section Scripts { }` in the view, `@await RenderSectionAsync("Scripts", required: false)` in the layout; a defined section must be rendered.
- Partials (`_Name.cshtml`, `<partial name="_Name" model="…" />`) for repeated markup and shared form fields.
- View components (`…ViewComponent : ViewComponent`, `InvokeAsync`, `Views/Shared/Components/<Name>/Default.cshtml`) for widgets with their own data; `<vc:name>` needs `@addTagHelper *, <YourAssembly>`.
- `PartialView()` returns HTML fragments for small JavaScript updates.
