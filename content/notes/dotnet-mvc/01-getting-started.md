# Getting Started

> **Remember:** **ASP.NET Core MVC** builds websites whose pages are made on the **server**: a **controller** handles the request, gets the data, and a **Razor view** turns it into HTML. Install the **.NET SDK**, run `dotnet new mvc`, then `dotnet run` (or `dotnet watch`). The URL `/Products/Details/5` runs the `Details` method of `ProductsController` with `id = 5`.

## What is ASP.NET Core MVC?

| Name | What it is |
|---|---|
| **C#** | The programming language (see the [C# notes](/notes/csharp/getting-started)) |
| **.NET** | The free, cross-platform runtime and libraries that run C# on Windows, macOS and Linux |
| **.NET SDK** | The tools for building apps, including the `dotnet` command |
| **ASP.NET Core** | The part of .NET for web apps: web server, routing, security, configuration |
| **Kestrel** | ASP.NET Core's built-in, cross-platform **web server**. `dotnet run` starts your app on Kestrel; in production it runs on its own or behind IIS or Nginx |
| **MVC** | ASP.NET Core's way of building **server-rendered** websites with Models, Views and Controllers |
| **Razor** | The template language for views: HTML with C# mixed in using `@` |

MVC stands for:

- **Model**: the data and the rules (a `Product`, a price that can't be negative).
- **View**: the HTML the user sees (`Views/Products/Details.cshtml`).
- **Controller**: the class that receives the request, asks for the data and picks a view (`ProductsController`).

```text
Browser ─ GET /Products/Details/5 ─▶ ProductsController.Details(5) ─▶ loads product 5
                                                     │
Browser ◀──────── finished HTML page ◀──── Views/Products/Details.cshtml
```

The browser gets a **complete HTML page** for every request. There's no JavaScript framework needed, links and forms work as they always have, and search engines see the full content.

> **Note:** ".NET Framework" (with ASP.NET MVC 5) is the old, Windows-only version. These notes are about modern **.NET** (currently .NET 10), which is cross-platform. Even-numbered versions get long-term support (LTS).

## When to choose MVC

| You're building… | Good choice |
|---|---|
| A website with pages and forms: an admin system, an intranet, a shop, a booking site | **MVC** (these notes) |
| The same, but you'd rather have one file per page with its own handler | **Razor Pages** (a close sibling of MVC; same Razor views) |
| A JSON API for a mobile app or a JavaScript front end (Vue, React) | A web API: see [.NET API](/notes/dotnet-api/getting-started) |
| A content-managed website edited by non-developers | A CMS such as [Umbraco](/notes/umbraco/getting-started), which is built on MVC |

MVC is a good fit when most of the work is **showing data and handling forms**, when you want pages to work without JavaScript, and when one team owns both the server and the HTML.

### MVC or Razor Pages?

**Razor Pages** is built on the same parts as MVC (routing, model binding, Razor, tag helpers), but it's organised by **page** instead of by controller. Each page is a `.cshtml` file starting with `@page` in a `Pages/` folder, plus a class behind it that inherits from **`PageModel`**. The page's handlers are methods named after the HTTP verb: `OnGet`, `OnPost`.

```csharp
// Pages/Products/Edit.cshtml.cs (the view is Pages/Products/Edit.cshtml, URL /Products/Edit)
public class EditModel : PageModel
{
    [BindProperty]
    public string Name { get; set; } = "";

    public void OnGet(int id) { /* load the product */ }

    public IActionResult OnPost(int id)
    {
        if (!ModelState.IsValid) return Page();   // show the form again
        /* save the product */
        return RedirectToPage("Index");
    }
}
```

| | MVC | Razor Pages |
|---|---|---|
| Request handled by | An action on a **controller** | A handler (`OnGet`, `OnPost`) on the page's **`PageModel`** |
| Files | `Controllers/` and `Views/<Controller>/` | `Pages/`: each page's `.cshtml` next to its `.cshtml.cs` |
| URLs | Routes such as `{controller}/{action}/{id?}` | The file's path under `Pages/` |

You can mix them in one app: ASP.NET Core Identity's ready-made sign-in pages are Razor Pages. These notes use MVC.

## Installing the .NET SDK

Download the **.NET SDK** (not just the runtime) from **dot.net** and run the installer. On a Mac you can also use Homebrew (`brew install --cask dotnet-sdk`); on Windows, `winget install Microsoft.DotNet.SDK.10`.

```bash
dotnet --version          # the SDK version, e.g. 10.0.100
dotnet --list-sdks        # every SDK installed
dotnet new list           # project templates you can create
```

Then choose an editor:

| Editor | Notes |
|---|---|
| **Visual Studio** (Windows) | Full IDE; tick the "ASP.NET and web development" workload |
| **JetBrains Rider** (Windows, macOS, Linux) | Full IDE |
| **VS Code** + the **C# Dev Kit** extension | Lightweight; uses the `dotnet` CLI underneath |

## Creating your first MVC app

```bash
dotnet new mvc -o Shop     # creates a folder called Shop with a working MVC site
cd Shop
dotnet dev-certs https --trust   # once per machine: trust the local HTTPS certificate
dotnet run                 # builds and starts it; prints the URL, e.g. http://localhost:5050
```

Open the URL and you'll see a "Welcome" page with a navigation bar, styled with Bootstrap.

**In an IDE** you do the same with the new project wizard: in Visual Studio choose **ASP.NET Core Web App (Model-View-Controller)**; in Rider choose **ASP.NET Core Web Application** and the **Web App (Model-View-Controller)** type. Press **Run** (or F5) instead of typing `dotnet run`.

> **Tip:** While you work, use `dotnet watch` instead of `dotnet run`. It rebuilds and refreshes the browser when you save a file. Stop either one with **Ctrl + C**.

| Command | Does |
|---|---|
| `dotnet new mvc -o Shop` | New MVC project |
| `dotnet new mvc --auth Individual` | MVC project with user accounts already set up (see [Security & Authentication](/notes/dotnet-mvc/security-and-authentication)) |
| `dotnet run` / `dotnet watch` | Run the app / run and reload on save |
| `dotnet build` | Compile and report errors |
| `dotnet add package <Name>` | Add a NuGet package (library) |
| `dotnet test` | Run tests (see [Testing](/notes/dotnet-mvc/testing)) |

## What's in the project

```text
Shop/
  Shop.csproj                   project file: target framework (net10.0), NuGet packages
  Program.cs                    start-up: services, middleware, routes
  appsettings.json              settings (connection strings, log levels…)
  appsettings.Development.json  settings used only on your machine
  Properties/launchSettings.json  local URLs and environment for dotnet run
  Controllers/
    HomeController.cs           the Home page actions: Index, Privacy, Error
  Models/
    ErrorViewModel.cs           classes that carry data to views
  Views/
    Home/Index.cshtml           the view for HomeController.Index
    Home/Privacy.cshtml
    Shared/_Layout.cshtml       the page "shell" every view sits inside
    Shared/Error.cshtml
    _ViewStart.cshtml           sets the default layout
    _ViewImports.cshtml         shared @using lines and tag helpers
  wwwroot/                      static files served as-is: css/, js/, lib/ (Bootstrap, jQuery)
```

The **folder names matter**. MVC finds things by convention: a class called `ProductsController` in `Controllers/`, and its views in `Views/Products/`. [Folder Structure](/notes/dotnet-mvc/folder-structure) shows where everything goes as the app grows.

## How `Program.cs` sets everything up

This is the file the template creates:

```csharp
var builder = WebApplication.CreateBuilder(args);

// 1. Register services
builder.Services.AddControllersWithViews();

var app = builder.Build();

// 2. Configure the middleware pipeline (order matters)
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");   // friendly error page in production
    app.UseHsts();
}

app.UseHttpsRedirection();
app.UseRouting();

app.UseAuthorization();

app.MapStaticAssets();                        // serves wwwroot/ (CSS, JS, images)

// 3. Map routes to controllers
app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Home}/{action=Index}/{id?}")
    .WithStaticAssets();

app.Run();
```

Every ASP.NET Core app follows the same shape: **create the builder → register services → build → add middleware → map endpoints → run**. Each part has its own page: [Dependency Injection & Middleware](/notes/dotnet-mvc/dependency-injection-and-middleware), [Controllers & Routing](/notes/dotnet-mvc/controllers-and-routing).

The **default route** `{controller=Home}/{action=Index}/{id?}` reads the URL in three parts:

| URL | Controller | Action (method) | `id` |
|---|---|---|---|
| `/` | `HomeController` | `Index` | none |
| `/Home/Privacy` | `HomeController` | `Privacy` | none |
| `/Products/Details/5` | `ProductsController` | `Details` | `5` |

## Your first change: a new page

Add an action to `Controllers/HomeController.cs`:

```csharp
public class HomeController : Controller
{
    // … Index, Privacy, Error …

    // GET /Home/Hello?name=Sam
    public IActionResult Hello(string name = "world")
    {
        ViewData["Name"] = name;
        return View();                   // looks for Views/Home/Hello.cshtml
    }
}
```

Then create `Views/Home/Hello.cshtml`:

```cshtml
@{
    ViewData["Title"] = "Hello";
}

<h1>Hello, @ViewData["Name"]!</h1>
<p>The time on the server is @DateTime.Now.ToShortTimeString().</p>
```

Browse to `/Home/Hello?name=Sam` and you'll see **Hello, Sam!** inside the site's layout, with the navigation bar and footer. Three things happened by convention:

1. The route turned `/Home/Hello` into `HomeController.Hello`.
2. **Model binding** filled the `name` parameter from the query string `?name=Sam`.
3. `View()` found `Views/Home/Hello.cshtml`, and `_ViewStart.cshtml` wrapped it in `_Layout.cshtml`.

> **Tip:** Add a link to it in `Views/Shared/_Layout.cshtml`: `<a asp-controller="Home" asp-action="Hello">Hello</a>`. The `asp-` attributes are **tag helpers** that build the right URL for you ([Razor Views](/notes/dotnet-mvc/razor-views)).

## What comes next

1. [Folder Structure](/notes/dotnet-mvc/folder-structure): where each kind of file goes as the app grows.
2. [Dependency Injection & Middleware](/notes/dotnet-mvc/dependency-injection-and-middleware): how services reach controllers, and the request pipeline.
3. [Controllers & Routing](/notes/dotnet-mvc/controllers-and-routing) and [Razor Views](/notes/dotnet-mvc/razor-views): the C and the V.
4. [Configuration](/notes/dotnet-mvc/configuration-and-environment-variables) and [Logging](/notes/dotnet-mvc/logging).
5. [Forms & Validation](/notes/dotnet-mvc/forms-and-validation), then a real database with [Entity Framework Core](/notes/dotnet-mvc/entity-framework-core).
6. Later: security, caching, background work, files, testing and deployment, then [Common Tasks](/notes/dotnet-mvc/common-tasks), a quick how-to reference for everyday jobs.

## Quick recap

- MVC = **Model** (data and rules), **View** (Razor HTML), **Controller** (handles the request, picks a view). The server sends finished HTML.
- Choose MVC for server-rendered sites with pages and forms; a web API for JSON. **Razor Pages** is the page-based sibling: a `PageModel` class with `OnGet`/`OnPost` per page.
- **Kestrel** is the built-in web server that runs your app.
- Install the **.NET SDK**; `dotnet new mvc -o Shop`, `dotnet run`, `dotnet watch`.
- Controllers live in `Controllers/`, views in `Views/<Controller>/`, the layout in `Views/Shared/_Layout.cshtml`, static files in `wwwroot/`.
- The default route `{controller=Home}/{action=Index}/{id?}` maps `/Products/Details/5` to `ProductsController.Details(5)`.
