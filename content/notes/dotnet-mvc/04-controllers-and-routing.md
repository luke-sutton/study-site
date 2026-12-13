# Controllers & Routing

> **Remember:** A **controller** is a class whose name ends in `Controller` and that inherits **`Controller`**; each public method is an **action**. **Routing** maps a URL to an action, either by the **conventional route** `{controller=Home}/{action=Index}/{id?}` or by **attribute routes** like `[Route("catalogue")]`. **Model binding** fills the action's parameters from the route, query string and form, and the action returns an **`IActionResult`**: usually `View(model)`, `RedirectToAction(...)` or `NotFound()`.

## A controller

```csharp
public class ProductsController(IProductService products) : Controller
{
    // GET /Products
    public async Task<IActionResult> Index()
    {
        var list = await products.GetAllAsync();
        return View(list);                       // Views/Products/Index.cshtml
    }

    // GET /Products/Details/5
    public async Task<IActionResult> Details(int id)
    {
        var product = await products.GetAsync(id);
        if (product is null) return NotFound();  // 404
        return View(product);                    // Views/Products/Details.cshtml
    }
}
```

The rules MVC uses to find controllers and actions:

- The class is **public**, its name ends in **`Controller`**, and it inherits **`Controller`** (which adds `View()` and other helpers for pages).
- Every **public method** is an action. The URL uses the name **without** "Controller": `ProductsController` → `/Products`.
- A public method that shouldn't be an action gets `[NonAction]`, or better, is made `private`.
- A new controller instance is created **for every request**, so don't keep data in its fields between requests.

> **Note:** Controllers for JSON APIs inherit `ControllerBase` instead, which has no view support. See [.NET API](/notes/dotnet-api/controller-apis).

## Conventional routing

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

You can add more conventional routes **before** the default one, for friendlier URLs:

```csharp
app.MapControllerRoute(
    name: "product",
    pattern: "p/{id:int}",                         // /p/5
    defaults: new { controller = "Products", action = "Details" });
```

Routes are tried **in the order you map them**, and the first match wins. That also applies to links you generate: with this route first, `Url.Action("Details", "Products", new { id = 5 })` produces `/p/5`.

## Attribute routing

Attributes put the route **next to the action**, which suits URLs that don't follow the `controller/action/id` shape:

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

### Route constraints

A **constraint** limits what a route value may be. If it doesn't fit, the route **doesn't match** at all (usually a 404):

| Constraint | Matches |
|---|---|
| `{id:int}` | Whole numbers |
| `{id:guid}` | GUIDs |
| `{slug:alpha}` | Letters only |
| `{page:int:min(1)}` | Numbers from 1 up |
| `{name?}` | Optional |
| `{*path}` | The rest of the URL (catch-all) |

Constraints are for **telling routes apart**, not for validation: check values properly in the action or with validation ([Forms & Validation](/notes/dotnet-mvc/forms-and-validation)).

### GET and POST

Actions answer **every** HTTP method unless you say otherwise. Mark form-handling actions with `[HttpPost]`, so two actions can share a name and URL:

```csharp
// GET /Products/Create: show the empty form
public IActionResult Create() => View();

// POST /Products/Create: handle the submitted form
[HttpPost]
[ValidateAntiForgeryToken]
public IActionResult Create(ProductFormModel form) { /* … */ }
```

The full form pattern is on [Forms & Validation](/notes/dotnet-mvc/forms-and-validation).

## Model binding: filling the parameters

MVC fills action parameters by name from the request:

| Source | Example |
|---|---|
| Form fields (POST) | `<input name="Price">` → `Price` |
| Route values | `/Products/Details/5` → `id = 5` |
| Query string | `?q=pen&page=2` → `q`, `page` |

```csharp
// GET /Products/Search?q=pen&page=2
public IActionResult Search(string? q, int page = 1) { /* … */ }
```

- A missing value leaves the parameter at its **default**: `null`, `0`, or the default you wrote (`page = 1`).
- A value that **can't be converted** (`/Products/Details/abc` for `int id`) also leaves the default, and records an error in **`ModelState`** (`ModelState.IsValid` is `false`).
- Complex types such as `ProductFormModel` are filled property by property, which is how forms work.

> **Tip:** Attributes force a source when you need to: `[FromQuery]`, `[FromRoute]`, `[FromForm]`, `[FromServices]`. In an MVC app you rarely need them.

## Action results

An action returns an `IActionResult` (or `Task<IActionResult>` when it's `async`). The `Controller` base class has a helper for each common result:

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

## How `View()` finds the view

Inside `ProductsController.Details`, `return View(product)` looks for, in order:

1. `Views/Products/Details.cshtml`
2. `Views/Shared/Details.cshtml`

If neither exists you get `InvalidOperationException: The view 'Details' was not found`, followed by the locations it searched. `View("Summary")` looks for `Summary.cshtml` in the same two places.

## Passing data to the view

| Way | Typed? | Use for |
|---|---|---|
| **The model**: `View(product)` | Yes: `@model Product` in the view | The main data. Always prefer this |
| `ViewData["Title"] = "Products"` | No (a dictionary of `object`) | Small extras, such as the page title the layout shows |
| `ViewBag.Title = "Products"` | No (`dynamic` wrapper over `ViewData`) | Same as `ViewData`, different syntax |
| `TempData["Message"]` | No | A message that survives **one redirect** (see [Forms & Validation](/notes/dotnet-mvc/forms-and-validation)) |

### View models

A **view model** is a class shaped for one view: exactly the data that page shows, already formatted or combined.

```csharp
public record ProductSummary(int Id, string Name, decimal Price, string Category);

public async Task<IActionResult> Index()
{
    List<ProductSummary> list = await products.GetAllAsync();
    return View(list);
}
```

It keeps database classes (entities) out of views, stops the view triggering extra database queries, and makes the view easy to read.

> **Tip:** Keep controllers **thin**: receive the request, call a service, choose a result. Business rules and database code belong in services ([Entity Framework Core](/notes/dotnet-mvc/entity-framework-core)), where they're easier to reuse and test.

## Generating URLs

Don't type URLs by hand: build them from the controller and action names, so they stay right if the routes change.

```csharp
string url = Url.Action("Details", "Products", new { id = 5 })!;   // "/Products/Details/5" with the default route
return RedirectToAction(nameof(Details), new { id = 5 });          // nameof catches typos at compile time
```

In views, tag helpers do the same job: `<a asp-action="Details" asp-route-id="5">` ([Razor Views](/notes/dotnet-mvc/razor-views)).

## Areas

Big apps can split into **areas**, each with its own `Controllers` and `Views` folders, e.g. `Areas/Admin/`. Mark the controller `[Area("Admin")]` and add a route with `{area:exists}/{controller=Home}/{action=Index}/{id?}`. Small apps don't need them.

## Quick recap

- Controllers: public classes ending in `Controller`, inheriting `Controller`; public methods are actions; a new instance per request.
- Conventional route `{controller=Home}/{action=Index}/{id?}`; attribute routes with `[Route]` and `[HttpGet("...")]`.
- Constraints like `{id:int}` decide whether a route matches; they aren't validation.
- Model binding fills parameters from the form, route and query string; failures leave defaults and set `ModelState.IsValid` to `false`.
- Return `View(model)`, `RedirectToAction`, `NotFound()`…; views are found in `Views/<Controller>/` then `Views/Shared/`.
- Pass a typed model (a view model); `ViewData`/`ViewBag` for small extras; build URLs with `Url.Action`/`nameof`.
