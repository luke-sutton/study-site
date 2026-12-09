# Razor Views, Layouts & Tag Helpers

> **Remember:** Razor mixes **C#** into **HTML** using `@`. Output is HTML-encoded by default, which protects against XSS.

## Razor syntax

```cshtml
@model IEnumerable<ProductViewModel>
@{
    ViewData["Title"] = "Products";
    var count = Model.Count();
}

<h1>@ViewData["Title"] (@count)</h1>

@if (!Model.Any())
{
    <p>No products yet.</p>
}
else
{
    <ul>
        @foreach (var p in Model)
        {
            <li>@p.Name — @p.Price.ToString("C")</li>
        }
    </ul>
}

<p>Total: @(Model.Sum(p => p.Price))</p>   @* explicit expression *@
@* This is a Razor comment — not sent to the browser *@
```

| Syntax | Meaning |
|---|---|
| `@expr` | Output an expression (encoded) |
| `@( ... )` | Explicit expression (for complex expressions) |
| `@{ ... }` | Code block |
| `@if`, `@foreach`, `@switch` | Control flow |
| `@model T` | Declare the view's model type |
| `@using`, `@inject` | Import namespace / inject a service |
| `@Html.Raw(x)` | Output **without** encoding — dangerous with user input |

## Layouts

```cshtml
<!-- Views/Shared/_Layout.cshtml -->
<!DOCTYPE html>
<html>
<head>
    <title>@ViewData["Title"] - Shop</title>
    <link rel="stylesheet" href="~/css/site.css" asp-append-version="true" />
    @await RenderSectionAsync("Styles", required: false)
</head>
<body>
    <partial name="_Nav" />
    <main>@RenderBody()</main>
    @await RenderSectionAsync("Scripts", required: false)
</body>
</html>
```

```cshtml
<!-- In a view -->
@section Scripts {
    <script src="~/js/products.js"></script>
}
```

- `@RenderBody()` — where the view's content goes.
- `@RenderSection` — optional named slots views can fill.
- `_ViewStart.cshtml` sets `Layout = "_Layout"` for all views.
- `_ViewImports.cshtml` holds shared `@using` and `@addTagHelper` lines.

## Partial views

Reusable chunks of markup, no controller logic:

```cshtml
<partial name="_ProductCard" model="product" />
```

## View components

Like a mini-controller + view for reusable widgets that need **their own logic/data** (e.g. a shopping cart summary in the header):

```csharp
public class CartSummaryViewComponent(ICartService cart) : ViewComponent
{
    public async Task<IViewComponentResult> InvokeAsync()
        => View(await cart.GetSummaryAsync());
}
```

```cshtml
<vc:cart-summary></vc:cart-summary>
@* or *@ @await Component.InvokeAsync("CartSummary")
```

| | Partial view | View component |
|---|---|---|
| Has own logic / DI | No | Yes |
| Gets data from | Parent view | Itself |
| Use for | Repeated markup | Independent widgets |

## Tag Helpers

Tag Helpers make server-side code look like HTML attributes:

```cshtml
<a asp-controller="Products" asp-action="Details" asp-route-id="@p.Id">View</a>

<form asp-action="Create" method="post">
    <div asp-validation-summary="ModelOnly"></div>

    <label asp-for="Name"></label>
    <input asp-for="Name" class="form-control" />
    <span asp-validation-for="Name"></span>

    <select asp-for="CategoryId" asp-items="Model.Categories"></select>

    <button type="submit">Save</button>
</form>

<environment include="Development"><script src="~/js/debug.js"></script></environment>
<img src="~/img/logo.png" asp-append-version="true" />   @* cache-busting *@
```

- `asp-for` generates `id`, `name`, `type`, `value` and **validation attributes** from the model property.
- `<form asp-action>` automatically adds the **anti-forgery token**.
- `~/` means the app root (`wwwroot`).

**HTML Helpers** are the older equivalent: `@Html.TextBoxFor(m => m.Name)`, `@Html.ActionLink(...)`.

## Quick recap

- `@` switches to C#; output is HTML-encoded (avoid `Html.Raw` with user data).
- Layout + `RenderBody` + sections; `_ViewStart` and `_ViewImports`.
- Partials for markup, view components for self-contained widgets.
- Tag Helpers (`asp-for`, `asp-action`) generate correct, validated HTML.
