# Getting Started

> **Remember:** Umbraco is a free, open-source **CMS** built on ASP.NET Core. Developers define the **structure** (document types and templates); editors manage the **content** in the **backoffice** at `/umbraco`. Install the templates, create a site with `dotnet new umbraco -r LTS`, run it over **HTTPS**, and build every page from a **document type**, a **template** and **content** an editor publishes. These notes use **Umbraco 17 (LTS)** on .NET 10.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Install the project templates | `dotnet new install Umbraco.Templates` |
| Create a site | `dotnet new umbraco -n Northwind.Web -r LTS --development-database-type SQLite` |
| …and skip the install wizard | Add `--friendly-name "Admin" --email admin@example.com --password "…"` |
| Run it | `dotnet run --launch-profile https` (or **Run** in the IDE) |
| Sign in to the backoffice | `https://localhost:<port>/umbraco` |
| Make a first page | Document type with template → edit the template → create content → **Save and publish** |
| Add a package | `dotnet add package uSync` (browse the **Umbraco Marketplace** for more) |
| Upgrade to a newer Umbraco | Update the `Umbraco.Cms` package version, build, run: the database upgrades on start |
| Find the logs | **Settings → Log Viewer**, or the files in `umbraco/Logs/` |

## Create a site

Install the templates once, then create a site:

```bash
dotnet new install Umbraco.Templates
dotnet new umbraco -n Northwind.Web -r LTS --development-database-type SQLite
cd Northwind.Web
dotnet new gitignore
```

- `-r LTS` picks the latest long-term support version.
- `--development-database-type SQLite` uses a file database for development, so you don't need SQL Server on your laptop. Production sites usually use SQL Server.

**In an IDE:** Visual Studio and Rider list **Umbraco Project** as a template once `Umbraco.Templates` is installed.

## Run it and sign in

```bash
dotnet run --launch-profile https
```

The first time it runs, Umbraco shows an **install wizard** in the browser where you name the first backoffice user and pick the database. Then sign in at `/umbraco`.

To skip the wizard (in a team, or on a build server), create the site with the user details and it installs itself (an **unattended install**):

```bash
dotnet new umbraco -n Northwind.Web -r LTS --development-database-type SQLite \
  --friendly-name "Admin" --email admin@example.com --password "Choose-a-long-password1"
```

> **Gotcha:** the backoffice only works over **HTTPS**, even on your laptop. Run the `https` launch profile (the default in Visual Studio and Rider), not a plain `http://` address, or sign-in fails with "This server only accepts HTTPS requests". Run `dotnet dev-certs https --trust` once if the browser doesn't trust the local certificate.

## Make a first page, end to end

Every page in Umbraco is built the same way: a **document type**, a **template**, and **content**.

**In the backoffice:**

1. Go to the **Settings** section, hover over **Document Types**, select **…**, then **Create**.
2. Choose **Document Type with Template**, and name it **Home**.
3. On the **Design** view, select **Add group** and name it **Content**.
4. Select **Add property**: name **Title**, then **Select editor → Textstring → Submit**.
5. On the **Structure** view, turn on **Allow at root**.
6. Select **Save**.
7. Go to the **Content** section, hover over **Content**, select **…**, then **Create**, and choose **Home**.
8. Name the page **Home**, fill in **Title**, and select **Save and publish**.

**The template** Umbraco created at `Views/home.cshtml`: open it in **Settings → Templates → Home** or in your IDE, and show the title:

```cshtml
@* Views/home.cshtml *@
@using Umbraco.Cms.Web.Common.PublishedModels
@inherits UmbracoViewPage<Home>
@{
    Layout = null;
}
<!doctype html>
<html lang="en-GB">
<head><title>@Model.Title</title></head>
<body>
    <h1>@Model.Title</h1>
</body>
</html>
```

Visit `/` and you'll see it. `Home` is a C# class Umbraco generates from the document type, so `Model.Title` is checked by the compiler ([Models Builder](/notes/umbraco/models-builder)). The following pages cover each step properly: [Content Modelling](/notes/umbraco/content-modelling), [Templates & Partials](/notes/umbraco/templates-and-partials) and [Content, Media & Publishing](/notes/umbraco/content-media-and-publishing).

## Add a package

Umbraco packages are NuGet packages:

```bash
dotnet add package uSync                    # e.g. sync document types between environments
```

Browse the **Umbraco Marketplace** (marketplace.umbraco.com) for packages, and check each one supports your Umbraco version. Installed packages appear in the **Packages** section.

## Upgrade to a newer version

1. Read the release notes for **breaking changes**, especially across major versions.
2. Change the `Umbraco.Cms` version in the project (and matching versions of Umbraco packages).
3. Build and run. Umbraco notices the database is older and runs its **migrations** on start (in Development it may ask you to confirm in the browser).

> **Tip:** Upgrade one major version at a time on a copy of the site, and test the backoffice and the front end before doing it in production.

## How it works

### What Umbraco is

A CMS lets non-developers change a website's content (pages, news, images) without touching code. Umbraco splits the work:

| Who | Does what | Where |
|---|---|---|
| **Developers** | Define document types, write templates and C# code, deploy | Your code editor and Git |
| **Editors** | Create, edit and publish pages and media | The **backoffice** (`/umbraco`) |
| **Visitors** | Read the published pages | The website |

Umbraco is popular for company websites, intranets and content-rich sites, especially in the UK, Denmark and the Netherlands. Because it's ASP.NET Core underneath, everything you know about .NET (dependency injection, MVC, Razor, configuration) still applies.

### Traditional or headless

| Way of using it | How pages reach the visitor | Good for |
|---|---|---|
| **Traditional** | Umbraco renders HTML with **Razor templates** | Most websites; one project to build and host |
| **Headless** | Umbraco serves content as JSON through the **Delivery API**; a separate front end (Vue, a mobile app) renders it | Several front ends sharing one content source |

You can mix them. This topic covers traditional sites first, then [The Delivery API](/notes/umbraco/the-delivery-api).

### Versions

Umbraco releases a new major version about twice a year. Every few versions is a **long-term support (LTS)** release. **Umbraco 17** is an LTS release on .NET 10, and it's what these notes use.

- **Umbraco 14** replaced the old AngularJS backoffice with a new one built from web components.
- Code written for Umbraco 13 or earlier often needs changes; check the version of any tutorial you follow.

### The backoffice sections

| Section | What it's for |
|---|---|
| **Content** | The tree of pages editors create and publish |
| **Media** | Images, PDFs and other files |
| **Settings** | Document types, data types, templates, partial views, languages, the log viewer (developers) |
| **Members** | Website visitors who can sign in |
| **Users** | People who can sign in to the backoffice, and their permissions |
| **Packages** | Installed add-ons |
| **Translation** | Dictionary items for text used in templates |

### `Program.cs`

Umbraco adds itself to the normal ASP.NET Core pipeline:

```csharp
WebApplicationBuilder builder = WebApplication.CreateBuilder(args);

builder.CreateUmbracoBuilder()
    .AddBackOffice()
    .AddWebsite()
    .AddDeliveryApi()         // only if you use the Delivery API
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

The project's folders are described in [Folder Structure](/notes/umbraco/folder-structure).

## Quick recap

- Umbraco is an open-source CMS on ASP.NET Core: developers define structure, editors manage content in the backoffice at `/umbraco`.
- `dotnet new install Umbraco.Templates`, then `dotnet new umbraco -r LTS --development-database-type SQLite` (add `--friendly-name`, `--email`, `--password` for an unattended install).
- Run the `https` profile: the backoffice needs HTTPS.
- A page = **document type** + **template** + **content** that's **Save and published**.
- Use it **traditionally** (Razor) or **headless** (the Delivery API), or both; these notes use **Umbraco 17 (LTS)**.
- Packages are NuGet packages; upgrading runs database migrations on start.
