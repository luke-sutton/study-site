# Composers, Services & Notifications

> **Remember:** A **composer** (a class implementing `IComposer`) is where you register your services and plug into Umbraco: Umbraco finds composers automatically at start-up. **Notification handlers** run your code when something happens (content saving, publishing, deleting, the app starting), and handlers for "-ing" notifications can **cancel** the operation. Umbraco's own **services** (`IContentService`, `IMediaService`, `IMemberService`…) let code change content.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Register my own services | A class implementing `IComposer`: `builder.Services.AddScoped<IPostSearch, PostSearch>()` |
| Run code when content is saved or published | `INotificationHandler<ContentPublishedNotification>` + `builder.AddNotificationHandler<…>()` |
| Stop a publish that breaks a rule | Handle `ContentPublishingNotification` and call `notification.CancelOperation(…)` |
| Run async code in a handler | `INotificationAsyncHandler<T>` + `builder.AddNotificationAsyncHandler<…>()` |
| Run code once the site has started | Handle `UmbracoApplicationStartedNotification` |
| Create or change content from code | `IContentService`: `Create`, `SetValue`, `Save`, `Publish` |
| Work with media, members, types | `IMediaService`, `IMemberService`, `IContentTypeService`… |

## Register your own services

Umbraco scans your project for classes that implement `IComposer` and calls `Compose` during start-up. It's the Umbraco equivalent of adding things to `builder.Services` in `Program.cs`, and it keeps registrations next to the feature they belong to:

```csharp
using Umbraco.Cms.Core.Composing;
using Umbraco.Cms.Core.Notifications;

namespace Northwind.Web.Composers;

public class SiteComposer : IComposer
{
    public void Compose(IUmbracoBuilder builder)
    {
        // Your own services
        builder.Services.AddScoped<IPostSearch, PostSearch>();

        // Run code when things happen in Umbraco
        builder.AddNotificationHandler<ContentPublishingNotification, RequireSummaryHandler>();
        builder.AddNotificationHandler<ContentPublishedNotification, LogPublishedHandler>();
    }
}
```

- `builder.Services` is the normal ASP.NET Core service collection, with the usual lifetimes (singleton, scoped, transient).
- `.AddComposers()` in `Program.cs` is what makes Umbraco look for composers.
- You can still register things directly in `Program.cs` before `.Build()`. Composers are handy for packages and for grouping a feature's set-up.

## Stop a publish that breaks a rule

This handler stops editors publishing a blog post without a summary. The message appears in the backoffice:

```csharp
using Umbraco.Cms.Core.Events;
using Umbraco.Cms.Core.Notifications;
using Umbraco.Cms.Web.Common.PublishedModels;

namespace Northwind.Web.Notifications;

// Stops editors publishing a blog post without a summary
public class RequireSummaryHandler : INotificationHandler<ContentPublishingNotification>
{
    public void Handle(ContentPublishingNotification notification)
    {
        foreach (var node in notification.PublishedEntities.Where(c => c.ContentType.Alias == BlogPost.ModelTypeAlias))
        {
            if (string.IsNullOrWhiteSpace(node.GetValue<string>("summary")))
            {
                notification.CancelOperation(new EventMessage(
                    "Summary missing", $"Add a summary to \"{node.Name}\" before publishing.", EventMessageType.Error));
            }
        }
    }
}
```

The entities in an "-ing" notification are `IContent` (the editable version), so read values with `GetValue<T>("alias")`, not the generated model.

> **Tip:** a simple rule like "summary is required" is better as a **mandatory** setting on the property. Use a handler for rules the backoffice can't express, such as "the end date must be after the start date" or "only one page may be marked as featured".

## Run code after content changes

"-ed" handlers suit side effects such as logging, clearing a custom cache, or telling another system:

```csharp
public class LogPublishedHandler(ILogger<LogPublishedHandler> logger) : INotificationHandler<ContentPublishedNotification>
{
    public void Handle(ContentPublishedNotification notification)
    {
        foreach (var node in notification.PublishedEntities)
            logger.LogInformation("Published {Name} ({ContentType})", node.Name, node.ContentType.Alias);
    }
}
```

For async work, implement `INotificationAsyncHandler<T>` and register it with `builder.AddNotificationAsyncHandler<...>()`.

> **Warning:** handlers run **during** the editor's save or publish, so the editor waits for them. Don't call slow external APIs or send emails directly in a handler. Record the work (for example in a table) and let a background service do it.

## Create or change content from code

Use Umbraco's services to create and change content, for example in an import job:

```csharp
var post = contentService.Create("New rooms open", blogList.Id, BlogPost.ModelTypeAlias);
post.SetValue("summary", "Two new meeting rooms are ready to book.");
post.SetValue("publishDate", DateTime.Now);
contentService.Save(post);
contentService.Publish(post, ["*"]);   // "*" = all cultures
```

| Service | Works with |
|---|---|
| `IContentService` | Pages: create, save, publish, move, delete |
| `IMediaService` | Media items |
| `IMemberService` / `IMemberManager` | Members |
| `IContentTypeService`, `IDataTypeService` | Document types and data types |
| `IDomainService`, `ILanguageService`, `IDictionaryItemService` | Domains, languages and dictionary items |

Saving and publishing through services also triggers notifications, so your handlers run for imports too. `Publish` returns a result: check `result.Success` before assuming it worked.

## How it works

### Notifications

Umbraco publishes a **notification** before and after most operations:

| Notification | When | Can cancel? |
|---|---|---|
| `ContentSavingNotification` / `ContentSavedNotification` | Content is saved | Saving: yes |
| `ContentPublishingNotification` / `ContentPublishedNotification` | Content is published | Publishing: yes |
| `ContentUnpublishedNotification`, `ContentDeletedNotification`, `ContentMovedNotification` | Unpublish, delete, move | The matching "-ing" ones: yes |
| `MediaSavedNotification`, `MemberSavedNotification` | Media or members change | Their "-ing" versions: yes |
| `UmbracoApplicationStartedNotification` | The app has finished starting | No |

**"-ing" notifications** run before the change and can stop it. **"-ed" notifications** run after it has happened.

## Quick recap

- Composers (`IComposer`) register services and handlers; Umbraco finds them automatically.
- Notifications fire before ("-ing", can cancel with `CancelOperation`) and after ("-ed") operations.
- Handlers on "-ing" notifications see `IContent`; read values with `GetValue<T>`.
- Keep handlers fast: queue slow work for a background service.
- Change content in code with `IContentService` (`Create`, `SetValue`, `Save`, `Publish`), and check the result.
