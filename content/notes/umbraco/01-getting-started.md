# Getting Started

> **Remember:** Umbraco is a free, open-source **content management system (CMS)** built on ASP.NET Core. Developers define the **structure** (document types and templates), and editors manage the **content** in the **backoffice** at `/umbraco`. You create a site with `dotnet new umbraco`, and it's an ordinary .NET project you can extend with C#.

## What Umbraco is

A CMS lets non-developers change a website's content (pages, news, images) without touching code. Umbraco splits the work:

| Who | Does what | Where |
|---|---|---|
| **Developers** | Define document types, write templates and C# code, deploy | Your code editor and Git |
| **Editors** | Create, edit and publish pages and media | The **backoffice** (`/umbraco`) |
| **Visitors** | Read the published pages | The website |

Umbraco is popular for company websites, intranets and content-rich sites, especially in the UK, Denmark and the Netherlands. Because it's ASP.NET Core underneath, everything you know about .NET (dependency injection, MVC, Razor, configuration) still applies.

## Traditional or headless

| Way of using it | How pages reach the visitor | Good for |
|---|---|---|
| **Traditional** | Umbraco renders HTML with **Razor templates** | Most websites; one project to build and host |
| **Headless** | Umbraco serves content as JSON through the **Delivery API**; a separate front end (Vue, a mobile app) renders it | Several front ends sharing one content source |

You can mix them: render most pages with Razor and expose some content through the Delivery API. This topic covers traditional sites first, then [The Delivery API](/notes/umbraco/the-delivery-api).

## Versions

Umbraco releases a new major version about twice a year. Every few versions is a **long-term support (LTS)** release. **Umbraco 17** is an LTS release on .NET 10, and it's what these notes use.

- **Umbraco 14** replaced the old AngularJS backoffice with a new one built from web components.
- Code written for Umbraco 13 or earlier often needs changes; check the version of any tutorial you follow.

## Creating a project

Install the templates once, then create a site:

```bash
dotnet new install Umbraco.Templates
dotnet new umbraco -n Northwind.Web -r LTS --development-database-type SQLite
cd Northwind.Web
dotnet run
```

- `-r LTS` picks the latest long-term support version.
- `--development-database-type SQLite` uses a file database for development, so you don't need SQL Server on your laptop. Production sites usually use SQL Server.

The first time it runs, Umbraco shows an **install wizard** in the browser where you create the first backoffice user. To skip it (for example in a team or on a build server), add `--friendly-name`, `--email` and `--password` to `dotnet new`, which turns on an **unattended install**.

> **Gotcha:** the backoffice only works over **HTTPS**, even on your laptop. Run the project's `https` launch profile (the default in Visual Studio and Rider), not a plain `http://` address, or sign-in fails with "This server only accepts HTTPS requests".

## The project structure

```text
Northwind.Web/
  Program.cs                 adds Umbraco to the ASP.NET Core app
  appsettings.json           Umbraco settings live under "Umbraco:CMS"
  Views/                     Razor templates (one per page type) and partial views
  wwwroot/                   your CSS, JavaScript and images
  umbraco/
    Data/                    the SQLite database (development)
    Logs/                    log files
    models/                  generated C# models (when Models Builder writes them to disk)
```

[Folder Structure](/notes/umbraco/folder-structure) shows where everything else goes (controllers, services, composers, block views) as the site grows.

`Program.cs` is short. Umbraco adds itself to the normal ASP.NET Core pipeline:

```csharp
WebApplicationBuilder builder = WebApplication.CreateBuilder(args);

builder.CreateUmbracoBuilder()
    .AddBackOffice()
    .AddWebsite()
    .AddDeliveryApi()
    .AddComposers()
    .Build();

WebApplication app = builder.Build();

await app.BootUmbracoAsync();

app.UseUmbraco()
    .WithMiddleware(u =>
    {
        u.UseBackOffice();
        u.UseWebsite();
    })
    .WithEndpoints(u =>
    {
        u.UseBackOfficeEndpoints();
        u.UseWebsiteEndpoints();
    });

await app.RunAsync();
```

## A tour of the backoffice

Sign in at `/umbraco`. Across the top are the **sections**:

| Section | What it's for |
|---|---|
| **Content** | The tree of pages editors create and publish |
| **Media** | Images, PDFs and other files |
| **Settings** | Document types, data types, templates, languages (developers) |
| **Members** | Website visitors who can sign in |
| **Users** | People who can sign in to the backoffice, and their permissions |
| **Packages** | Installed add-ons |
| **Translation** | Dictionary items for text used in templates |

## A first page, end to end

Building any page in Umbraco follows the same four steps:

1. **Settings → Document Types:** create a "Home" document type with a `title` (Textstring) property. Tick "Allow at root" and let Umbraco create a matching template.
2. **Settings → Templates:** edit the `home` template (it's `Views/home.cshtml` on disk).
3. **Content:** create a page from the "Home" type, fill in the title and click **Save and publish**.
4. Visit `/` and you'll see it.

The template is ordinary Razor. `Model` is the current page:

```cshtml
@inherits UmbracoViewPage<Home>
@{
    Layout = "master.cshtml";
}
<h1>@Model.Title</h1>
<p>@Model.IntroText</p>
```

`Home` is a C# class Umbraco generates from the document type, so `Model.Title` is checked by the compiler. [Models Builder](/notes/umbraco/models-builder) explains how.

## Quick recap

- Umbraco is an open-source CMS on ASP.NET Core: developers define structure, editors manage content in the backoffice at `/umbraco`.
- Use it **traditionally** (Razor renders HTML) or **headless** (the Delivery API serves JSON), or both.
- These notes use **Umbraco 17 (LTS)** on .NET 10; code for Umbraco 13 and earlier often differs.
- Create a site with `dotnet new umbraco`; SQLite is fine for development, and the backoffice needs HTTPS.
- A page is a **document type** + a **template** + **content** an editor publishes.
