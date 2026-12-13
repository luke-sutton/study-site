# Content, Media & Publishing

> **Remember:** Editors build the site as a **content tree**: each page's place in the tree sets its **URL**. **Save** keeps a draft; only **Save and publish** makes it live. Umbraco keeps **versions** for **Rollback**, supports **scheduled publishing**, records **redirects** when pages move, and stores images and files in the **media library** (whose files are public). **User groups** control what each backoffice user can see and do.

## Cheat sheet

| I want to… | In the backoffice |
|---|---|
| Create a page | **Content →** hover over the parent → **… → Create** → pick the type |
| Make changes live | **Save and publish** |
| Check a draft before publishing | **Save and preview** |
| Take a page off the site | The page → **… → Unpublish** |
| Delete a page (recoverably) | The page → **… → Delete** (it goes to the **Recycle Bin**) |
| Publish a whole branch | The parent → **Publish with descendants** |
| Publish or unpublish at a set time | **Schedule publish** (arrow next to **Save and publish**) → **Publish at** / **Unpublish at** |
| Undo an edit | The page → **… → Rollback** → pick a version |
| Move or re-order pages | **… → Move to** / **… → Sort children** |
| Hide a page from menus | Tick its **Hide in navigation** (`umbracoNaviHide`) property |
| See old URLs that now redirect | **Content → Redirect URL Management** |
| Show a friendly 404 page | A "Not Found" page + its key in `Umbraco:CMS:Content:Error404Collection` |
| Upload images and files | **Media →** a folder → **… → Create** or drag files in |
| Set an image's focal point | Open the image → drag the **Focal point** |
| Let someone edit only part of the site | **Users → User Groups** → sections, permissions and start nodes |

## Create and publish a page

**In the backoffice:**

1. Go to the **Content** section.
2. Hover over the parent page (or **Content** for a root page), select **…**, then **Create**.
3. Choose the document type. Only types allowed there are listed ([Content Modelling](/notes/umbraco/content-modelling#set-where-a-page-can-be-created)).
4. Enter the page name at the top (it becomes the URL segment) and fill in the fields.
5. Select **Save and publish**, or **Save** to keep it as a draft.

| Action | Result |
|---|---|
| **Save** | Stores a draft. Visitors still see the last published version. |
| **Save and publish** | Makes the current version live. |
| **Save and preview** | Shows the draft as the page would look, without publishing it. |
| **Unpublish** | Removes the page from the site but keeps it in the backoffice. |
| **Delete** | Moves it to the **Recycle Bin**, where it can be restored. |

> **Gotcha:** A page is only reachable if every page above it is published. Publishing a child under an unpublished parent doesn't make it visible; use **Publish with descendants** on the parent to publish a whole branch.

## Publish or unpublish at a set time

1. Open the page.
2. Select the arrow next to **Save and publish**, then **Schedule publish**.
3. Set **Publish at** and/or **Unpublish at**, and confirm.

Use it for news that goes live at 9 am or an offer that ends at midnight. A background job checks the schedule every minute or so, so it isn't to the exact second.

## Undo an edit

Every save creates a **version**:

1. Open the page, hover over it in the tree (or use the **Actions** menu), select **…**, then **Rollback**.
2. Pick a version from the list; the differences are shown.
3. Select **Rollback**, then **Save and publish** if it should go live.

The **Info** view shows the page's history. Old versions are cleaned up automatically, so the database doesn't grow for ever:

```json
// appsettings.json
{
  "Umbraco": {
    "CMS": {
      "Content": {
        "ContentVersionCleanupPolicy": {
          "EnableCleanup": true,
          "KeepAllVersionsNewerThanDays": 7,
          "KeepLatestVersionPerDayForDays": 90
        }
      }
    }
  }
}
```

## Move or re-order pages

- **… → Move to**: choose the new parent (only where the type is allowed).
- **… → Sort children** (on the parent): drag into order, then save. Menus built with `Children()` follow this order.

When a published page is renamed or moved, Umbraco records a **redirect** from the old URL to the new one, so links from other sites and search engines keep working. See and remove them in **Content → Redirect URL Management**.

## Restore a deleted page

1. In the **Content** tree, open the **Recycle Bin** at the bottom.
2. Hover over the page, select **…**, then **Restore**.

**Empty recycle bin** deletes everything in it for good.

## Hide a page from menus

By convention, a **True/false** property with the alias `umbracoNaviHide` hides a page from menus. Add it to the types that need it ([Templates & Partials](/notes/umbraco/templates-and-partials#let-editors-hide-a-page-from-menus)); editors then tick **Hide in navigation** and **Save and publish**.

Navigation code filters with `.Where(x => x.IsVisible())`. The page still exists, and can be linked to.

## Show a friendly "page not found"

When a URL doesn't match any published page, Umbraco shows a plain 404. To show your own page:

1. Create a **Not Found** document type with a template, then create and publish a **Page not found** page (tick **Hide in navigation**).
2. Open the page's **Info** view and copy its **Id** (the `Guid` key).
3. Put the key in `appsettings.json`:

```json
{
  "Umbraco": {
    "CMS": {
      "Content": {
        "Error404Collection": [
          { "Culture": "default", "ContentKey": "8c5f3a52-7f0e-4a51-b3d4-1d3f0e6a9b21" }
        ]
      }
    }
  }
}
```

Umbraco now renders that page, with a **404** status code, for every URL it can't find. On a multilingual site, add one entry per culture (`"Culture": "da-DK"`), keeping `"default"` as the fallback. Use the key (a `Guid`) rather than an integer id: keys stay the same when content is copied between environments.

## Upload images and files

1. Go to the **Media** section.
2. Create folders to keep things tidy: hover over **Media**, select **…**, **Create**, **Folder**.
3. Open a folder and drag files in, or **… → Create** and pick a type (**Image**, **File**).
4. Open an image and fill in its fields, such as **Alt text** if you've added it ([Content Modelling](/notes/umbraco/content-modelling#add-a-field-to-images-and-other-media)).

Pages reference media through a **Media Picker**, so one image can be used on many pages and replaced in one place.

> **Warning:** Files in the media library are **public** to anyone with the URL, even if no page links to them. Don't upload confidential documents there.

## Set an image's focal point

Templates ask for images at the sizes they need ([Templates & Partials](/notes/umbraco/templates-and-partials#show-an-image-at-the-right-size)). So crops don't cut off someone's head:

1. Open the image in the **Media** section.
2. Drag the **Focal point** marker onto the important part of the picture.
3. Select **Save**.

Every crop now keeps that point in view.

## Let someone edit only part of the site

Backoffice **users** belong to **User Groups** (Administrators, Editors, Writers…). A group decides which **Sections** its users see, which actions they may take (create, publish, delete), and their **start nodes**: the part of the content and media trees they can work in.

1. Go to the **Users** section, then **User Groups**, and create or open a group.
2. Choose its **Sections**, its **Permissions**, and a content start node (for example the **Blog** page).
3. Select **Save**.
4. Under **Users**, select **Create user**, and add the person to the group.

A common set-up: **Writers** can save but not publish; **Editors** review and publish. That's a simple approval workflow without any code.

## How it works

### The content tree sets the URLs

```text
Home                      /
├── Blog                  /blog/
│   ├── Hello world       /blog/hello-world/
│   └── New rooms open    /blog/new-rooms-open/
├── Rooms                 /rooms/
│   ├── Oak               /rooms/oak/
│   └── Elm               /rooms/elm/
└── Contact               /contact/
```

- The URL segment comes from the page's name (`New rooms open` becomes `new-rooms-open`).
- The root node (Home) is `/`. A site with several roots (for several domains or languages) gives each one a domain with **… → Culture and Hostnames**.
- The document types' **Allowed child node types** decide what editors can create where.

### Drafts and the published cache

Saving writes a draft to the database. Publishing also updates the **published content cache**, which is what the website and your templates read. That's why templates are fast, and why unpublished changes never appear on the site.

## Quick recap

- **Content → … → Create** under an allowed parent; **Save** = draft, **Save and publish** = live, **Save and preview** to check.
- A page needs all its ancestors published; **Publish with descendants** publishes a branch.
- **Schedule publish** for timed changes; **Rollback** to undo; deleted pages wait in the **Recycle Bin**.
- Moving or renaming creates redirects (**Redirect URL Management**); **Sort children** sets menu order.
- `umbracoNaviHide` + `IsVisible()` hides pages from menus; a friendly 404 is a content page whose key is in `Error404Collection`.
- Media: folders, a focal point per image, and URLs that are public.
- **User Groups** control sections, permissions and start nodes.
