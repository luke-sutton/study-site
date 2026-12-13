# Models Builder

> **Remember:** **Models Builder** generates a C# class for every document type, media type and member type, so templates use `Model.Title` instead of `Model.Value("title")` and typos become compile errors. The **mode** decides where models live: **InMemoryAuto** (generated at runtime, the template's default), **SourceCodeAuto** / **SourceCodeManual** (written to `umbraco/models`, committed and compiled with your code), or **Nothing** (required in production).

## Cheat sheet

| I want to… | Do this |
|---|---|
| Use typed properties in a template | `@inherits UmbracoViewPage<BlogPost>` then `@Model.Summary` |
| Use the models in C# code (controllers, services) | `"ModelsMode": "SourceCodeAuto"` in `appsettings.Development.json` |
| Regenerate models by hand | **Settings → Models Builder → Generate models** (SourceCodeManual) |
| Check which mode is running | **Settings → Models Builder** |
| Refer to a type's alias in code | `BlogPost.ModelTypeAlias` instead of `"blogPost"` |
| Add a helper property to a model | A `partial class BlogPost` in your own file |
| Catch broken templates at build time | `<RazorCompileOnBuild>true</RazorCompileOnBuild>` (with a source code mode) |
| Run in production | `"ModelsMode": "Nothing"` with the committed models |
| Fix "The type or namespace 'BlogPost' could not be found" | Switch to SourceCodeAuto and request any page, or **Generate models** |

## Use the generated model in a template

Every document type gets a class with the same name as its alias (in PascalCase). Inherit it in the template:

```cshtml
@* Views/blogPost.cshtml *@
@using Umbraco.Cms.Web.Common.PublishedModels
@inherits UmbracoViewPage<BlogPost>

<h1>@Model.Name</h1>
<p>@Model.Summary</p>
@Model.BodyText
```

Models live in the `Umbraco.Cms.Web.Common.PublishedModels` namespace. Add it to `Views/_ViewImports.cshtml` once instead of in every view:

```cshtml
@* Views/_ViewImports.cshtml *@
@using Umbraco.Cms.Web.Common.PublishedModels
```

## Write the models to disk for your C# code

The default mode, **InMemoryAuto**, only creates the models at runtime, so templates can use them but your C# code (controllers, services, notification handlers) can't compile against them. Switch to a source code mode for development:

```json
// appsettings.Development.json
{
  "Umbraco": {
    "CMS": {
      "ModelsBuilder": {
        "ModelsMode": "SourceCodeAuto"
      }
    }
  }
}
```

With **SourceCodeAuto**, change a document type in the backoffice and the files in `umbraco/models/*.generated.cs` update after the next page request. **Commit** them with the change, so the code and the content model always match.

With **SourceCodeManual**, they only change when you ask:

1. Go to the **Settings** section.
2. Select **Models Builder** in the tree.
3. Select **Generate models**.

The same dashboard shows the current mode and whether the models are out of date.

## Refer to a document type's alias in code

Each generated class has its alias as a constant, which avoids typos:

```csharp
var posts = blog.Children().Where(x => x.ContentType.Alias == BlogPost.ModelTypeAlias);
// or simply: blog.Children<BlogPost>()
```

## Add your own helper properties

The classes are `partial`, so add a file next to the generated ones (never edit `*.generated.cs`: regeneration overwrites it):

```csharp
// umbraco/models/BlogPost.cs (or anywhere in the project)
namespace Umbraco.Cms.Web.Common.PublishedModels;

public partial class BlogPost
{
    public bool IsRecent => PublishDate > DateTime.UtcNow.AddDays(-30);

    public string ReadingTime =>
        $"{Math.Max(1, (BodyText?.ToHtmlString()?.Split(' ').Length ?? 0) / 200)} min read";
}
```

```cshtml
@if (Model.IsRecent) { <span class="badge">New</span> }
<p>@Model.ReadingTime</p>
```

Keep these to small, display-related helpers. Business logic belongs in services ([Composers, Services & Notifications](/notes/umbraco/composers-services-and-notifications)). This needs a source code mode, because the generated half must exist when your half compiles.

## Catch broken templates when you build

With a source code mode, compile the views when you build, so a template that uses a renamed or deleted property fails the build instead of the live page:

```xml
<!-- Northwind.Web.csproj -->
<PropertyGroup>
  <RazorCompileOnBuild>true</RazorCompileOnBuild>
  <RazorCompileOnPublish>true</RazorCompileOnPublish>
</PropertyGroup>
```

> **Note:** InMemoryAuto needs `RazorCompileOnBuild` turned **off** (views are compiled at runtime against the in-memory models) and the `Umbraco.Cms.DevelopmentMode.Backoffice` package; the template sets this up, with a comment in the `.csproj`. Turn it back on when you switch to a source code mode.

## Run in production

1. Commit the generated models (from SourceCodeAuto or SourceCodeManual).
2. In `appsettings.Production.json`, set `"ModelsMode": "Nothing"`, so nothing is generated on the server.
3. Build in **Release**. The committed models are compiled into the app.

In **production runtime mode** (`Umbraco:CMS:Runtime:Mode` set to `Production`), Umbraco refuses to start unless the app was built in Release, `Umbraco:CMS:WebRouting:UmbracoApplicationUrl` is set, and `ModelsMode` is `Nothing` ([Configuration & Environments](/notes/umbraco/configuration-and-environments)).

## How it works

### What it generates

For the Blog Post document type, Models Builder writes a class like this (trimmed):

```csharp
namespace Umbraco.Cms.Web.Common.PublishedModels
{
    public partial class BlogPost : PublishedContentModel
    {
        public new const string ModelTypeAlias = "blogPost";

        public virtual IHtmlEncodedString BodyText => this.Value<IHtmlEncodedString>(_publishedValueFallback, "bodyText");
        public virtual DateTime PublishDate => this.Value<DateTime>(_publishedValueFallback, "publishDate");
        public virtual string Summary => this.Value<string>(_publishedValueFallback, "summary");
        public virtual IEnumerable<string> Tags => this.Value<IEnumerable<string>>(_publishedValueFallback, "tags");
        public virtual MediaWithCrops MainImage => this.Value<MediaWithCrops>(_publishedValueFallback, "mainImage");
    }
}
```

- Each property's C# type comes from its property editor: rich text is `IHtmlEncodedString`, a date is `DateTime`, tags are `IEnumerable<string>`, an image picker is `MediaWithCrops`.
- A composition becomes an interface (`ISeo`), which every type using it implements.
- Under the hood each property still calls `Value<T>("alias")`: the class just gives it a name and a type.

### The modes

| Mode | Where models live | Use it when |
|---|---|---|
| **InMemoryAuto** (template default) | Generated in memory when document types change; templates compiled at runtime | Quick prototypes; backoffice changes appear instantly |
| **SourceCodeAuto** | Written to `umbraco/models/*.generated.cs` whenever a document type changes | Development, when your C# code also uses the models |
| **SourceCodeManual** | Written to disk only when you select **Generate models** | When you want control over when files change |
| **Nothing** | Not generated at all; you compile the models you committed | Production |

## Quick recap

- Models Builder generates a `partial` class per document type, with typed properties and a `ModelTypeAlias` constant, in `Umbraco.Cms.Web.Common.PublishedModels`.
- **InMemoryAuto** for prototyping templates; **SourceCodeAuto/Manual** when C# code uses the models (commit `umbraco/models`); **Nothing** in production.
- **Settings → Models Builder → Generate models** regenerates on demand and shows the mode.
- Extend models in your own `partial` files, never in `*.generated.cs`.
- With a source code mode, turn on `RazorCompileOnBuild` so builds catch broken templates.
