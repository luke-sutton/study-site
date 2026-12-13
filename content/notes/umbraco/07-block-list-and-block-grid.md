# Block List & Block Grid

> **Remember:** Blocks let editors build flexible pages from **element types** (a text block, a quote, an image with caption) instead of fixed fields. A **Block List** is a vertical list of blocks; a **Block Grid** adds a grid layout with rows, columns and areas. Each block type is rendered by its own **partial view**, named after the element type alias.

## Why blocks

Fixed properties work for structured pages (a blog post always has a title, summary and body). Landing pages are different: editors want to choose "a hero, then two text blocks, then a quote". Blocks give that freedom while keeping each block's content structured.

| Approach | Editors can | Good for |
|---|---|---|
| Fixed properties | Fill in the fields you defined | Articles, products, events |
| **Block List** | Add, reorder and remove blocks in one column | Landing pages, article bodies with mixed content |
| **Block Grid** | Arrange blocks in rows and columns, with nested areas | Pages where layout matters |

## Setting up a Block List

1. Create an **element type** for each block, for example "Text Block" (`textBlock`) with a `text` rich text property, and "Quote" (`quote`) with `quoteText` and `author`. A property can't share its element type's alias, because Models Builder can't give a class and its property the same name.
2. Create a **Block List data type** and add the element types as allowed blocks. You can also set a minimum and maximum number of blocks, a label shown in the editor, and an optional **settings** element type (for options like background colour).
3. Add a property using that data type to a document type, for example `mainContent` on Home.

Models Builder generates a class for each element type (`TextBlock`), and the property becomes a `BlockListModel`.

## Rendering a Block List

In the template, one line renders every block:

```cshtml
@inherits UmbracoViewPage<Home>
@{
    Layout = "master.cshtml";
}
<h1>@Model.Title</h1>
<p>@Model.IntroText</p>

@await Html.GetBlockListHtmlAsync(Model.MainContent)
```

`GetBlockListHtmlAsync` renders `Views/Partials/blocklist/default.cshtml` (included in the template project), which loops over the blocks and renders `Views/Partials/blocklist/Components/<elementTypeAlias>.cshtml` for each one. So the Text Block needs `Views/Partials/blocklist/Components/textBlock.cshtml`:

```cshtml
@using Umbraco.Cms.Core.Models.Blocks
@inherits UmbracoViewPage<BlockListItem<TextBlock>>
<section class="text-block">
    @Model.Content.Text
</section>
```

- `Model.Content` is the block's content as its generated element type (`TextBlock`).
- `Model.Settings` is the settings element, if the block type has one.

> **Gotcha:** if a block's partial view is missing, the page throws an error when an editor adds that block. Create the partial view at the same time as the element type, and include it in the same pull request.

## Looping yourself

You can also loop over the blocks in your own code, which helps when blocks need different wrappers:

```cshtml
@foreach (var block in Model.MainContent ?? Enumerable.Empty<BlockListItem>())
{
    if (block.Content is TextBlock text)
    {
        <section class="text-block">@text.Text</section>
    }
}
```

## Block Grid

A **Block Grid** works the same way but adds layout:

- The grid has a number of **columns** (often 12). Each block type sets which **column spans** it may take.
- Block types can have **areas**: slots inside the block that hold other blocks (a "Two columns" block with a left area and a right area).
- Render it with `@await Html.GetBlockGridHtmlAsync(Model.MainGrid)`. The template project includes partial views under `Views/Partials/blockgrid/` that output the grid's HTML, plus the CSS classes you style.

Use a Block List unless editors genuinely need to control layout: a list is simpler to build, style and keep accessible.

## Good habits

- Keep the set of blocks **small** (five to ten types). Too many choices confuse editors and make the design inconsistent.
- Give each block type a clear name, an icon and a label template, so editors can tell blocks apart when collapsed.
- Use a **settings** element for presentation options (theme, spacing) and keep the content element for content.
- Add content and settings blocks to your design system or style guide, and test each one at phone widths.

## Quick recap

- Blocks are built from **element types**; Block List = one column, Block Grid = rows, columns and areas.
- A Block List property is a `BlockListModel`; render it with `Html.GetBlockListHtmlAsync(...)`.
- Each block renders `Views/Partials/blocklist/Components/<alias>.cshtml` with `BlockListItem<T>`; `Model.Content` is the typed element.
- Always create the block's partial view with its element type.
- Prefer Block List; use Block Grid only when editors need layout control.
