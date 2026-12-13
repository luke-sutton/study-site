# Razor Views

> **Remember:** A **Razor view** (`.cshtml`) is HTML with C# mixed in: `@` switches to C#, `@( … )` wraps expressions with operators, and `@if`/`@foreach` control the markup. Everything output with `@` is **HTML-encoded**, which protects against XSS; `@Html.Raw` isn't. Declare the model with `@model`, and write links and fields with **tag helpers** (`asp-action`, `asp-route-id`, `asp-for`). Shared `@using` and tag helper lines live in `_ViewImports.cshtml`.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Say what data the view gets | `@model ProductDetails` at the top; read it as `Model.Name` |
| Show a value | `@Model.Name` |
| Show a calculation | `@(Model.Price * Model.Quantity)` |
| Show or hide something | `@if (Model.InStock) { <p>In stock</p> } else { … }` |
| Show a list | `@foreach (var p in Model) { <li>@p.Name</li> }` |
| Show "nothing here" | `@if (!Model.Any()) { <p>No products yet.</p> }` |
| Format money and dates | `@Model.Price.ToString("C")`, `@Model.Date.ToString("d MMMM yyyy")` |
| Link to another page | `<a asp-controller="Products" asp-action="Details" asp-route-id="@p.Id">` |
| Link with a query string | `asp-route-q="pens"` (any value with no route slot becomes `?q=pens`) |
| Add a class conditionally | `<li class="@(p.OnSale ? "sale" : null)">` |
| Show HTML from a string | `@Html.Raw(html)`, only if it's trusted or sanitised |
| Use a namespace in every view | `@using Shop.Models` in `Views/_ViewImports.cshtml` |
| Use a service in a view | `@inject IOptions<ShopOptions> Shop` |
| Show something only in Development | `<environment include="Development">…</environment>` |
| Make browsers fetch a changed CSS file | `asp-append-version="true"` on the `<link>` or `<script>` |
| Comment that isn't sent to the browser | `@* … *@` |

## Show a model

The controller passes a model; the view declares its type with `@model` and reads it through `Model`:

```csharp
// Controllers/ProductsController.cs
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
```

With a typed `@model`, the editor gives you IntelliSense and the build catches typos such as `@p.Nmae`.

## Write C# in a view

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

## Format money, dates and numbers

```cshtml
<p>@Model.Price.ToString("C")</p>                     @* £24.99 in en-GB *@
<p>@Model.OrderedAt.ToString("d MMMM yyyy")</p>       @* 1 March 2026 *@
<p>@Model.Rating.ToString("0.0")</p>                  @* 4.5 *@
<p>@Model.Count.ToString("N0") items</p>              @* 1,234 items *@
```

`"C"` and the date names follow the **culture** of the request. Fix it for the whole site in `Program.cs` so a server in another country still shows pounds:

```csharp
app.UseRequestLocalization("en-GB");
```

## Link to another page

The **anchor tag helper** builds the URL from your routes, so it stays right if they change:

```cshtml
<a asp-controller="Products" asp-action="Details" asp-route-id="7">View</a>
@* <a href="/Products/Details/7">View</a> *@

<a asp-action="Index">Back to the list</a>   @* same controller *@

<a asp-action="Search" asp-route-q="pens" asp-route-page="2">Page 2</a>
@* <a href="/Products/Search?q=pens&amp;page=2">: values with no route slot go in the query string *@

<a asp-area="Admin" asp-controller="Users" asp-action="Index">Users</a>
```

> **Gotcha:** `asp-route-id` fills the `{id}` part of the route; any other `asp-route-xxx` value becomes `?xxx=…`. A typo in `asp-action` doesn't fail: with the default route it quietly links to `/Products/Typo`, a page that doesn't exist. Use the IDE's completion, and click new links once.

## Show HTML from a string safely

Everything written with `@` is **HTML-encoded**. If someone names a product `<script>alert(1)</script>`, the page shows the text instead of running it:

```cshtml
@{ var comment = "<b>bold</b>"; }
<p>@comment</p>             @* <p>&lt;b&gt;bold&lt;/b&gt;</p>: shown as text *@
<p>@Html.Raw(comment)</p>   @* <p><b>bold</b></p>: NOT encoded *@
```

> **Warning:** `@Html.Raw` switches the protection off. Only use it with HTML you trust (your own CMS content) or HTML cleaned by a sanitiser such as **HtmlSanitizer**. See [Sign-in & Security](/notes/dotnet-mvc/sign-in-and-security).

## Set attributes from values

```cshtml
<img src="@Model.PhotoUrl" alt="@Model.Name" />
<li class="@(p.OnSale ? "sale" : null)">@p.Name</li>   @* null removes the attribute entirely *@
<input type="checkbox" checked="@Model.IsActive" />    @* false removes it; true writes checked="checked" *@
<button disabled="@(!Model.CanBuy)">Buy</button>
```

Attribute values are encoded too, so user text can't break out of the quotes.

## Share `@using` lines and tag helpers

`Views/_ViewImports.cshtml` applies to every view in its folder and below:

```cshtml
@* Views/_ViewImports.cshtml *@
@using Shop
@using Shop.Models
@addTagHelper *, Microsoft.AspNetCore.Mvc.TagHelpers
@addTagHelper *, Shop   @* your own tag helpers and view components, by project (assembly) name *@
```

If tag helpers like `asp-action` appear literally in the page source, this file is missing or not in a parent folder of the view.

## Use a service or setting in a view

**`@inject`** asks dependency injection for a service:

```cshtml
@using Microsoft.Extensions.Options
@inject IOptions<ShopOptions> Shop

<footer>Questions? Email @Shop.Value.SupportEmail</footer>
```

Keep it for small things (settings, a formatter). Data the page is **about** should come from the controller in the model.

## Show different markup per environment

```cshtml
<environment include="Development">
    <p class="dev-banner">Running locally</p>
</environment>
<environment exclude="Development">
    <script src="~/js/analytics.js"></script>
</environment>
```

## Make browsers fetch a changed file

```cshtml
<link rel="stylesheet" href="~/css/site.css" asp-append-version="true" />
@* href="/css/site.css?v=j6fhJSuu…": a hash of the file, so browsers fetch it again when it changes *@
```

`~/` means the site root: `~/css/site.css` is the file `wwwroot/css/site.css`.

## How it works

### Views are compiled

Each `.cshtml` file is compiled into a C# class when you build, so mistakes in C# parts of a view are build errors. With `dotnet watch`, edits to views apply without restarting.

### Tag helpers and HTML helpers

**Tag helpers** are server-side code that looks like HTML attributes starting with `asp-`. **HTML helpers** are the older way of doing the same job, and you'll still see them:

| Tag helper | HTML helper |
|---|---|
| `<a asp-action="Index">Home</a>` | `@Html.ActionLink("Home", "Index")` |
| `<input asp-for="Name" />` | `@Html.TextBoxFor(m => m.Name)` |
| `<partial name="_Card" />` | `@await Html.PartialAsync("_Card")` |

Prefer tag helpers in new code: the markup stays readable HTML. Forms and `asp-for` are covered in [Forms & Validation](/notes/dotnet-mvc/forms-and-validation); layouts and partials in [Layouts & Partials](/notes/dotnet-mvc/layouts-and-partials).

### Encoding

`@` encodes `<`, `>`, `&`, `"` and `'`, so the browser shows them as text. That's what makes Razor safe by default against **XSS** (cross-site scripting). The protection stops at `@Html.Raw`, at JavaScript you build by hand, and at URLs a user supplied (`javascript:` links), so be careful there.

## Quick recap

- `@model T` + `Model`; `@` outputs encoded values; `@( … )` for expressions with operators; `@{ }` for statements; `@* *@` comments.
- `@if`, `@foreach`, `@switch` for markup logic; format with `ToString("C")`, dates with a format string; set the culture with `UseRequestLocalization`.
- Links: `asp-controller`, `asp-action`, `asp-route-id`, `asp-area`; other `asp-route-*` values become the query string.
- `@Html.Raw` disables encoding: only for trusted or sanitised HTML.
- `_ViewImports.cshtml` shares `@using` and `@addTagHelper`; `@inject` for small services; `<environment>` per environment; `asp-append-version` for cache busting.
