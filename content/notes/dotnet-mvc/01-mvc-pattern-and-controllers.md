# The MVC Pattern & Controllers

> **Remember:** **Model** = data & rules, **View** = HTML the user sees, **Controller** = receives the request, talks to the model, picks a view.

## The request flow

```text
Browser → Routing → Controller action → (Model / services) → View (Razor) → HTML → Browser
```

1. Routing matches the URL to a controller + action.
2. Model binding fills the action's parameters.
3. The action calls services, builds a **view model**.
4. It returns a `ViewResult`; Razor renders HTML.

## Setup

```csharp
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllersWithViews();

var app = builder.Build();
app.UseStaticFiles();          // serve wwwroot/ (css, js, images)
app.UseRouting();
app.UseAuthorization();

app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}");

app.Run();
```

The default route means `/Products/Details/5` → `ProductsController.Details(5)`, and `/` → `HomeController.Index()`.

## Project structure

```text
Controllers/   HomeController.cs, ProductsController.cs
Models/        Product.cs, ProductViewModel.cs
Views/
  Home/        Index.cshtml
  Products/    Index.cshtml, Details.cshtml, Edit.cshtml
  Shared/      _Layout.cshtml, _ValidationScriptsPartial.cshtml, Error.cshtml
  _ViewStart.cshtml      sets the default layout
  _ViewImports.cshtml    shared @using and Tag Helpers
wwwroot/       static files
```

## A controller

```csharp
public class ProductsController(IProductService products) : Controller
{
    // GET /Products
    public async Task<IActionResult> Index()
    {
        var list = await products.GetAllAsync();
        return View(list);                   // Views/Products/Index.cshtml
    }

    // GET /Products/Details/5
    public async Task<IActionResult> Details(int id)
    {
        var p = await products.GetAsync(id);
        if (p is null) return NotFound();
        return View(p);
    }

    // GET /Products/Create — show the empty form
    public IActionResult Create() => View();

    // POST /Products/Create — handle the form
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Create(ProductFormModel model)
    {
        if (!ModelState.IsValid) return View(model);   // re-show form with errors
        await products.CreateAsync(model);
        TempData["Message"] = "Product created";
        return RedirectToAction(nameof(Index));        // Post/Redirect/Get
    }
}
```

MVC controllers inherit from **`Controller`** (which adds view helpers) rather than `ControllerBase`.

## Action results

| Return | What happens |
|---|---|
| `View()` / `View(model)` | Render a Razor view |
| `PartialView()` | Render a partial without layout |
| `RedirectToAction("Index")` | 302 redirect to another action |
| `Redirect(url)` / `LocalRedirect(url)` | Redirect (Local = safe from open redirects) |
| `Json(obj)` | JSON response |
| `Content("text")` | Plain text |
| `File(bytes, "application/pdf")` | File download |
| `NotFound()`, `BadRequest()`, `Unauthorized()` | Status codes |

## Post/Redirect/Get (PRG)

After a successful POST, **redirect** to a GET page instead of returning a view. Otherwise refreshing the page re-submits the form (double orders!).

## How views are found

`return View()` inside `ProductsController.Details` looks for:

1. `Views/Products/Details.cshtml`
2. `Views/Shared/Details.cshtml`

`return View("Other")` looks for `Other.cshtml` in the same places.

## Passing data to views

| Mechanism | Typed? | Lifetime | Use for |
|---|---|---|---|
| **Model** (`View(model)`) | ✅ | This request | The main data — preferred |
| `ViewData["Key"]` | ❌ (dictionary) | This request | Small extras like page title |
| `ViewBag.Key` | ❌ (dynamic wrapper over ViewData) | This request | Same as ViewData |
| `TempData["Key"]` | ❌ | Until read (survives one redirect) | Flash messages after PRG |

> **Tip:** Use a dedicated **view model** per view instead of passing entities or relying on ViewBag.

## Razor Pages (the sibling)

Razor Pages are a page-focused alternative: each page has a `.cshtml` file and a `PageModel` class with `OnGet`/`OnPost` handlers. Great for form-heavy apps; MVC is better when many views share controller logic.

## Quick recap

- Model, View, Controller — controller coordinates, view renders, model holds data.
- Convention-based routes: `{controller=Home}/{action=Index}/{id?}`.
- `Controller` base class, `View(model)`, `RedirectToAction`.
- PRG pattern; TempData for messages across a redirect.
