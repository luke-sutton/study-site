# Search with Examine

> **Remember:** Umbraco indexes content with **Examine**, a search library built on Lucene. The **External** index holds published content for site search, the **Internal** index serves the backoffice, and the **Members** index holds members. For simple site search call **`IPublishedContentQuery.Search(term)`**; for filtered searches build a query with **`IExamineManager`**.

## Cheat sheet

| I want to… | Do this |
|---|---|
| A simple site search page | `IPublishedContentQuery.Search(term)` (`@inject` it in a view) |
| Search only one document type | `IExamineManager` → `CreateQuery(IndexTypes.Content).NodeTypeAlias(…).And().ManagedQuery(term)` |
| See what's in an index | **Settings → Examine Management** → pick the index |
| Try a search without writing code | **Settings → Examine Management** → the index → **Search** |
| Fix missing or stale results | **Settings → Examine Management** → the index → **Rebuild index** |
| Keep a field out of the index | Handle `TransformingIndexValues` or configure the index in a composer |

## Add a simple site search

`IPublishedContentQuery.Search` searches the External index across all fields and returns published content, best matches first:

```cshtml
@using Umbraco.Cms.Core
@inject IPublishedContentQuery ContentQuery
@{
    var term = Context.Request.Query["q"].ToString();
    var results = string.IsNullOrWhiteSpace(term) ? [] : ContentQuery.Search(term).ToList();
}
<form method="get">
    <label for="q">Search</label>
    <input id="q" name="q" type="search" value="@term" />
    <button type="submit">Search</button>
</form>

@foreach (var result in results)
{
    <p><a href="@result.Content.Url()">@result.Content.Name</a></p>
}
```

Each result has `.Content` (the page) and `.Score` (how good the match is).

## Search only one document type

To search only blog posts, use `IExamineManager` and build a query:

```csharp
using Examine;
using Umbraco.Cms.Core;
using Umbraco.Cms.Core.Models.PublishedContent;
using Umbraco.Cms.Infrastructure.Examine;
using Umbraco.Cms.Web.Common.PublishedModels;

namespace Northwind.Web.Services;

public interface IPostSearch
{
    IReadOnlyList<BlogPost> Search(string term);
}

public class PostSearch(IExamineManager examineManager, IPublishedContentQuery contentQuery) : IPostSearch
{
    public IReadOnlyList<BlogPost> Search(string term)
    {
        if (string.IsNullOrWhiteSpace(term) ||
            !examineManager.TryGetIndex(Constants.UmbracoIndexes.ExternalIndexName, out var index))
            return [];

        var results = index.Searcher.CreateQuery(IndexTypes.Content)
            .NodeTypeAlias(BlogPost.ModelTypeAlias)
            .And().ManagedQuery(term)
            .Execute();

        return results
            .Select(r => contentQuery.Content(r.Id))
            .OfType<BlogPost>()
            .ToList();
    }
}
```

- `NodeTypeAlias(...)` limits results to one document type.
- `ManagedQuery(term)` searches the text fields and handles the term safely, so you don't need to escape special characters yourself.
- Results are index entries; `contentQuery.Content(r.Id)` turns each one back into the published page.

> **Gotcha:** after a fresh start (a new server, a cleared `umbraco/Data/TEMP` folder or a new deployment slot), Umbraco rebuilds empty indexes in the background, which can take a minute or more. Searches return nothing until that's done. Don't assume search is broken: check Examine Management first.

## Change what's indexed

- To make a field searchable in a special way (for example combine several fields, or index a tag list as separate words), handle Examine's `TransformingIndexValues` event or configure the index's field definitions in a composer.
- Keep the External index free of anything private. If a property holds internal notes, exclude it from indexing.

## Look inside an index or rebuild it

**In the backoffice:**

1. Go to the **Settings** section and select **Examine Management** in the tree.
2. Select an index (for example **ExternalIndex**) to see how many documents it holds and its fields.
3. Use **Search** to run a test search and see what each result contains.
4. If results are missing or out of date, select **Rebuild index**. The site keeps working while it rebuilds.

## How it works

### Why a search index

Looping over every page and checking `Contains(term)` is slow and gives poor results. An index stores each page's words in a form that's fast to search, handles word endings and ranks results by relevance. Umbraco keeps its indexes up to date automatically whenever content is published, unpublished or deleted.

| Index | Contains | Used for |
|---|---|---|
| **ExternalIndex** | Published content | Site search on the website |
| **InternalIndex** | All content, including drafts | Backoffice search |
| **MembersIndex** | Members | Finding members in the backoffice |
| **DeliveryApiContentIndex** | Published content, prepared for the Delivery API | Filtering and sorting in [The Delivery API](/notes/umbraco/the-delivery-api) |


### Hosting considerations

The indexes are files on each server's disk (under `umbraco/Data/TEMP/ExamineIndexes`), not in the database. On cloud hosting where several instances run, or where the disk is temporary, each instance builds its own copy. Umbraco's load-balancing documentation describes the recommended settings for Azure App Service.

## Quick recap

- Examine (Lucene) powers search; External = published content, Internal = backoffice, plus Members and Delivery API indexes.
- Simple search: `IPublishedContentQuery.Search(term)`; each result has `.Content` and `.Score`.
- Filtered search: `IExamineManager` → `CreateQuery(IndexTypes.Content).NodeTypeAlias(...).And().ManagedQuery(term).Execute()`.
- Indexes rebuild in the background after a fresh start, so search may be empty for a minute.
- Indexes are files on each server; check Examine Management when results look wrong.
