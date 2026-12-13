# Block Lists & Grids

> **Remember:** Blocks let editors build flexible pages from **element types** (a text block, a quote, an image with caption) instead of fixed fields. A **Block List** is one column of blocks; a **Block Grid** adds rows, columns and nested **areas**. Set them up as a data type with allowed blocks, render the property with `Html.GetBlockListHtmlAsync(…)`, and give every block its own **partial view** named after the element type alias.

## Cheat sheet

| I want to… | Backoffice | Code |
|---|---|---|
| Define a block | **Settings → Document Types → … → Create → Element Type** | |
| Make a Block List editor | **Settings → Data Types → … → Create → Data Type → Select a property editor UI → Block List** → **Add Block** | |
| Put it on a page | Document type → **Add property** → **Select editor** → your Block List data type | |
| Render all blocks | | `@await Html.GetBlockListHtmlAsync(Model.MainContent)` |
| Render one block type | | `Views/Partials/blocklist/Components/<alias>.cshtml` with `BlockListItem<T>` |
| Read a block's fields | | `@Model.Content.Text` |
| Give blocks options (theme, spacing) | The block's **Settings model** | `@Model.Settings` |
| Loop over blocks myself | | `@foreach (var block in Model.MainContent ?? Enumerable.Empty<BlockListItem>()) { … }` |
| Let editors arrange columns | A **Block Grid** data type | `@await Html.GetBlockGridHtmlAsync(Model.MainGrid)` |
| Show a helpful name on collapsed blocks | The block's **Label**, e.g. `{=quoteText}` | |

## Define a block

A block's fields come from an **element type**: a document type that never becomes a page.

**In the backoffice:**

1. Go to **Settings**, hover over **Document Types**, select **…**, then **Create**.
2. Choose **Element Type**.
3. Name it, for example **Text Block** (alias `textBlock`), and pick an icon.
4. On the **Design** view, **Add group**, then **Add property**: **Text** (alias `text`), **Select editor → Richtext editor → Submit**.
5. Select **Save**.

Make a second one, **Quote** (`quote`), with **Quote text** (`quoteText`, Textarea) and **Author** (`author`, Textstring).

> **Gotcha:** A property can't have the same alias as its element type (a `quote` property on the `quote` type). Models Builder can't give a class and its property the same name, so it fails to generate.

## Make a Block List editor

A **Block List data type** lists which blocks editors may add.

**In the backoffice:**

1. Go to **Settings**, hover over **Data Types**, select **…**, then **Create**, and choose **Data Type**.
2. Name it, for example **Page Blocks**.
3. Under **Property editor**, select **Select a property editor UI**, and choose **Block List**.
4. Under **Blocks**, select **Add Block** and choose **Text Block**. Repeat for **Quote**.
5. Optionally set a minimum and maximum number of blocks.
6. Select **Save**.

Select a block in the list to configure it: its **Label** (what editors see when it's collapsed, such as `{=quoteText}`), an optional **Settings model**, and its look in the editor.

## Put blocks on a page

1. Open the page's document type (for example **Home**).
2. **Add property**: name **Main content** (alias `mainContent`), **Select editor → Page Blocks → Submit**.
3. Select **Save**.

Editors now see an **Add** button in that property and choose from your blocks. Models Builder makes the property a `BlockListModel`, and generates a class for each element type (`TextBlock`, `Quote`).

## Render the blocks

In the template, one line renders every block:

```cshtml
@* Views/home.cshtml *@
@using Umbraco.Cms.Web.Common.PublishedModels
@inherits UmbracoViewPage<Home>
@{
    Layout = "master.cshtml";
}
<h1>@Model.Title</h1>

@await Html.GetBlockListHtmlAsync(Model.MainContent)
```

`GetBlockListHtmlAsync` renders `Views/Partials/blocklist/default.cshtml` (included in the template project), which loops over the blocks and renders `Views/Partials/blocklist/Components/<elementTypeAlias>.cshtml` for each one.

## Write a block's partial view

Each block type needs a partial named after its element type alias:

```cshtml
@* Views/Partials/blocklist/Components/textBlock.cshtml *@
@using Umbraco.Cms.Core.Models.Blocks
@using Umbraco.Cms.Web.Common.PublishedModels
@inherits UmbracoViewPage<BlockListItem<TextBlock>>

<section class="text-block">
    @Model.Content.Text
</section>
```

```cshtml
@* Views/Partials/blocklist/Components/quote.cshtml *@
@using Umbraco.Cms.Core.Models.Blocks
@using Umbraco.Cms.Web.Common.PublishedModels
@inherits UmbracoViewPage<BlockListItem<Quote>>

<blockquote>
    <p>@Model.Content.QuoteText</p>
    <footer>@Model.Content.Author</footer>
</blockquote>
```

**In the backoffice:** **Settings → Partial Views → … → Create → Empty partial view**, named `blocklist/Components/textBlock` (or create the folders first and the file inside).

`Model.Content` is the block's content as its generated element type.

> **Gotcha:** If a block's partial view is missing, the page throws an error as soon as an editor adds that block. Create the partial view at the same time as the element type, and put them in the same pull request.

## Give blocks options

Presentation choices (background theme, spacing) belong in a separate **settings** element type, so the content stays content:

1. Create an element type **Block Settings** with a **Theme** property (a Dropdown: Light, Dark).
2. In the Block List data type, select the block and choose **Block Settings** as its **Settings model**. Select **Submit**, then **Save**.

```cshtml
@inherits UmbracoViewPage<BlockListItem<TextBlock, BlockSettings>>

<section class="text-block theme-@(Model.Settings?.Theme?.ToLowerInvariant() ?? "light")">
    @Model.Content.Text
</section>
```

Editors open a block's settings with the cog icon on it.

## Loop over the blocks yourself

When blocks need different wrappers, or you want to show only some of them, loop over the property:

```cshtml
@foreach (var block in Model.MainContent ?? Enumerable.Empty<BlockListItem>())
{
    if (block.Content is TextBlock text)
    {
        <section class="text-block">@text.Text</section>
    }
    else if (block.Content is Quote quote)
    {
        <blockquote>@quote.QuoteText</blockquote>
    }
}
```

## Let editors arrange columns

A **Block Grid** works like a Block List and adds layout:

1. Create a data type with **Select a property editor UI → Block Grid**.
2. **Add Block** for each block type. For each, set its **Available column spans** (a 12-column grid: a "Full width" text block spans 12; a card spans 4 or 6) and whether it's **Allow in root** or **Allow in areas**.
3. For a layout block (for example **Two Columns**), define **Areas**: slots inside the block that hold other blocks.
4. Select **Save**, and add a property using it to the document type.

```cshtml
@await Html.GetBlockGridHtmlAsync(Model.MainGrid)
```

The template project includes partial views under `Views/Partials/blockgrid/` that output the grid's HTML and CSS classes; style them in your CSS, and add `Views/Partials/blockgrid/Components/<alias>.cshtml` for each block (using `BlockGridItem<T>`).

Use a Block List unless editors genuinely need to control layout: a list is simpler to build, style and keep accessible.

## How it works

### Fixed fields or blocks?

| Approach | Editors can | Good for |
|---|---|---|
| Fixed properties | Fill in the fields you defined | Articles, products, events |
| **Block List** | Add, reorder and remove blocks in one column | Landing pages, article bodies with mixed content |
| **Block Grid** | Arrange blocks in rows and columns, with nested areas | Pages where layout matters |

### What's stored

A block property stores JSON: a list of blocks, each with its element type, its content values and its settings values. Models Builder turns it into a `BlockListModel` (a list of `BlockListItem`s), each with `.Content` and `.Settings` as typed element models.

### Good habits

- Keep the set of blocks **small** (five to ten types). Too many choices confuse editors and make the design inconsistent.
- Give each block type a clear name, an icon and a **Label**, so editors can tell blocks apart when collapsed.
- Keep presentation options in a **settings model**, and content in the content element.
- Test every block at phone widths, and add it to your style guide.

## Quick recap

- Blocks are **element types**; a **Block List** data type (**Add Block**) says which blocks a property allows.
- Render with `@await Html.GetBlockListHtmlAsync(Model.MainContent)`; each block uses `Views/Partials/blocklist/Components/<alias>.cshtml` with `BlockListItem<T>` and `Model.Content`.
- Always create a block's partial view with its element type.
- Presentation options go in a **Settings model** (`BlockListItem<TContent, TSettings>`, `Model.Settings`).
- **Block Grid** adds columns, column spans and areas; prefer a Block List unless layout control is needed.
