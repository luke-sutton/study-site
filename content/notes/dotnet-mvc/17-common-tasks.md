# Common Tasks

> **Remember:** Most everyday MVC work is a handful of moves: an **action + view** for each page, a **model** to pass data, a **layout** for the shell, **partials** for repeated markup, **tag helpers** for links and forms, a GET/POST pair with **`ModelState`** for forms, **`TempData`** after a redirect, **`[Authorize]`** for private pages, and **services** (via DI) for settings, data and logging. This page is a quick reference; each section links to the full explanation.

## Show a page

A page is a **controller action** that returns a **view**. The action's name picks the view file.

```csharp
public class AboutController : Controller
{
    // GET /About
    public IActionResult Index() => View();   // Views/About/Index.cshtml
}
```

```cshtml
@* Views/About/Index.cshtml *@
@{
    ViewData["Title"] = "About us";
}

<h1>About us</h1>
<p>We've sold pens since 1999.</p>
```

> **Gotcha:** "The view 'Index' was not found" means the file isn't at `Views/About/Index.cshtml` (or `Views/Shared/Index.cshtml`). Check the folder is named after the controller **without** "Controller".

More: [Controllers & Routing](/notes/dotnet-mvc/controllers-and-routing).

## Pass data from a controller to a view

Pass a **model** with `View(model)` and declare its type in the view with `@model`.

```csharp
// GET /Products/Details/5
public async Task<IActionResult> Details(int id)
{
    var product = await products.GetAsync(id);
    if (product is null) return NotFound();
    return View(product);
}
```

```cshtml
@model Product

<h1>@Model.Name</h1>
<p>@Model.Price.ToString("C")</p>
```

Use `ViewData["Title"]` only for small extras such as the page title. More: [Controllers & Routing](/notes/dotnet-mvc/controllers-and-routing).

## Use a shared layout

The shared header and footer live in a **layout**; every view's content appears where it calls `@RenderBody()`.

```cshtml
@* Views/_ViewStart.cshtml: applies to every view *@
@{
    Layout = "_Layout";
}
```

```cshtml
@* Views/Shared/_Layout.cshtml (simplified) *@
<!DOCTYPE html>
<html lang="en">
<head><title>@ViewData["Title"] - Shop</title></head>
<body>
    <header><a asp-controller="Home" asp-action="Index">Shop</a></header>
    <main>@RenderBody()</main>
    @await RenderSectionAsync("Scripts", required: false)
</body>
</html>
```

A single view can opt out with `@{ Layout = null; }`. More: [Razor Views](/notes/dotnet-mvc/razor-views).

## Show a reusable piece of a page

Repeated markup goes in a **partial view**, whose name starts with `_`.

```cshtml
@* Views/Shared/_ProductCard.cshtml *@
@model Product
<article class="card"><h2>@Model.Name</h2></article>
```

```cshtml
@foreach (var p in Model)
{
    <partial name="_ProductCard" model="p" />
}
```

If the piece needs to **load its own data** (a category menu in the layout), use a **view component** instead: `<vc:category-menu></vc:category-menu>`. More: [Razor Views](/notes/dotnet-mvc/razor-views).

## Link to another page

Links are built with **tag helpers** from the controller and action names, so they follow your routes.

```cshtml
<a asp-controller="Products" asp-action="Details" asp-route-id="@p.Id">@p.Name</a>
<a asp-action="Index">Back to the list</a>   @* same controller *@
```

From a controller, send the browser somewhere else with `return RedirectToAction(nameof(Index));` or `RedirectToAction("Details", "Products", new { id })`.

> **Gotcha:** `asp-route-id` fills the `{id}` part of the route; any other `asp-route-xxx` value becomes a query string (`?xxx=…`).

More: [Razor Views](/notes/dotnet-mvc/razor-views).

## Read a value from the URL or query string

This is **model binding**: give the action a parameter with the same name.

```csharp
// GET /Products/Search?q=pen&page=2
public IActionResult Search(string? q, int page = 1)
{
    // q = "pen", page = 2; missing values keep their defaults
    return View();
}
```

Route values such as the `5` in `/Products/Details/5` bind the same way, to a parameter called `id`. More: [Controllers & Routing](/notes/dotnet-mvc/controllers-and-routing).

## Handle a form submission

A form needs a **GET action** to show it and a **`[HttpPost]` action** to receive it; `ModelState.IsValid` says whether the validation attributes passed.

```csharp
public IActionResult Create() => View(new ContactForm());

[HttpPost]
[ValidateAntiForgeryToken]
public IActionResult Create(ContactForm form)
{
    if (!ModelState.IsValid) return View(form);   // show the form again, with errors

    // … save or send …
    return RedirectToAction(nameof(Thanks));
}
```

```cshtml
@model ContactForm

<form asp-action="Create" method="post">
    <label asp-for="Email"></label>
    <input asp-for="Email" />
    <span asp-validation-for="Email"></span>
    <button type="submit">Send</button>
</form>
```

```csharp
public class ContactForm
{
    [Required, EmailAddress] public string Email { get; set; } = "";
}
```

> **Gotcha:** Without `[ValidateAntiForgeryToken]` (or the global filter), the form isn't protected against CSRF. The `<form asp-action>` tag helper adds the token for you.

More: [Forms & Validation](/notes/dotnet-mvc/forms-and-validation).

## Show a success message after redirecting

Put the message in **`TempData`**; it survives one redirect and disappears once it's shown.

```csharp
TempData["Message"] = "Thanks! We'll reply within a day.";
return RedirectToAction(nameof(Index));
```

```cshtml
@* in the target view, or once in _Layout.cshtml *@
@if (TempData["Message"] is string message)
{
    <p class="alert alert-success">@message</p>
}
```

More: [Forms & Validation](/notes/dotnet-mvc/forms-and-validation).

## Fill a drop-down list

Give the view model a list of `SelectListItem`s and bind the `<select>` with `asp-for` and `asp-items`.

```csharp
form.Categories = new SelectList(await products.GetCategoriesAsync(), "Id", "Name");
return View(form);
```

```cshtml
<select asp-for="CategoryId" asp-items="Model.Categories">
    <option value="">Choose…</option>
</select>
```

> **Gotcha:** The list isn't posted back. When the POST action shows the form again after an error, load the list again first, or the drop-down is empty.

More: [Forms & Validation](/notes/dotnet-mvc/forms-and-validation).

## Show a "not found" page

Return **`NotFound()`** (a 404) when the thing asked for doesn't exist.

```csharp
var product = await products.GetAsync(id);
if (product is null) return NotFound();
```

To show a friendly page for 404s instead of a blank one, add `app.UseStatusCodePagesWithReExecute("/Home/Status/{0}");` and a matching action. More: [Dependency Injection & Middleware](/notes/dotnet-mvc/dependency-injection-and-middleware).

## Read a setting from configuration

Bind a section of `appsettings.json` to a class with the **options pattern**, then inject **`IOptions<T>`**.

```csharp
// Program.cs
builder.Services.AddOptions<ShopOptions>()
    .Bind(builder.Configuration.GetSection("Shop"))
    .ValidateDataAnnotations()
    .ValidateOnStart();
```

```csharp
public class HomeController(IOptions<ShopOptions> options) : Controller
{
    public IActionResult Contact() => Content($"Email {options.Value.SupportEmail} for help.");
}
```

In a view: `@inject IOptions<ShopOptions> ShopSettings` then `@ShopSettings.Value.Name`. More: [Configuration & Environment Variables](/notes/dotnet-mvc/configuration-and-environment-variables).

## Save and load data with EF Core

Inject the **`DbContext`** (or a service that uses it), query with LINQ, and call **`SaveChangesAsync`** after changes.

```csharp
public class CategoriesController(AppDbContext db) : Controller
{
    public async Task<IActionResult> Index() =>
        View(await db.Categories.OrderBy(c => c.Name).AsNoTracking().ToListAsync());

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Add(string name)
    {
        db.Categories.Add(new Category { Name = name });
        await db.SaveChangesAsync();
        return RedirectToAction(nameof(Index));
    }
}
```

> **Gotcha:** Entities loaded with `AsNoTracking()` aren't saved when you change them. Load them normally (or with `FindAsync`) when you're going to edit.

More: [Entity Framework Core](/notes/dotnet-mvc/entity-framework-core).

## Require the user to be signed in

Add **`[Authorize]`** to an action or a whole controller; anonymous visitors are sent to the login page.

```csharp
[Authorize]                          // every action in this controller
public class OrdersController : Controller
{
    public IActionResult Index() => View();

    [Authorize(Roles = "Admin")]     // admins only
    public IActionResult All() => View();
}
```

```cshtml
@if (User.Identity?.IsAuthenticated == true)
{
    <p>Signed in as @User.Identity.Name</p>
}
```

> **Gotcha:** Hiding a link in the view isn't security. The action behind it needs `[Authorize]` too.

More: [Security & Authentication](/notes/dotnet-mvc/security-and-authentication).

## Add JavaScript to just one page

Put it in the view's **`Scripts` section**, which the layout renders at the end of `<body>`.

```cshtml
@section Scripts {
    <script src="~/js/product-gallery.js" asp-append-version="true"></script>
}
```

More: [Razor Views](/notes/dotnet-mvc/razor-views).

## Log something

Inject **`ILogger<T>`** and write a **message template** with named placeholders.

```csharp
public class CheckoutController(ILogger<CheckoutController> logger) : Controller
{
    public IActionResult Complete(int orderId)
    {
        logger.LogInformation("Order {OrderId} completed", orderId);
        return View();
    }
}
```

> **Gotcha:** Don't use `$"Order {orderId}"` in log calls: the value then isn't stored as a searchable field.

More: [Logging](/notes/dotnet-mvc/logging).

## Quick recap

- Page = action + `Views/<Controller>/<Action>.cshtml`; data = `View(model)` + `@model`.
- Layout via `_ViewStart` and `@RenderBody()`; partials (`<partial name="_X" />`) for repeated markup; view components for widgets with their own data.
- Links: `asp-controller`/`asp-action`/`asp-route-id`; redirects: `RedirectToAction`.
- Forms: GET + `[HttpPost]` with `[ValidateAntiForgeryToken]`, check `ModelState.IsValid`, redirect with a `TempData` message; reload drop-downs on error.
- `NotFound()` for missing things; `IOptions<T>` for settings; `DbContext` + `SaveChangesAsync` for data.
- `[Authorize]` for private pages; `@section Scripts` for page JavaScript; `ILogger<T>` with message templates.
