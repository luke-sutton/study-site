# Content, Media & Publishing

> **Remember:** Editors build the site as a **content tree**: each page's place in the tree sets its **URL**. Saving creates a **draft**; only **published** content appears on the site. Umbraco keeps **versions** for rollback, supports **scheduled publishing**, and stores images and files in the **media library**.

## The content tree

Content is a tree of pages. The tree gives each page its URL automatically:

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
- The root node (Home) is `/`. A site with several roots (for several domains or languages) assigns each one a domain under **Culture and Hostnames**.
- The document types' "allowed children" rules decide what editors can create where, which keeps the tree tidy.

> **Tip:** when an editor renames or moves a published page, Umbraco records a **redirect** from the old URL to the new one (Content → Redirect URL Management), so links from other sites and search engines keep working.

## Save, publish and unpublish

| Action | Result |
|---|---|
| **Save** | Stores a draft. Visitors still see the last published version. |
| **Save and publish** | Makes the current version live. |
| **Unpublish** | Removes the page from the site but keeps it in the backoffice. |
| **Delete** | Moves it to the **recycle bin**, where it can be restored. |
| **Preview** | Shows the draft as the page would look, without publishing it. |

Publishing a page doesn't publish its unpublished parent: a page is only reachable if every page above it is published. "Publish with descendants" publishes a whole branch at once.

## Scheduled publishing

Each page has a **schedule** with an optional publish date and unpublish date. Use it for news that goes live at 9 am or an offer that ends at midnight. A background job checks the schedule every minute or so, so it's not to the exact second.

## Versions and rollback

Every save creates a **version**. Editors can compare versions and **roll back** to an earlier one. Old versions are cleaned up automatically, using the `ContentVersionCleanupPolicy` settings in `appsettings.json`, so the database doesn't grow forever:

```json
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

## Hiding pages from navigation

By convention, a toggle property with the alias `umbracoNaviHide` hides a page from menus. Umbraco's `IsVisible()` method checks it, so navigation code filters with `.Where(x => x.IsVisible())` (see [Razor Templates & Views](/notes/umbraco/razor-templates-and-views)). The page still exists and can be linked to.

## A "page not found" page

When a URL doesn't match any published page, Umbraco shows a plain 404 error. To show a friendly page instead:

1. Create a "Not Found" document type and template, then create and publish a **Page not found** page (tick `umbracoNaviHide` so it stays out of menus).
2. Copy the page's **key** (its `Guid`, shown on the page's Info tab) into `appsettings.json`:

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

Umbraco now renders that page, with a **404** status code, for every URL it can't find. On a multilingual site, add one entry per culture (`"Culture": "da-DK"`), keeping `"default"` as the fallback. Use the key rather than the integer id (`ContentId`): keys stay the same when content is copied between environments.

## The media library

The **Media** section stores images, PDFs and other files in folders. Content references media through a **Media Picker**, so one image can be used on many pages and replaced in one place.

- **Media types** define the fields for each kind of file (for example **alt text** for images). Make alt text mandatory for accessibility.
- **Image cropper:** editors set a **focal point** on each image, and templates ask for crops at the sizes they need (see [Performance, Caching & Security](/notes/umbraco/performance-caching-and-security)).
- In development, files live in `wwwroot/media`. In production they usually go in cloud storage. See [Deployment & Environments](/notes/umbraco/deployment-and-environments).

> **Warning:** files in the media library are **public** to anyone with the URL, even if no page links to them. Don't upload confidential documents there.

## Users, groups and permissions

Backoffice **users** belong to **user groups** (Administrators, Editors, Writers…). Groups decide:

- which **sections** a user can see,
- which **actions** they can take (create, publish, delete),
- and their **start nodes**: the part of the content and media trees they can work in.

A common set-up: Writers can save but not publish, and Editors review and publish. That's a simple approval workflow without any code.

## Quick recap

- The **content tree** sets the URLs; document type rules control what goes where.
- **Save** makes a draft, **publish** makes it live; preview shows drafts safely.
- Pages can be **scheduled**; every save is a **version** you can roll back to, and old versions are cleaned up.
- `umbracoNaviHide` plus `IsVisible()` hides pages from menus; renamed pages get automatic **redirects**.
- A friendly 404 page is a content page whose key is set in `Umbraco:CMS:Content:Error404Collection`.
- The **media library** holds reusable files with focal points; media URLs are public.
- **User groups** control sections, actions and start nodes.
