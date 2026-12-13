# Interview Questions

> **Remember:** Umbraco interviews cover the **content model** (document types, data types, compositions, element types), **rendering** (templates, Models Builder, blocks), **querying** (published content vs `IContentService`, Examine), **extending** (surface controllers, route hijacking, composers, notifications, custom tables), **members**, **headless** use with the Delivery API, and **deploying** safely between environments.

## The basics

### What is Umbraco?
An open-source CMS built on ASP.NET Core. Developers define the structure (document types, templates, code) and editors manage content in the backoffice at `/umbraco`. → [Getting Started](/notes/umbraco/getting-started)

### What's the difference between a document type and a data type?
A **document type** defines a kind of page: its properties, where it can be created and its templates. A **data type** is a property editor with its settings (such as a textarea limited to 300 characters), used by properties on document types. → [Document Types & Data Types](/notes/umbraco/document-types-and-data-types)

### What are compositions?
Document types whose properties are added to other document types, like interfaces. Common examples are SEO fields or "hide from navigation". They avoid repeating the same properties on every type.

### What is an element type?
A document type flagged as an element: it never becomes a page and is used to define blocks in a Block List or Block Grid. → [Block List & Block Grid](/notes/umbraco/block-list-and-block-grid)

### Users vs members?
**Users** sign in to the backoffice (editors, admins). **Members** are website visitors with accounts. They have separate types, groups and sign-in. → [Members & Protected Content](/notes/umbraco/members-and-protected-content)

### What's the difference between saving and publishing?
Saving stores a draft version; visitors still see the last published version. Publishing makes the current version live. Every save creates a version that can be rolled back. → [Content, Media & Publishing](/notes/umbraco/content-media-and-publishing)

## Rendering

### How does Umbraco decide what to render for a URL?
It finds the content item whose position in the tree matches the URL, then runs a hijacked controller for its document type if one exists, otherwise renders the item's template with the item as the model. → [Razor Templates & Views](/notes/umbraco/razor-templates-and-views)

### What is Models Builder, and which modes would you use?
It generates a typed C# class per document type. Use **SourceCodeAuto** (or Manual) in development so models are files you commit, and **Nothing** in production, where Umbraco's production runtime mode requires it. **InMemoryAuto** suits quick prototypes. → [Models Builder](/notes/umbraco/models-builder)

### How do you render a Block List?
`@await Html.GetBlockListHtmlAsync(Model.MainContent)`, with a partial view per element type in `Views/Partials/blocklist/Components/<alias>.cshtml` inheriting `UmbracoViewPage<BlockListItem<T>>`.

### Where does Umbraco look for templates and block views?
Templates are `Views/<documentTypeAlias>.cshtml`, partials are in `Views/Partials/`, and Block List views are `Views/Partials/blocklist/Components/<elementTypeAlias>.cshtml`. Umbraco finds them by name, so they must stay there; your C# can be organised however you like. → [Folder Structure](/notes/umbraco/folder-structure)

### Why is rich text output without escaping?
Rich text properties return `IHtmlEncodedString`, which Razor treats as HTML. Other values are escaped as usual.

## Querying

### `IPublishedContent` vs `IContentService`?
`IPublishedContent` is the published version from the in-memory cache, fast and safe for rendering. `IContentService` reads and changes the editable versions in the database, including drafts. Use it to create or update content, never to render pages. → [Querying Published Content](/notes/umbraco/querying-published-content)

### Why avoid `Descendants()` from the root?
It walks every page in the branch, which is slow on big sites when done on every request. Navigate from a known parent with `Children()`, or use a search index.

### How do you read content in a plain API controller?
Inject `IPublishedContentQuery`, and call `IUmbracoContextFactory.EnsureUmbracoContext()` first, because Umbraco doesn't create an Umbraco context for non-Umbraco routes.

### Why store content keys rather than ids?
Ids are database integers that differ between environments; keys (`Guid`) stay the same when content and schema move between them.

### How does site search work?
Examine (Lucene) indexes published content in the External index. Use `IPublishedContentQuery.Search(term)` for simple search, or `IExamineManager` to build filtered queries. → [Search with Examine](/notes/umbraco/search-with-examine)

## Extending

### What is a surface controller?
A controller inheriting `SurfaceController` that handles form posts back to an Umbraco page. Forms use `Html.BeginUmbracoForm<T>(action)`; on error return `CurrentUmbracoPage()`, on success `RedirectToCurrentUmbracoPage()`. → [Surface Controllers & Forms](/notes/umbraco/surface-controllers-and-forms)

### What is route hijacking?
Creating a `RenderController` named after a document type alias, so your code runs before that type's template and passes a custom view model with `CurrentTemplate(model)`. → [Route Hijacking & Custom Controllers](/notes/umbraco/route-hijacking-and-custom-controllers)

### What is a composer?
A class implementing `IComposer` that Umbraco finds at start-up, used to register services and notification handlers. → [Composers, Services & Notifications](/notes/umbraco/composers-services-and-notifications)

### How do you stop an editor publishing invalid content?
Handle `ContentPublishingNotification` (or `ContentSavingNotification`) and call `notification.CancelOperation(new EventMessage(...))`. The message shows in the backoffice. Use the property's mandatory and validation settings for simple rules.

### Where should bookings or orders be stored?
In your own database tables (EF Core via `AddUmbracoDbContext`), not as content nodes. Content is for what editors manage; high-volume data as nodes slows the cache and backoffice. → [Custom Database Tables](/notes/umbraco/custom-database-tables)

### How is the backoffice extended in Umbraco 14+?
With extensions registered in `App_Plugins/<Package>/umbraco-package.json`, pointing at web component modules (usually Lit and UUI). AngularJS extensions from Umbraco 13 don't work. → [Extending the Backoffice](/notes/umbraco/extending-the-backoffice)

## Members, headless and multilingual

### How do you protect pages for members?
Use **Public access** on the page in the backoffice (member groups, login page, error page), and `[UmbracoMemberAuthorize]` on your own controllers.

### What is the Delivery API?
A read-only JSON API for published content, for headless front ends. Query `/umbraco/delivery/api/v2/content`, fetch one page with `/content/item/{path}`, and secure it with an API key and allowed content types. → [The Delivery API](/notes/umbraco/the-delivery-api)

### How do variants work?
Languages are added in Settings, and document types and properties marked **Vary by culture** get a value per language. Culture and Hostnames maps languages to URLs; templates use the current culture automatically. → [Multilingual Sites](/notes/umbraco/multilingual-sites)

### What are dictionary items for?
Translating fixed text used in templates ("Read more", footer text), read with `Umbraco.GetDictionaryValue("Key")`.

## Deployment and performance

### How do you move document types between environments?
With a sync tool (uSync, or Umbraco Deploy) that writes them to files in Git, so schema moves up with the code. Content is created in production and copied down. → [Deployment & Environments](/notes/umbraco/deployment-and-environments)

### What does production runtime mode require?
A Release build, `UmbracoApplicationUrl` set, and Models Builder mode `Nothing`; Umbraco refuses to start otherwise.

### Where should media go on cloud hosting?
In blob storage (for example `Umbraco.StorageProviders.AzureBlob`) behind a CDN, because app servers' disks may be temporary or not shared.

### How would you speed up a slow Umbraco site?
Check for `IContentService` or `Descendants()` on the front end, cache shared partials, resize images with crops, paginate lists, move slow work out of notification handlers, and measure before and after. → [Performance, Caching & Security](/notes/umbraco/performance-caching-and-security)

### How do you keep an Umbraco site secure?
Apply patches promptly, give backoffice users least privilege with two-factor authentication, restrict upload types, use HTTPS and security headers, and protect the Delivery API and your own endpoints.

## Quick recap

- Content model: document types, data types, compositions, element types; users vs members; save vs publish.
- Rendering: templates by alias, Models Builder modes, blocks, `IHtmlEncodedString`.
- Querying: published content vs `IContentService`, `EnsureUmbracoContext`, keys over ids, Examine.
- Extending: surface controllers, route hijacking, composers, notifications, custom tables, web component extensions.
- Members and Public access; the Delivery API; variants and dictionary items.
- Deployment: uSync/Deploy, production mode, blob storage; performance and security habits.
