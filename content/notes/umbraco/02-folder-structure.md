# Folder Structure

> **Remember:** Umbraco decides where **views** go: templates are `Views/<documentTypeAlias>.cshtml`, partials go in `Views/Partials/`, and block views in `Views/Partials/blocklist/Components/`. Your **C# code** is up to you: start with folders by type (`Controllers/`, `Models/`, `Services/`, `Composers/`, `NotificationHandlers/`, `Data/`), and move to feature folders as the site grows. Backoffice extensions go in `App_Plugins/`, schema files from uSync in `uSync/`, and tests in a separate project.

## Cheat sheet

| I want to add… | Put it in… | Explained in |
|---|---|---|
| A new kind of page | A document type (backoffice), then its template `Views/<alias>.cshtml` | [Content Modelling](/notes/umbraco/content-modelling) |
| The header and footer every page shares | The layout, `Views/master.cshtml` | [Templates & Partials](/notes/umbraco/templates-and-partials) |
| A piece of UI used on several pages | A partial view in `Views/Partials/` | [Templates & Partials](/notes/umbraco/templates-and-partials) |
| A block editors can add to a page | An element type, plus `Views/Partials/blocklist/Components/<alias>.cshtml` | [Block Lists & Grids](/notes/umbraco/block-lists-and-grids) |
| A form | A model in `Models/`, a surface controller in `Controllers/`, a form partial in `Views/Partials/` | [Forms & Validation](/notes/umbraco/forms-and-validation) |
| Extra data or logic before a page renders | A render controller in `Controllers/` and a view model in `Models/` | [Route Hijacking & Custom Controllers](/notes/umbraco/route-hijacking-and-custom-controllers) |
| Business rules | A service (interface + class) in `Services/` | [Composers, Services & Notifications](/notes/umbraco/composers-services-and-notifications) |
| Registering services and handlers | A composer in `Composers/` | [Composers, Services & Notifications](/notes/umbraco/composers-services-and-notifications) |
| Code that runs when content is saved or published | A handler in `NotificationHandlers/` | [Composers, Services & Notifications](/notes/umbraco/composers-services-and-notifications) |
| Database code for your own tables | `Data/`: the `DbContext`, entities and `Migrations/` | [Custom Database Tables](/notes/umbraco/custom-database-tables) |
| A JSON endpoint | An API controller in `Controllers/Api/` | [Querying Content](/notes/umbraco/querying-content) |
| A helper property on a generated model | A `partial` class next to the generated file in `umbraco/models/` | [Models Builder](/notes/umbraco/models-builder) |
| CSS, JavaScript and design images | `wwwroot/css/`, `wwwroot/js/`, `wwwroot/images/` | [Caching & Performance](/notes/umbraco/caching-and-performance) |
| Photos and documents for pages | The **Media** section (stored in `wwwroot/media/` or cloud storage, not Git) | [Content, Media & Publishing](/notes/umbraco/content-media-and-publishing) |
| A dashboard or custom property editor in the backoffice | `App_Plugins/<YourPackage>/` | [Extending the Backoffice](/notes/umbraco/extending-the-backoffice) |
| A setting | `appsettings.json` (or `appsettings.{Environment}.json`); secrets in User Secrets or the host | [Configuration & Environments](/notes/umbraco/configuration-and-environments) |
| Fixed text in templates ("Read more") | Dictionary items in the Translation section | [Multilingual Sites](/notes/umbraco/multilingual-sites) |
| Tests | A separate `Northwind.Web.Tests` project | [Writing Unit Tests](/notes/testing/writing-unit-tests) |

> **Gotcha:** Umbraco finds templates and block views **by name and folder**. A template must be `Views/<alias>.cshtml` and a block view `Views/Partials/blocklist/Components/<elementTypeAlias>.cshtml`. Move or rename one and the page fails, so leave views where Umbraco expects them.

## What the template creates

`dotnet new umbraco -n Northwind.Web` (see [Getting Started](/notes/umbraco/getting-started)) gives you a small project. The first run adds the `umbraco/` folder:

```text
Northwind.Web/
  Northwind.Web.csproj            project file: target framework, Umbraco packages
  Program.cs                      adds Umbraco to the ASP.NET Core app
  appsettings.json                settings for every environment ("Umbraco:CMS")
  appsettings.Development.json    your machine: SQLite connection string, debug settings
  Properties/launchSettings.json  local URLs (the backoffice needs the https one)
  .gitignore                      already ignores the database, logs, TEMP and media
  Views/
    _ViewImports.cshtml           shared @using lines and tag helpers for every view
    Partials/
      blocklist/default.cshtml    renders a Block List (one partial per block type)
      blockgrid/                  renders a Block Grid: default, items, areas
      singleblock/default.cshtml  renders a single block
  wwwroot/                        static files: favicon now, your CSS and JS later
  umbraco/                        created on first run, mostly not in Git
    Data/                         the SQLite database and TEMP (caches, Examine indexes)
    Logs/                         log files
```

There are no templates, controllers or document types yet: you create document types in the backoffice, and Umbraco writes a template file for each one into `Views/`.

## A realistic small site

The same site a few weeks later: a home page, a blog, meeting rooms with bookings, a contact form, a backoffice dashboard and tests:

```text
Northwind.slnx                        solution: groups the site and its tests
Northwind.Web/
  Program.cs
  appsettings.json
  appsettings.Development.json
  appsettings.Production.json         production settings (secrets come from the host)
  Views/
    _ViewImports.cshtml
    master.cshtml                     the layout: <head>, header, footer, RenderBody()
    home.cshtml                       one template per document type, named after its alias
    blogList.cshtml
    blogPost.cshtml
    roomList.cshtml
    contactPage.cshtml
    Partials/
      navigation.cshtml               pieces used on several pages
      footer.cshtml
      contactForm.cshtml              a form (posts to a surface controller)
      blocklist/
        default.cshtml                from the template: loops over the blocks
        Components/
          textBlock.cshtml            one view per block, named after the element type alias
          quote.cshtml
  Controllers/
    ContactSurfaceController.cs       handles the contact form's post
    RoomListController.cs             route hijacking: prepares data for roomList pages
    Api/
      RoomsApiController.cs           JSON for JavaScript and other apps
  Models/
    ContactFormModel.cs               form fields and validation rules
    RoomListViewModel.cs              view model that extends the generated RoomList
  Services/
    IBookingService.cs                business rules: "no overlapping bookings in a room"
    BookingService.cs
    PostSearch.cs                     a filtered Examine search
  Composers/
    SiteComposer.cs                   registers services and notification handlers
  NotificationHandlers/
    RequireSummaryHandler.cs          runs when content is published (can cancel it)
  Data/
    BookingsDbContext.cs              EF Core DbContext for your own tables
    Booking.cs                        a table row
    Migrations/                       generated by dotnet ef migrations add
  App_Plugins/
    RoomBook/
      umbraco-package.json            registers backoffice extensions
      rooms-dashboard.js              a dashboard (a web component)
  wwwroot/
    css/site.css                      the site's design
    js/site.js
    media/                            files editors upload (not in Git)
  umbraco/
    models/                           generated models (SourceCodeAuto): commit them
      BlogPost.generated.cs           rewritten by Models Builder, never edit
      BlogPost.cs                     your own partial class additions
    Data/, Logs/                      database, caches and logs (not in Git)
  uSync/                              document types, data types, templates… as files
Northwind.Web.Tests/
  Northwind.Web.Tests.csproj          xUnit test project that references the site
  Services/BookingServiceTests.cs     mirrors the site's folders
```

## Things in the database, not in folders

Some of the site lives in the database rather than in files, which surprises developers new to a CMS:

| Thing | Lives in | How it gets into Git |
|---|---|---|
| Document types, data types, languages, dictionary items | The database | **uSync** writes them to `uSync/` whenever you save them |
| Templates | Both: a file in `Views/` and a database record | The file is committed; uSync handles the record |
| Content and media items | The database (media files on disk or in cloud storage) | Not in Git: editors create them in production |

[Build & Deploy](/notes/umbraco/build-and-deploy) explains why schema moves up through Git and content moves down from production.

## Type folders or feature folders?

**Type folders** group files by what they are (`Controllers/`, `Services/`, `Composers/`). They match Umbraco's documentation and most tutorials, and they're the easiest to start with.

**Feature folders** group the C# for one feature together, with a composer per feature:

```text
Features/
  Bookings/
    BookingsComposer.cs           registers everything below
    BookingService.cs
    BookingSurfaceController.cs
    BookingFormModel.cs
    BookingsDbContext.cs
  Search/
    SearchComposer.cs
    PostSearch.cs
```

Umbraco finds composers, surface controllers and render controllers by their type and name, not their folder, so this works without any set-up. **Views stay in `Views/`** either way, because Umbraco looks for them there.

These notes use type folders for a small site, and recommend **feature folders for the C# once the site has several features** (bookings, search, members): everything you need to change for one feature is then in one place, and each feature's composer registers only its own services.

## Naming conventions

| Thing | Convention | Example |
|---|---|---|
| Document type and property aliases | camelCase | `blogPost`, `publishDate` |
| Template | The document type's alias | `Views/blogPost.cshtml` |
| Partial view | camelCase, describing what it shows | `Views/Partials/navigation.cshtml` |
| Block view | The element type's alias | `blocklist/Components/textBlock.cshtml` |
| Generated model | PascalCase of the alias | `BlogPost` |
| Render controller (route hijacking) | PascalCase alias + `Controller` | `RoomListController` |
| Surface controller | Ends in `SurfaceController` | `ContactSurfaceController` |
| Composer | Ends in `Composer` | `SiteComposer`, `BookingsComposer` |
| Notification handler | What it does + `Handler` | `RequireSummaryHandler` |
| Services | Interface `I…` + class | `IBookingService`, `BookingService` |
| Custom tables | A project prefix | `roomBookBooking` |
| Backoffice extension aliases | Package name first | `RoomBook.Dashboard.Rooms` |
| Dictionary keys | Area, then name | `Blog.ReadMore` |
| Namespaces | Project, then folder | `Northwind.Web.Services` |

> **Tip:** decide on aliases carefully when you create a document type. Templates, block views, generated models and controllers are all named after the alias, so renaming one later means renaming files and classes too.

## Quick recap

- The template gives you `Program.cs`, settings, `Views/` with the block renderers, `wwwroot/` and (after the first run) `umbraco/`.
- Templates are `Views/<alias>.cshtml`, partials `Views/Partials/`, block views `Views/Partials/blocklist/Components/<alias>.cshtml`: leave them where Umbraco looks.
- C# goes in `Controllers/`, `Models/`, `Services/`, `Composers/`, `NotificationHandlers/` and `Data/`; move to feature folders as the site grows.
- Backoffice extensions go in `App_Plugins/`; uSync keeps document types in `uSync/`; generated models in `umbraco/models/` are committed.
- The database, logs, TEMP and `wwwroot/media/` stay out of Git; tests live in a separate project.
