# Pages & Routing

> **Remember:** A page is an **action** (a public method on a class ending in `Controller` that inherits **`Controller`**) plus a view in `Views/<Controller>/<Action>.cshtml`. The **conventional route** `{controller=Home}/{action=Index}/{id?}` maps URLs to actions; **attribute routes** (`[Route]`, `[HttpGet("…")]`) give custom URLs. **Model binding** fills parameters from the route, query string and form. Actions return `View(model)`, `RedirectToAction(…)`, `NotFound()` and friends. Build links from action names, never by hand.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Add a page | An action `public IActionResult About() => View();` + `Views/Home/About.cshtml` |
| Add a new area of the site | `Controllers/ProductsController.cs` (inherits `Controller`) + `Views/Products/` |
| Show a page with data | `return View(model);` and `@model ProductDetails` in the view |
| Use a different view | `return View("Summary", model);` |
| Read `/Products/Details/5` | A parameter named `id`: `Details(int id)` |
| Read `?q=pen&page=2` | Parameters `string? q, int page = 1` |
| A friendlier URL | `[HttpGet("catalogue/{category}")]` on the action |
| Only accept numbers in a URL part | `{id:int}` |
| Handle a form post | A second action with `[HttpPost]` (see [Forms & Validation](/notes/dotnet-mvc/forms-and-validation)) |
| Send the browser to another page | `return RedirectToAction(nameof(Index));` |
| Return 404 | `return NotFound();` |
| Build a URL in C# | `Url.Action("Details", "Products", new { id = 5 })` |
| Link to a page in a view | `<a asp-controller="Products" asp-action="Details" asp-route-id="5">` |
| Set the browser tab title | `ViewData["Title"] = "Products";` in the view |
| Group admin pages | An area: `Areas/Admin/` + `[Area("Admin")]` |

## Add a page

A **page** is an **action** that returns a **view**. The action's name picks the view file:

```csharp
// Controllers/AboutController.cs
using Microsoft.AspNetCore.Mvc;

public class AboutController : Controller
{
    // GET /About
    public IActionResult Index() => View();   // Views/About/Index.cshtml

    // GET /About/Team
    public IActionResult Team() => View();    // Views/About/Team.cshtml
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

The rules MVC uses:

- The class is **public**, its name ends in **`Controller`**, and it inherits **`Controller`** (which adds `View()` and other helpers for pages).
- Every **public method** is an action. The URL uses the class name **without** "Controller": `AboutController` → `/About`.
- A public method that shouldn't be an action is made `private`, or gets `[NonAction]`.
- A new controller is created **for every request**, so don't keep data in its fields between requests.

> **Gotcha:** "The view 'Index' was not found" means the file isn't at `Views/About/Index.cshtml` or `Views/Shared/Index.cshtml`. Check the folder is named after the controller **without** "Controller". The error lists every place it looked.

## Show a page with data

Pass a **model** to the view, and declare its type with `@model`:

```csharp
// Controllers/ProductsController.cs
public class ProductsController(IProductService products) : Controller
{
    // GET /Products
    public async Task<IActionResult> Index() => View(await products.GetAllAsync());

    // GET /Products/Details/5
    public async Task<IActionResult> Details(int id)
    {
        var product = await products.GetAsync(id);
        if (product is null) return NotFound();  // 404
        return View(product);                    // Views/Products/Details.cshtml
    }
}
```

```cshtml
@* Views/Products/Details.cshtml *@
@model ProductDetails

<h1>@Model.Name</h1>
<p>@Model.Price.ToString("C")</p>
```

Prefer a **view model**: a class shaped for one view, with exactly the data that page shows:

```csharp
// Features/Products/ProductDetails.cs
public record ProductDetails(int Id, string Name, decimal Price, string Category);
```

It keeps database entities out of views, stops the view triggering extra queries, and makes the view easy to read. [Razor Views](/notes/dotnet-mvc/razor-views) covers what goes in the view.

| Way to pass data | Typed? | Use for |
|---|---|---|
| **The model**: `View(product)` | Yes: `@model Product` | The main data. Always prefer this |
| `ViewData["Title"] = "Products"` | No (a dictionary of `object`) | Small extras, such as the page title the layout shows |
| `ViewBag.Title = "Products"` | No (`dynamic` over `ViewData`) | Same as `ViewData`, different syntax |
| `TempData["Message"]` | No | A message that survives **one redirect** ([Forms & Validation](/notes/dotnet-mvc/forms-and-validation)) |

> **Tip:** Keep controllers **thin**: receive the request, call a service, choose a result. Business rules and database code belong in services ([Services & Dependency Injection](/notes/dotnet-mvc/services-and-dependency-injection)).

## Read values from the URL

**Model binding** fills action parameters **by name**:

```csharp
// GET /Products/Details/5       → id = 5 (the {id?} part of the route)
public async Task<IActionResult> Details(int id) { … }

// GET /Products/Search?q=pen&page=2
public IActionResult Search(string? q, int page = 1) { … }
```

| Source | Example |
|---|---|
| Form fields (POST) | `<input name="Price">` → `Price` |
| Route values | `/Products/Details/5` → `id = 5` |
| Query string | `?q=pen&page=2` → `q`, `page` |

- A **missing** value leaves the parameter at its default: `null`, `0`, or the default you wrote (`page = 1`). There's no error.
- A value that **can't be converted** (`/Products/Details/abc` for `int id`) also leaves the default, and adds an error to **`ModelState`** (`ModelState.IsValid` is `false`).
- Attributes force a source when you need one: `[FromQuery]`, `[FromRoute]`, `[FromForm]`, `[FromServices]`. In an MVC app you rarely need them.

> **Gotcha:** `/Products/Details` (no id) runs `Details(0)`. Return `NotFound()` when nothing has that id, rather than assuming the id is valid.

## Give a page a custom URL

**Attribute routes** put the URL next to the action, for URLs that don't follow `controller/action/id`:

```csharp
[Route("catalogue")]
public class CatalogueController : Controller
{
    [HttpGet("")]                        // GET /catalogue
    public IActionResult Index() => View();

    [HttpGet("{category}")]              // GET /catalogue/pens
    public IActionResult Category(string category) => View((object)category);

    [HttpGet("{category}/{id:int}")]     // GET /catalogue/pens/5
    public IActionResult Item(string category, int id) => View();
}
```

> **Gotcha:** Once a controller has attribute routes, the conventional route no longer reaches it. `/Catalogue/Index` doesn't run `Index()` here: it matches `{category}` with `category = "Index"`.

You can also add extra **conventional routes**, mapped **before** the default one:

```csharp
// Program.cs
app.MapControllerRoute(
    name: "product",
    pattern: "p/{id:int}",                         // /p/5
    defaults: new { controller = "Products", action = "Details" });

app.MapControllerRoute(name: "default", pattern: "{controller=Home}/{action=Index}/{id?}");
```

Routes are tried in the order you map them, and the first match wins. That applies to links you generate too: with this route first, `Url.Action("Details", "Products", new { id = 5 })` produces `/p/5`.

## Only match the right kind of value

A **route constraint** limits what a route value may be. If it doesn't fit, the route **doesn't match** (usually a 404):

| Constraint | Matches |
|---|---|
| `{id:int}` | Whole numbers |
| `{id:guid}` | GUIDs |
| `{slug:alpha}` | Letters only |
| `{page:int:min(1)}` | Numbers from 1 up |
| `{name?}` | Optional |
| `{*path}` | The rest of the URL (catch-all) |

Constraints are for **telling routes apart**, not validation: check values in the action, or with [Forms & Validation](/notes/dotnet-mvc/forms-and-validation).

## Return something other than a page

An action returns an `IActionResult` (or `Task<IActionResult>` when it's `async`). The `Controller` base class has a helper for each:

| Helper | Response |
|---|---|
| `View()` / `View(model)` | 200 with a rendered Razor view |
| `View("Other", model)` | A different view by name |
| `PartialView("_Row", model)` | A partial view without the layout |
| `RedirectToAction("Details", new { id })` | 302 redirect to another action |
| `Redirect(url)` / `LocalRedirect(url)` | 302 to a URL (`LocalRedirect` refuses other sites) |
| `NotFound()` | 404 |
| `BadRequest()` | 400 |
| `Forbid()` / `Challenge()` | 403 / ask the user to sign in |
| `Content("text")` | Plain text |
| `Json(obj)` | JSON (for a small bit of JavaScript on a page) |
| `File(stream, "application/pdf", "invoice.pdf")` | A download |
| `StatusCode(503)` | Any status code |

## Send the browser to another page

After a form post, or when a page has moved, **redirect**:

```csharp
return RedirectToAction(nameof(Index));                          // same controller
return RedirectToAction(nameof(Details), new { id = product.Id }); // with a route value
return RedirectToAction("Index", "Home");                          // another controller
return LocalRedirect(returnUrl);                                    // a URL, but only within this site
```

`nameof(Index)` instead of `"Index"` means a typo or rename is caught when you build.

## Build URLs in code

Don't type URLs by hand: build them from controller and action names, so they stay right if the routes change.

```csharp
string url = Url.Action("Details", "Products", new { id = 5 })!;   // "/Products/Details/5"
string abs = Url.Action("Details", "Products", new { id = 5 }, Request.Scheme)!;   // "https://…/Products/Details/5"
```

In views, the link **tag helpers** do the same job: `<a asp-action="Details" asp-route-id="5">` ([Razor Views](/notes/dotnet-mvc/razor-views#link-to-another-page)).

## Group a section of the site

Big apps can split into **areas**, each with its own `Controllers` and `Views` folders, such as `Areas/Admin/`:

```csharp
// Areas/Admin/Controllers/UsersController.cs
[Area("Admin")]
public class UsersController : Controller
{
    public IActionResult Index() => View();   // Areas/Admin/Views/Users/Index.cshtml, URL /Admin/Users
}

// Program.cs, before the default route
app.MapControllerRoute(name: "areas", pattern: "{area:exists}/{controller=Home}/{action=Index}/{id?}");
```

Link into an area with `asp-area="Admin"`. Small apps don't need areas; [feature folders](/notes/dotnet-mvc/folder-structure) are often enough.

## How it works

### Conventional routing

The template maps one **route pattern** for the whole app:

```csharp
app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}");
```

- `{controller}` and `{action}` pick the class and method; `=Home` and `=Index` are **defaults** when that part of the URL is missing.
- `{id?}` is an **optional** value passed to a parameter called `id`.
- Matching is **case-insensitive**: `/products/details/5` works too.

| URL | Runs |
|---|---|
| `/` | `HomeController.Index()` |
| `/Products` | `ProductsController.Index()` |
| `/Products/Details/5` | `ProductsController.Details(5)` |
| `/Products/Details` | `ProductsController.Details(0)`: `id` is missing, so the `int` gets its default |

### GET and POST

Actions answer **every** HTTP method unless you say otherwise. Mark form-handling actions with `[HttpPost]`, so two actions can share a name and URL: one shows the form, the other receives it ([Forms & Validation](/notes/dotnet-mvc/forms-and-validation)).

### How `View()` finds the view

Inside `ProductsController.Details`, `return View(product)` looks for, in order:

1. `Views/Products/Details.cshtml`
2. `Views/Shared/Details.cshtml`

`View("Summary")` looks for `Summary.cshtml` in the same two places. In an area, `Areas/<Area>/Views/…` is searched first.

### Controllers for pages and for APIs

Page controllers inherit **`Controller`**; JSON API controllers inherit **`ControllerBase`**, which has no view support. An MVC site can have both. See [.NET API](/notes/dotnet-api/endpoints-and-routing).

## Quick recap

- A page = a public action on a `…Controller : Controller` class + `Views/<Controller>/<Action>.cshtml`; a new controller per request.
- `View(model)` + `@model` for data (a view model); `ViewData["Title"]` for small extras.
- Model binding fills parameters by name from the route, query string and form; missing values keep defaults; conversion failures set `ModelState.IsValid` to `false`.
- Conventional route `{controller=Home}/{action=Index}/{id?}`; attribute routes `[Route]`/`[HttpGet("…")]` for custom URLs (and then the conventional route stops reaching that controller).
- Constraints like `{id:int}` decide matching, not validation.
- `RedirectToAction(nameof(…))`, `NotFound()`, `LocalRedirect`; build URLs with `Url.Action` or tag helpers; areas for big sections.
