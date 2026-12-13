# Getting Started

> **Remember:** **ASP.NET Core MVC** builds websites whose pages are made on the **server**: a **controller** action handles the request and a **Razor view** turns the data into HTML. Install the **.NET 10 SDK**, run `dotnet new mvc -o Shop`, then `dotnet watch`. The default route sends `/Products/Details/5` to `ProductsController.Details(5)`, which shows `Views/Products/Details.cshtml`.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Install .NET | The **.NET 10 SDK** from [dot.net](https://dot.net) (or `brew install --cask dotnet-sdk`, `winget install Microsoft.DotNet.SDK.10`) |
| Create an MVC site | `dotnet new mvc -o Shop` |
| …with user accounts built in | `dotnet new mvc --auth Individual -o Shop` |
| Trust the local HTTPS certificate | `dotnet dev-certs https --trust` (once per machine) |
| Run it | `dotnet run` |
| Run it and reload on save | `dotnet watch` |
| Add a page | An action in a controller + `Views/<Controller>/<Action>.cshtml` ([Pages & Routing](/notes/dotnet-mvc/pages-and-routing)) |
| Add a NuGet package | `dotnet add package Microsoft.EntityFrameworkCore.SqlServer` |
| Keep `bin/` and `obj/` out of Git | `dotnet new gitignore` |
| Group the site and its tests | `dotnet new sln`, then `dotnet sln add Shop Shop.Tests` |

## Install the .NET SDK and an editor

Download the **.NET 10 SDK** (not just the runtime) from [dot.net](https://dot.net), or use a package manager:

```bash
brew install --cask dotnet-sdk          # macOS (Homebrew)
winget install Microsoft.DotNet.SDK.10  # Windows
```

```bash
dotnet --version          # the SDK version, e.g. 10.0.100
dotnet --list-sdks        # every SDK installed
dotnet new list           # project templates you can create
```

| Editor | Notes |
|---|---|
| **Visual Studio** (Windows) | Full IDE; tick the "ASP.NET and web development" workload |
| **JetBrains Rider** (Windows, macOS, Linux) | Full IDE |
| **VS Code** + the **C# Dev Kit** extension | Lightweight; uses the `dotnet` CLI underneath |

## Create a project

```bash
dotnet new mvc -o Shop             # a working MVC site in a Shop folder
cd Shop
dotnet new gitignore               # before your first commit
dotnet dev-certs https --trust     # once per machine: trust the local HTTPS certificate
```

**In an IDE:** in Visual Studio choose **ASP.NET Core Web App (Model-View-Controller)**; in Rider choose **ASP.NET Core Web Application** and the **Web App (Model-View-Controller)** type.

Add `--auth Individual` to get user accounts (sign-up, sign-in, password reset) set up with ASP.NET Core Identity and a SQLite database ([Sign-in & Security](/notes/dotnet-mvc/sign-in-and-security)).

The template creates:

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

The **folder names matter**: MVC finds a class called `ProductsController` in `Controllers/` and its views in `Views/Products/` by convention. [Folder Structure](/notes/dotnet-mvc/folder-structure) shows where everything goes as the app grows.

## Run it

```bash
dotnet run      # builds and starts it; prints the URL, e.g. http://localhost:5050
dotnet watch    # the same, and rebuilds and refreshes the browser when you save
```

Open the URL and you'll see a "Welcome" page with a navigation bar, styled with Bootstrap. Stop it with **Ctrl + C**. In an IDE, press **Run** (or **F5** to debug).

## Make a first page

A page is an **action** (a public method on a controller) plus a **view** with the same name. Add an action to `Controllers/HomeController.cs`:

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

Browse to `/Home/Hello?name=Sam` and you'll see **Hello, Sam!** inside the site's layout. Three things happened by convention:

1. The route turned `/Home/Hello` into `HomeController.Hello`.
2. **Model binding** filled the `name` parameter from the query string `?name=Sam`.
3. `View()` found `Views/Home/Hello.cshtml`, and `_ViewStart.cshtml` wrapped it in `_Layout.cshtml`.

Add a link to it in `Views/Shared/_Layout.cshtml`: `<a asp-controller="Home" asp-action="Hello">Hello</a>`. [Pages & Routing](/notes/dotnet-mvc/pages-and-routing) covers pages properly.

## Add a package

Libraries come from **NuGet**:

```bash
dotnet add package Microsoft.EntityFrameworkCore.SqlServer   # adds a <PackageReference> to the .csproj
dotnet list package --outdated                                # what can be updated
```

Most libraries then need registering in `Program.cs` (`builder.Services.AddDbContext<…>()`…); their docs say how. Keep `Microsoft.AspNetCore.*` and `Microsoft.EntityFrameworkCore.*` packages on the same major version as your .NET.

## Add a test project and a solution

```bash
dotnet new sln -n Shop
dotnet new xunit -o Shop.Tests
dotnet sln add Shop Shop.Tests
dotnet add Shop.Tests reference Shop
dotnet test
```

[Testing](/notes/dotnet-mvc/testing) covers what goes in it.

## How it works

### What is ASP.NET Core MVC?

| Name | What it is |
|---|---|
| **C#** | The programming language (see the [C# notes](/notes/csharp/getting-started)) |
| **.NET** | The free, cross-platform runtime and libraries that run C# on Windows, macOS and Linux |
| **.NET SDK** | The tools for building apps, including the `dotnet` command |
| **ASP.NET Core** | The part of .NET for web apps: web server, routing, security, configuration |
| **Kestrel** | ASP.NET Core's built-in, cross-platform **web server**; `dotnet run` starts your app on it |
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

The browser gets a **complete HTML page** for every request: no JavaScript framework needed, links and forms work as they always have, and search engines see the full content.

> **Note:** ".NET Framework" (with ASP.NET MVC 5) is the old, Windows-only version. These notes are about modern **.NET** (currently .NET 10), which is cross-platform. Even-numbered versions get long-term support (LTS).

### When to choose MVC

| You're building… | Good choice |
|---|---|
| A website with pages and forms: an admin system, an intranet, a shop, a booking site | **MVC** (these notes) |
| The same, but you'd rather have one file per page with its own handler | **Razor Pages** (a close sibling of MVC; same Razor views) |
| A JSON API for a mobile app or a JavaScript front end (Vue, React) | A web API: see [.NET API](/notes/dotnet-api/getting-started) |
| A content-managed website edited by non-developers | A CMS such as [Umbraco](/notes/umbraco/getting-started), which is built on MVC |

### MVC or Razor Pages?

**Razor Pages** is built on the same parts as MVC (routing, model binding, Razor, tag helpers), but it's organised by **page** instead of by controller. Each page is a `.cshtml` file starting with `@page` in a `Pages/` folder, plus a class behind it that inherits from **`PageModel`**, with handlers named after the HTTP verb: `OnGet`, `OnPost`.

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

### How `Program.cs` sets everything up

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

Every ASP.NET Core app has the same shape: **create the builder → register services → build → add middleware → map endpoints → run**. The pieces have their own pages: [Services & Dependency Injection](/notes/dotnet-mvc/services-and-dependency-injection), [Middleware](/notes/dotnet-mvc/middleware), [Pages & Routing](/notes/dotnet-mvc/pages-and-routing).

The **default route** `{controller=Home}/{action=Index}/{id?}` reads the URL in three parts:

| URL | Controller | Action (method) | `id` |
|---|---|---|---|
| `/` | `HomeController` | `Index` | none |
| `/Home/Privacy` | `HomeController` | `Privacy` | none |
| `/Products/Details/5` | `ProductsController` | `Details` | `5` |

## Quick recap

- MVC = **Model** (data and rules), **View** (Razor HTML), **Controller** (handles the request, picks a view). The server sends finished HTML.
- Choose MVC for server-rendered sites with pages and forms; a web API for JSON; **Razor Pages** is the page-based sibling (`PageModel` with `OnGet`/`OnPost`).
- Install the **.NET 10 SDK**; `dotnet new mvc -o Shop` (`--auth Individual` for accounts), `dotnet dev-certs https --trust`, `dotnet watch`.
- A page = an action + `Views/<Controller>/<Action>.cshtml`; the layout is `Views/Shared/_Layout.cshtml`; static files are in `wwwroot/`.
- `Program.cs`: `AddControllersWithViews()`, middleware, `MapControllerRoute` with `{controller=Home}/{action=Index}/{id?}`.
