# Document Types & Data Types

> **Remember:** A **document type** defines a kind of page: its **properties**, where it can be created and which **templates** it can use. Each property uses a **data type**, which is a **property editor** (Textstring, Rich Text, Media Picker…) plus its settings. **Compositions** share properties between document types, and **element types** define reusable content blocks.

## Document types

A document type is the blueprint for a kind of page, like a class in C#. A small company site might have:

| Document type | Properties | Allowed children |
|---|---|---|
| Home | Title, Intro text, Main content | Blog List, Room List, Contact Page |
| Blog List | Title | Blog Post |
| Blog Post | Summary, Body text, Publish date, Tags, Main image | none |
| Contact Page | Title | none |

Create them in **Settings → Document Types**. For each one you set:

- **Name and alias:** the alias (`blogPost`) is what code uses. Umbraco suggests it from the name; don't change it once code depends on it.
- **Icon and description:** these help editors pick the right type.
- **Properties,** arranged in **groups** and **tabs** (for example a "Content" tab and an "SEO" tab).
- **Structure:** whether it's allowed at the root of the content tree, and which types can be created underneath it.
- **Templates:** which Razor templates it can use, and the default one.

## Properties and aliases

Every property has a name for editors and an **alias** for code:

| Name (editors see) | Alias (code uses) | Data type |
|---|---|---|
| Publish date | `publishDate` | Date Picker with time |
| Body text | `bodyText` | Rich Text Editor |
| Main image | `mainImage` | Image Media Picker |

In a template you read a property through the generated model (`Model.PublishDate`) or by alias (`Model.Value<DateTime>("publishDate")`). Aliases are camelCase and unique within a document type.

> **Tip:** add a **description** to each property telling editors what it's for and how it's used ("Shown in search results. 1–2 sentences."). It saves a lot of support questions.

## Data types and property editors

A **property editor** is the editing control (a text box, a date picker, a media picker). A **data type** is a property editor with its **settings** saved under a name. For example, the Textarea editor configured with a maximum of 300 characters might be saved as a "Summary" data type. Many properties can share one data type.

Common property editors:

| Property editor | Stores | Typical use |
|---|---|---|
| Textstring / Textarea | Plain text | Titles, summaries |
| Rich Text Editor | HTML (and blocks) | Article body |
| Toggle (true/false) | A boolean | "Show in navigation" |
| Numeric / Decimal | A number | Capacity, price |
| Date Picker | A date (with or without time) | Publish date, event date |
| Media Picker | One or more media items | Images, PDFs |
| Content Picker / Multi URL Picker | Links to pages or external URLs | "Read more" links |
| Tags | A list of strings | Blog tags |
| Block List / Block Grid | Structured blocks of content | Flexible page layouts |
| Dropdown / Radio / Checkbox list | One or more fixed values | Categories |

> **Tip:** create a data type for each **use**, not just each editor ("Summary textarea", "Article rich text"), so you can change one use without affecting others. Give each Rich Text data type only the toolbar buttons that use needs.

## Compositions

A **composition** lets one document type include the properties of another, like an interface. Make an "SEO" document type with `metaTitle` and `metaDescription`, then add it as a composition to every page type. Every page now has those properties, and you change them in one place.

Common compositions: SEO settings, "Hide from navigation", social sharing images, page header (title and hero image).

> **Gotcha:** keep compositions small and focused. A huge "Base Page" composition that every type inherits makes it hard to change anything later.

## Element types

An **element type** is a document type with "Is an element type" turned on. Element types never become pages. Instead they define the shape of **blocks** inside a Block List or Block Grid, such as a "Text Block", a "Quote" or a "Call to Action". See [Block List & Block Grid](/notes/umbraco/block-list-and-block-grid).

## Other types

| Type | Defines | Section |
|---|---|---|
| **Media types** | Kinds of media (Image, File, Video) and their properties (alt text, credit) | Media |
| **Member types** | Fields stored for website members (name, company, marketing consent) | Members |

## Good habits

- Plan the content model **before** building: list the page types, their properties and the tree structure, and agree them with the editors.
- Name things for **editors** ("Page title", not "H1 text").
- Mark properties as **mandatory** and add validation (a regular expression or a maximum length) where it matters.
- Store document types in source control and move them between environments with a tool, not by hand. See [Deployment & Environments](/notes/umbraco/deployment-and-environments).

## Quick recap

- A **document type** is a kind of page: properties (in groups and tabs), structure (allowed children, allowed at root) and templates.
- Code uses **aliases** (`publishDate`); don't rename them once code depends on them.
- A **data type** is a property editor plus settings; create one per use.
- **Compositions** share properties (like SEO fields) across document types.
- **Element types** define blocks; media types and member types define media and member fields.
