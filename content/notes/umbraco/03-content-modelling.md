# Content Modelling

> **Remember:** A **document type** defines a kind of page: its **properties** (in groups and tabs), where it can be created (**Structure**) and which **templates** it can use. Each property uses a **data type**: a property editor (Textstring, Rich Text, Media Picker…) plus its settings. **Compositions** share properties between types, and **element types** define reusable blocks. Code uses **aliases** (`publishDate`): don't rename them once code depends on them.

## Cheat sheet

| I want to… | In the backoffice |
|---|---|
| Add a kind of page | **Settings → Document Types → … → Create → Document Type with Template** |
| Add a field to it | Its **Design** view → **Add property** → name → **Select editor** → **Submit** → **Save** |
| Make a field required | The property's settings → turn on **Mandatory** |
| Check a field's format | The property's settings → **Validation** → a regular expression |
| Put fields on separate tabs | **Design** → **Add tab** |
| Allow it at the top of the tree | **Structure** → **Allow at root** |
| Choose what can be created under it | **Structure** → **Allowed child node types → Choose** |
| Allow its templates | **Templates** → **Allowed Templates → Choose** |
| Make a configured editor (e.g. "Summary, max 300 characters") | **Settings → Data Types → … → Create → Data Type**, pick the editor, set its options |
| Share fields (SEO, "hide in navigation") between types | A document type without a template, added under **Design → Compositions** |
| Define a block for a Block List or Grid | **Document Types → … → Create → Element Type** ([Block Lists & Grids](/notes/umbraco/block-lists-and-grids)) |
| Add a field to images | **Settings → Media Types → Image** → **Add property** |
| Keep document types organised | **Document Types → … → Create → Folder** |
| Read a field in a template | `@Model.PublishDate` or `@(Model.Value<DateTime>("publishDate"))` |

## Plan the content model first

Before building, list the kinds of page, their fields and where they sit in the tree, and agree it with the editors. A small company site might have:

| Document type | Properties | Allowed children |
|---|---|---|
| Home | Title, Intro text, Main content, Footer text | Blog List, Contact Page |
| Blog List | Title | Blog Post |
| Blog Post | Summary, Body text, Publish date, Tags, Main image | none |
| Contact Page | Title, Intro text | none |

Name things for **editors** ("Page title", not "H1 text"), and decide which fields are shared by several types (those become compositions).

## Add a kind of page

**In the backoffice:**

1. Go to the **Settings** section.
2. Hover over **Document Types**, select **…**, then **Create**.
3. Choose **Document Type with Template** (or plain **Document Type**, without a template, if it never has its own URL, such as a composition).
4. Type the name at the top, for example **Blog Post**. Check the **alias** underneath (`blogPost`): it becomes the C# class name and the template's file name.
5. Select the icon next to the name and pick one, so editors can tell types apart in the tree.
6. Add properties (next task), then select **Save**.

The template is created at `Views/blogPost.cshtml` ([Templates & Partials](/notes/umbraco/templates-and-partials)).

## Add a field to a page type

**In the backoffice:**

1. Open the document type in **Settings → Document Types**.
2. On the **Design** view, select **Add group** (if there's no group yet) and name it, for example **Content**.
3. In the group, select **Add property**.
4. Enter the **name** editors see (**Publish date**). The **alias** (`publishDate`) is filled in for you.
5. Add a **description** telling editors what it's for ("Shown in search results. 1–2 sentences.").
6. Select **Select editor**, choose a data type such as **Date Picker**, and select **Submit**.
7. Select **Submit** to close the property, then **Save**.

| Name (editors see) | Alias (code uses) | Data type |
|---|---|---|
| Publish date | `publishDate` | Date Picker |
| Body text | `bodyText` | Richtext editor |
| Main image | `mainImage` | Image Media Picker |
| Tags | `tags` | Tags |

In a template you read it through the generated model (`Model.PublishDate`) or by alias (`Model.Value<DateTime>("publishDate")`).

> **Gotcha:** Renaming a property's **alias** after content exists breaks every template and query that uses the old alias, and code reading it by alias (`Value<T>("oldAlias")`) quietly gets nothing. Change the **name** freely; leave the alias alone.

## Make a field required or check its format

1. Open the document type, and select the property's settings (its name in the **Design** view).
2. Turn on **Mandatory**: editors can't publish until it's filled in. Add a message to show if it's empty.
3. Under **Validation**, choose a ready-made pattern (email, URL…) or enter a regular expression, with a message.
4. Select **Submit**, then **Save**.

## Put fields on separate tabs

Long types are easier to edit with tabs, for example **Content**, **SEO** and **Settings**:

1. Open the document type's **Design** view.
2. Select **Add tab**, name it, and add groups and properties inside it.
3. Drag groups between tabs if needed, then select **Save**.

## Set where a page can be created

The **Structure** view decides where editors can create each type, which keeps the content tree tidy:

1. Open the document type and select the **Structure** view.
2. Turn on **Allow at root** for types that sit at the top of the tree (usually only **Home**).
3. Under **Allowed child node types**, select **Choose** and pick the types allowed underneath (Blog List allows Blog Post).
4. Select **Save**.

If an editor sees "There are no allowed Document Types available for creating content here", this is the setting to change.

## Make a reusable configured editor

A **data type** is a property editor saved with its settings under a name. Create one per **use**, so you can change one use without affecting others:

1. Go to **Settings**, hover over **Data Types**, select **…**, then **Create**, and choose **Data Type**.
2. Name it after its use, for example **Summary**.
3. Under **Property editor**, select **Select a property editor UI**, choose **Textarea**, and set its options (for example a maximum of 300 characters).
4. Select **Save**.

Pick **Summary** under **Select editor** when you add a property. For rich text, make separate data types (**Article rich text**, **Simple rich text**) with only the toolbar buttons each use needs.

## Share fields between page types

A **composition** lets one document type include the properties of another, like an interface. Make an **SEO** type with `metaTitle` and `metaDescription`, then add it to every page type:

1. Create the shared type: **Settings → Document Types → … → Create → Document Type** (without a template), name it **SEO**, and add its properties.
2. Open a page type (for example **Blog Post**).
3. On the **Design** view, select **Compositions**.
4. Tick **SEO** and select **Submit**, then **Save**.

Every page of that type now has the SEO fields, and you change them in one place. Common compositions: SEO settings, "Hide in navigation" (`umbracoNaviHide`), social sharing image, page header.

In code, Models Builder generates an interface for each composition (`ISeo`), so a layout can read them for any page: `if (Model is ISeo seo) { … }`.

> **Gotcha:** Keep compositions small and focused. A huge "Base Page" composition that every type inherits makes it hard to change anything later.

## Define a block

An **element type** never becomes a page: it defines the fields of a **block** inside a Block List or Block Grid ("Text Block", "Quote", "Call to Action"):

1. **Settings → Document Types → … → Create → Element Type**.
2. Name it (**Quote Block**) and add its properties (**Quote**, **Author**).
3. Select **Save**.

Blocks are set up and rendered in [Block Lists & Grids](/notes/umbraco/block-lists-and-grids).

## Add a field to images and other media

**Media types** define the fields of each kind of file. Make **alt text** mandatory on images, for accessibility:

1. Go to **Settings → Media Types** and open **Image**.
2. On the **Design** view, **Add property**: name **Alt text**, alias `altText`, **Select editor → Textstring → Submit**, and turn on **Mandatory**.
3. Select **Save**.

Templates read it with `image.Value<string>("altText")`. **Member types** (in the same tree) define the fields stored for website members ([Sign-in & Security](/notes/umbraco/sign-in-and-security)).

## How it works

### Document types are classes for pages

A document type is the blueprint for a kind of page, like a C# class: its properties are the fields, the content tree holds the instances. Models Builder turns each one into a real class ([Models Builder](/notes/umbraco/models-builder)), so templates get `Model.PublishDate` instead of strings.

| A document type sets | Where |
|---|---|
| Name, alias, icon, description | The header of the editor |
| Properties, in groups and tabs | **Design** |
| Allowed at root, allowed children | **Structure** |
| Allowed templates and the default | **Templates** |
| **Allow vary by culture**, **Is an Element Type** | **Settings** |

### Common data types

| Data type (Select editor) | Stores | Typical use |
|---|---|---|
| Textstring / Textarea | Plain text | Titles, summaries |
| Richtext editor | HTML (and blocks) | Article body |
| True/false | A boolean | "Hide in navigation" |
| Numeric | A whole number | Capacity |
| Date Picker / Date Picker with time | A date (with or without time) | Publish date, event date |
| Image Media Picker / Media Picker | One or more media items | Images, PDFs |
| Content Picker / Multi URL Picker | Links to pages or external URLs | "Read more" links |
| Tags | A list of strings | Blog tags |
| Block List / Block Grid | Structured blocks of content | Flexible page layouts |
| Dropdown / Radiobox / Checkbox list | One or more fixed values | Categories |

### Other types

| Type | Defines | Where |
|---|---|---|
| **Element types** | The fields of blocks | **Settings → Document Types** |
| **Media types** | Kinds of media (Image, File, Video) and their fields | **Settings → Media Types** |
| **Member types** | Fields stored for website members | **Settings → Member Types** |

### Content types live in the database

Document types, data types and media types are stored in the **database**, not in your project. To move them from your machine to staging and production, use a tool such as **uSync** or **Umbraco Deploy**, which writes them to files you commit ([Build & Deploy](/notes/umbraco/build-and-deploy)).

## Quick recap

- Plan the model with editors first: page types, their fields, the tree.
- **Document Type with Template** for pages; **Design** for properties (groups, tabs), **Structure** for allowed at root and children, **Templates** for templates.
- Each property: a name, an **alias** (never rename it once used), a description, a data type, **Mandatory** and **Validation** where it matters.
- A **data type** is an editor plus settings: make one per use.
- **Compositions** share fields (SEO, `umbracoNaviHide`); **element types** define blocks; **media types** add fields such as alt text.
- Content types live in the database: move them with uSync or Umbraco Deploy.
