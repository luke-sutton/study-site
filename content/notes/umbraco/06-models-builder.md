# Models Builder

> **Remember:** **Models Builder** generates a C# class for every document type, media type and member type, so templates use `Model.Title` instead of `Model.Value("title")` and typos become compile errors. The **mode** decides where models live: **InMemoryAuto** (generated at runtime, the default), **SourceCodeAuto** or **SourceCodeManual** (written to `umbraco/models` and compiled with your code), or **Nothing** (required in production mode).

## What it generates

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
- `ModelTypeAlias` is the document type alias as a constant. Use `BlogPost.ModelTypeAlias` instead of typing `"blogPost"`.
- Classes are `partial`, so you can add your own members in another file.

## The modes

| Mode | Where models live | Use it when |
|---|---|---|
| **InMemoryAuto** (default) | Generated in memory when document types change; templates are compiled at runtime | Quick prototypes; changes in the backoffice appear instantly |
| **SourceCodeAuto** | Written to `umbraco/models/*.generated.cs` whenever a document type changes | Development, when your C# code (controllers, services) also uses the models |
| **SourceCodeManual** | Written to disk only when you click **Generate models** (Settings → Models Builder) | When you want control over when files change |
| **Nothing** | Not generated at all; you compile the models you committed | Production |

Set the mode per environment in `appsettings.Development.json` and `appsettings.Production.json`:

```json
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

> **Note:** in Umbraco 17, InMemoryAuto needs the `Umbraco.Cms.DevelopmentMode.Backoffice` package, which the template adds. It also needs `RazorCompileOnBuild` turned **off** (the template's `.csproj` has a comment about this). With the source code modes, turn it back on so views are checked when you build.

## A typical workflow

1. **Development:** use `SourceCodeAuto`. Change a document type in the backoffice, and the models in `umbraco/models` update after the next page request.
2. **Commit** the generated files with the document type changes, so the code and the content model always match.
3. **Build:** with `RazorCompileOnBuild` on, a template that uses a renamed or deleted property fails the build, not the live site.
4. **Production:** use `Nothing`. The committed models are compiled into the app.

> **Gotcha:** if your C# code (not just templates) uses generated models, InMemoryAuto doesn't work: the models only exist at runtime, so the code can't compile. Switch to a source code mode.

## Adding your own members

Because the classes are `partial`, add a file next to the generated ones (not inside them, because regeneration overwrites `*.generated.cs`):

```csharp
namespace Umbraco.Cms.Web.Common.PublishedModels;

public partial class BlogPost
{
    public bool IsRecent => PublishDate > DateTime.UtcNow.AddDays(-30);

    public string ReadingTime =>
        $"{Math.Max(1, (BodyText?.ToHtmlString()?.Split(' ').Length ?? 0) / 200)} min read";
}
```

Keep these to small, display-related helpers. Business logic belongs in services (see [Composers, Services & Notifications](/notes/umbraco/composers-services-and-notifications)).

## Production mode

Umbraco has a **runtime mode** setting (`Umbraco:CMS:Runtime:Mode`): `BackofficeDevelopment` (the default), `Development` or `Production`. In **Production** mode, Umbraco refuses to start unless:

- the app was built in **Release** configuration,
- `Umbraco:CMS:WebRouting:UmbracoApplicationUrl` is set,
- and `ModelsMode` is `Nothing`.

Production mode is meant for live servers, where code, templates and models arrive only through a deployment from source control, never by editing files on the server.

## Quick recap

- Models Builder generates a `partial` class per document type, with typed properties and a `ModelTypeAlias` constant.
- **InMemoryAuto** (default) is for prototyping; **SourceCodeAuto/Manual** write `umbraco/models` for you to commit; **Nothing** is for production.
- Use a source code mode when C# code uses the models, and turn on `RazorCompileOnBuild` so builds catch broken templates.
- Extend models in your own `partial` files, never in `*.generated.cs`.
- **Production** runtime mode needs a Release build, the application URL and `ModelsMode: Nothing`.
