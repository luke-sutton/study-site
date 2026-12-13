# Interview Questions

> **Remember:** ASP.NET Core MVC interviews cover the **MVC pattern and request flow**, **routing and model binding**, **Razor views** (layouts, partials, view components, tag helpers), **forms and validation** (view models, `ModelState`, Post/Redirect/Get), **DI lifetimes and middleware**, **configuration and logging**, **EF Core**, **security** (cookies, Identity, CSRF, XSS) and **testing and deployment**. Answer with the *why*, and a short example.

## The basics

### What is MVC, and why use it?
**Model** = data and rules, **View** = the HTML (Razor), **Controller** = handles the request, uses services and picks a view. Separating them keeps each part simple, lets several views share logic, and makes controllers and services testable without a browser. → [Getting Started](/notes/dotnet-mvc/getting-started)

### What happens when a browser requests `/Products/Details/5`?
Kestrel receives it; it passes through the **middleware pipeline** (exception handler, HTTPS redirection, routing, authentication, authorisation); routing matches the default route to `ProductsController.Details`; **model binding** sets `id = 5`; filters run; the action loads the product and returns `View(product)`; Razor renders `Views/Products/Details.cshtml` inside the layout; the HTML goes back out through the middleware.

### MVC or Razor Pages?
Both use Razor and the same features. **Razor Pages** puts each page's handler next to its view (`Edit.cshtml` + a `PageModel` with `OnGet`/`OnPost`), which suits page-focused, form-heavy sites. **MVC** groups related actions in a controller, which suits sites where many views share logic. Identity's built-in pages are Razor Pages, even in an MVC app.

### MVC or a JSON API with a front-end framework?
MVC sends finished HTML: simple, fast first load, good for SEO, works without JavaScript, and one codebase. An API plus Vue or React suits very interactive apps and multiple clients (web and mobile). → [.NET API](/notes/dotnet-api/getting-started)

### How would you structure a growing MVC app?
Keep the conventional folders MVC relies on (`Controllers/`, `Views/<Controller>/`, `Views/Shared/`, `wwwroot/`), add `Models/` for view models, `Services/` for business rules and `Data/` for the `DbContext` and migrations, group by feature inside those folders, use areas for large separate sections, and keep tests in their own project. Controllers stay thin. → [Folder Structure](/notes/dotnet-mvc/folder-structure)

## Dependency injection and middleware

### Explain the DI lifetimes.
**Transient**: a new instance every time. **Scoped**: one per HTTP request (`DbContext`). **Singleton**: one for the whole app, so it must be thread-safe. → [Services & Dependency Injection](/notes/dotnet-mvc/services-and-dependency-injection)

### What is a captive dependency?
A singleton that depends on a scoped (or transient) service keeps it for ever, e.g. one `DbContext` shared by every request. Development's scope validation throws for it. Inject `IServiceScopeFactory` and create a scope instead.

### What is middleware, and why does its order matter?
Components that each handle the request, optionally call `next`, and can act on the response on the way back. They run in the order they're added: the exception handler first (it only catches errors from later middleware), `UseAuthentication` before `UseAuthorization`.

### Middleware or a filter?
Middleware sees **every** request, including static files. **Filters** run only around controller actions and know the action, its arguments and `ModelState`: `[Authorize]`, `[ValidateAntiForgeryToken]`, custom action filters.

## Controllers and routing

### How does routing pick an action?
Either the **conventional** route `{controller=Home}/{action=Index}/{id?}` (controller and action names come from the URL) or **attribute** routes such as `[Route("catalogue")]` with `[HttpGet("{category}")]`. Once a controller uses attribute routes, conventional routes no longer reach it. → [Pages & Routing](/notes/dotnet-mvc/pages-and-routing)

### What is model binding, and what happens when it fails?
MVC fills action parameters by name from form fields, route values and the query string, converting types. If a value can't be converted (`id=abc` for an `int`), the parameter keeps its default and an error is added to `ModelState`, so `ModelState.IsValid` is `false`.

### `Controller` or `ControllerBase`?
`Controller` inherits `ControllerBase` and adds view support: `View()`, `PartialView()`, `ViewData`, `TempData`. MVC apps use `Controller`; JSON APIs use `ControllerBase`.

### `ViewData` vs `ViewBag` vs `TempData` vs the model?
The **model** is strongly typed and preferred. `ViewData` is a dictionary and `ViewBag` a dynamic wrapper over the same data; both last one request. `TempData` survives until it's read, normally across **one redirect**, so it's used for "Saved!" messages.

### How does `View()` find the view?
`Views/<Controller>/<Action>.cshtml`, then `Views/Shared/<Action>.cshtml`. `View("Name")` uses that name instead. If none exists, an exception lists the locations searched.

## Razor views

### How does Razor protect against XSS?
Everything output with `@` is **HTML-encoded**, so `<script>` becomes `&lt;script&gt;`. Only `@Html.Raw` skips encoding, so it must never be used with user input. → [Razor Views](/notes/dotnet-mvc/razor-views)

### What are layouts and sections?
A layout (`_Layout.cshtml`) is the shared shell; each view renders where the layout calls `@RenderBody()`. **Sections** (`@section Scripts { … }` with `@RenderSectionAsync("Scripts", required: false)`) let a view fill named slots. `_ViewStart.cshtml` sets the default layout; `_ViewImports.cshtml` shares `@using` and `@addTagHelper`.

### Partial view or view component?
A **partial view** is reusable markup that uses data passed from the parent view. A **view component** has its own C# class (with DI) and fetches its own data, so it suits independent widgets such as a category menu or basket summary in the layout.

### What are tag helpers?
Server-side code that looks like HTML attributes: `asp-action`/`asp-route-id` generate URLs from your routes, `asp-for` generates `id`, `name`, `type`, `value` and `data-val-*` validation attributes from a model property, and `<form method="post">` gets an anti-forgery token automatically.

## Forms and validation

### Describe the full form flow.
A GET action shows the form. A `[HttpPost]` action with `[ValidateAntiForgeryToken]` receives the view model; if `ModelState.IsValid` is `false` it reloads any lists and returns the same view (errors shown by `asp-validation-for`); otherwise it saves, sets a `TempData` message and redirects. → [Forms & Validation](/notes/dotnet-mvc/forms-and-validation)

### What is Post/Redirect/Get and why use it?
After a successful POST, redirect to a GET page. If the POST returned a view, refreshing the page would submit the form again (a duplicate order).

### What is over-posting and how do you prevent it?
Model binding sets any property whose name matches a posted field, so an attacker can add `IsAdmin=true`. Bind to a **view model** with only the editable fields (best), or use `[Bind]`/`[BindNever]`.

### Is client-side validation enough?
No. It's a convenience for honest users; anyone can disable JavaScript or post with `curl`. The server-side `ModelState.IsValid` check is what protects your data.

### Why make required numeric fields nullable in view models?
An `int` always has a value, so an empty box fails binding with "The value '' is invalid." and shows `0`. `int?` with `[Required]` gives an empty box and your own message.

### How do you validate a rule that compares two fields?
Implement `IValidatableObject.Validate`, or write a custom `ValidationAttribute`. Rules that need the database go in the action or a service and are added with `ModelState.AddModelError`.

## Data

### What is the N+1 problem, and how does it appear in MVC?
Loading a list and then running one extra query per row for related data, often hidden in a view loop like `@order.Customer.Name` with lazy loading. Fix with `Include` or, better for list pages, a projection into a view model. → [Database with EF Core](/notes/dotnet-mvc/database-with-ef-core)

### When do you use `AsNoTracking()`?
For pages that only display data: skipping change tracking is faster and uses less memory. But changes to untracked entities aren't saved, so load tracked entities when editing.

### Why is `DbContext` scoped?
It's a unit of work that tracks changes and isn't thread-safe. One per request keeps requests isolated and ensures it's disposed at the end.

### How do you call a stored procedure safely?
EF Core: `db.Database.SqlQuery<T>($"EXEC dbo.GetOrders @Id = {id}")` or `ExecuteSqlAsync` (interpolated values become parameters). Dapper: `QueryAsync<T>("dbo.GetOrders", new { Id = id }, commandType: CommandType.StoredProcedure)`. Never concatenate user input. → [Stored Procedures](/notes/dotnet-mvc/stored-procedures)

### How do you stop two people overwriting each other's edits?
Optimistic concurrency: a `[Timestamp]` row version posted back in a hidden field; `SaveChanges` throws `DbUpdateConcurrencyException` if the row changed, and you show an error.

## Security

### Authentication vs authorisation?
Authentication establishes **who** the user is (the sign-in cookie); authorisation decides **what** they may do (`[Authorize]`, roles, policies, ownership checks). → [Sign-in & Security](/notes/dotnet-mvc/sign-in-and-security)

### How does cookie authentication work in ASP.NET Core?
After checking the password, `SignInAsync` writes an encrypted, signed cookie containing the user's claims. On each request the authentication middleware decrypts it into `User`. `[Authorize]` redirects anonymous users to the login page with a `ReturnUrl`, and users without permission to Access Denied.

### What does ASP.NET Core Identity give you?
User accounts stored with EF Core, password hashing, lockout, email confirmation, two-factor authentication, external logins, roles, and ready-made Razor Pages for registering, signing in and managing accounts (`dotnet new mvc --auth Individual`).

### How does MVC protect against CSRF?
Tag-helper forms include a hidden anti-forgery token tied to a cookie; `[ValidateAntiForgeryToken]` (or the global `AutoValidateAntiforgeryTokenAttribute`) rejects POSTs without a valid one with 400. `SameSite` cookies add another layer.

### What is an open redirect and how do you avoid it?
Redirecting to a user-supplied `returnUrl` lets a phishing link use your login page to send users to a fake site. Check `Url.IsLocalUrl(returnUrl)` before redirecting (or use `LocalRedirect`, which throws for other sites).

### What is broken access control?
Users reaching data they shouldn't, e.g. changing `/Orders/Details/41` to `/42`. Roles aren't enough; check ownership in the query and return 404 for other people's records.

## Caching, background work and files

### How would you cache in an MVC app?
Data with `IMemoryCache` or `HybridCache` (Redis when there are several servers), whole public pages with `[OutputCache]`, part of a view with the `<cache>` tag helper, and static files with `MapStaticAssets` and `asp-append-version`. Always set an expiry and clear entries when the data changes. → [Caching & Performance](/notes/dotnet-mvc/caching-and-performance)

### Why doesn't output caching cache pages for signed-in users?
By default it skips authenticated requests and responses that set cookies, so one person's page is never served to another.

### How do you do slow work after a form is submitted?
Queue it (a `Channel<T>` read by a `BackgroundService`, or Hangfire / a message queue for work that must survive restarts), redirect straight away with a `TempData` message, and create a DI scope per job inside the worker. → [Background Jobs, Files & Email](/notes/dotnet-mvc/background-jobs-files-and-email)

### How do you handle file uploads safely?
`enctype="multipart/form-data"` and an `IFormFile` property; then limit the size, allow-list extensions, check the file's first bytes, generate the stored name, check permissions, and store it outside `wwwroot` (object storage in production). → [Background Jobs, Files & Email](/notes/dotnet-mvc/background-jobs-files-and-email#accept-a-file-upload)

## Testing and deployment

### How do you test an MVC app?
Unit test services; unit test actions by calling them with faked services and checking the `IActionResult` (`ViewResult`, `RedirectToActionResult`); integration test pages with `WebApplicationFactory<Program>` (HTML, redirects, form posts with the anti-forgery token, a test auth handler); a few Playwright journeys. → [Testing](/notes/dotnet-mvc/testing)

### Why do users get signed out after every deployment?
The Data Protection keys that encrypt the auth cookie were stored inside the old container (or each server has its own). Persist them to shared storage with `AddDataProtection().PersistKeysToFileSystem(...)` or a cloud store. → [Build & Deploy](/notes/dotnet-mvc/build-and-deploy)

### How would you deploy an MVC app?
CI (GitHub Actions) restores, builds, tests and publishes; CD deploys to Azure App Service or a container platform. Configuration and secrets come from environment variables or a vault; migrations run as a pipeline step; Data Protection keys are shared; health checks and OpenTelemetry watch it.

## Quick recap

- MVC pattern and the request flow; MVC vs Razor Pages vs API.
- DI lifetimes and captive dependencies; middleware order; filters.
- Conventional vs attribute routing; model binding and `ModelState`; view lookup; ViewData/ViewBag/TempData.
- Razor encoding, layouts, partials vs view components, tag helpers.
- Form flow, PRG, over-posting, server-side validation, nullable required fields.
- EF Core (N+1, `AsNoTracking`, scoped `DbContext`, concurrency), stored procedures with parameters.
- Cookies and Identity, `[Authorize]`, CSRF, XSS, open redirects, access control.
- Caching choices, background queues, safe uploads, testing layers, Data Protection keys and CI/CD.
