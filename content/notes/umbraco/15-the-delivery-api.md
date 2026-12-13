# The Delivery API

> **Remember:** The **Delivery API** serves published content as JSON, so a separate front end (Vue, a mobile app, another site) can use Umbraco **headless**. Turn it on with `.AddDeliveryApi()` and `DeliveryApi:Enabled`, then call `/umbraco/delivery/api/v2/content` to query and `/umbraco/delivery/api/v2/content/item/{path}` to fetch one page. Lock it down with an **API key** and an allow-list of content types.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Turn it on | `.AddDeliveryApi()` in `Program.cs` + `"DeliveryApi": { "Enabled": true }` |
| Keep some content types out | `DisallowedContentTypeAliases` (or `AllowedContentTypeAliases`) |
| Require a key | `"PublicAccess": false` + `ApiKey` (a secret); callers send the `Api-Key` header |
| Fetch one page by path | `GET /umbraco/delivery/api/v2/content/item/blog/hello-world/` |
| Query many items | `GET /umbraco/delivery/api/v2/content?fetch=children:/blog/&sort=updateDate:desc&take=10` |
| Get related items in one call | `expand=properties[mainImage]` |
| Ask for one language | The `Accept-Language` header |
| Get draft content (preview) | `Preview: true` + `Api-Key` headers |
| Call it from Vue | A small typed client (below) |

## Turn on the Delivery API

The template adds `.AddDeliveryApi()` to `Program.cs` when you pass `--use-delivery-api`. Then enable it in `appsettings.json`:

```json
{
  "Umbraco": {
    "CMS": {
      "DeliveryApi": {
        "Enabled": true,
        "PublicAccess": true,
        "DisallowedContentTypeAliases": ["contactPage"]
      }
    }
  }
}
```

| Setting | What it does |
|---|---|
| `Enabled` | Turns the API on (off by default) |
| `PublicAccess` | `true`: anyone can call it. `false`: callers must send the `Api-Key` header |
| `ApiKey` | The key for private access and for previewing drafts. It's a **secret**: keep it out of `appsettings.json` in Git |
| `DisallowedContentTypeAliases` / `AllowedContentTypeAliases` | Content types that are never exposed, or the only ones that are |

## Fetch one page

Ask for an item by its path (or by its key):

```http
GET /umbraco/delivery/api/v2/content/item/blog/hello-world/
```

```json
{
  "contentType": "blogPost",
  "name": "Hello world",
  "route": { "path": "/blog/hello-world/", "startItem": { "id": "a6b0358a-…", "path": "home" } },
  "id": "1d03d1ee-c2f6-414e-939c-6c2f503c1f4d",
  "properties": {
    "summary": "Our first post.",
    "bodyText": { "markup": "<p>Hi <strong>there</strong></p>", "blocks": [] },
    "publishDate": "2030-01-10T09:00:00",
    "tags": []
  }
}
```

The `id` is the content **key**, and every property is under `properties`, keyed by alias.

## Query many items

`/content` takes query parameters:

| Parameter | Example | Meaning |
|---|---|---|
| `fetch` | `children:/blog/` | Start from a page: its `children`, `descendants` or `ancestors` |
| `filter` | `contentType:blogPost` | Only items of a type (other built-in filters include `name`) |
| `sort` | `updateDate:desc` | Order by `name`, `createDate`, `updateDate`, `level`, `path` or `sortOrder` |
| `skip`, `take` | `skip=0&take=10` | Paging |
| `expand` | `properties[mainImage]` | Include the full linked item instead of just a reference |

```http
GET /umbraco/delivery/api/v2/content?filter=contentType:blogPost&sort=updateDate:desc&take=10
```

The response is `{ "total": 2, "items": [ … ] }`.

> **Note:** filtering and sorting use the **DeliveryApiContentIndex**, so they only work on built-in fields unless you add your own filter or sort handlers in C#. To sort posts by your own `publishDate` property, write a custom sort handler, or sort the results in the front end.

## Send the right headers

| Header | Use |
|---|---|
| `Start-Item` | Which site root to use when there are several (its path or key) |
| `Accept-Language` | Which culture to return on a multilingual site |
| `Api-Key` | Required when `PublicAccess` is `false`, and for preview |
| `Preview: true` | Return draft content (needs the API key), for a front end's preview mode |

## Call it from a Vue front end

```ts
// A small typed client for Umbraco's Delivery API
export interface ApiContent<TProps> {
  id: string
  name: string
  contentType: string
  route: { path: string }
  properties: TProps
}

export interface BlogPostProps {
  summary: string
  publishDate: string
  bodyText: { markup: string }
}

interface PagedResult<T> {
  total: number
  items: T[]
}

const base = 'https://cms.example.com/umbraco/delivery/api/v2'

export async function latestPosts(take = 10): Promise<ApiContent<BlogPostProps>[]> {
  const params = new URLSearchParams({ filter: 'contentType:blogPost', sort: 'updateDate:desc', take: String(take) })
  const res = await fetch(`${base}/content?${params}`)
  if (!res.ok) throw new Error(`Delivery API returned ${res.status}`)
  const data: PagedResult<ApiContent<BlogPostProps>> = await res.json()
  return data.items
}

export async function pageByPath<TProps>(path: string): Promise<ApiContent<TProps> | null> {
  const res = await fetch(`${base}/content/item${path}`)
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Delivery API returned ${res.status}`)
  return res.json()
}
```

A Vue router catch-all route can call `pageByPath(route.path)` and pick a component by `contentType`, so editors control the site's pages and URLs from Umbraco.

> **Warning:** `bodyText.markup` is HTML written by editors. Rendering it with `v-html` trusts it completely. That's usually fine for content from your own editors, but sanitise it (for example with DOMPurify) if less trusted people can edit content. See [XSS & CSRF](/notes/security/xss-and-csrf).

## How it works

### Media and other APIs

- `/umbraco/delivery/api/v2/media` and `/media/item/{path}` return media, including crop URLs.
- **Members** can be authorised to see protected content through the API (it supports member sign-in with OpenID Connect).
- The **Management API** (`/umbraco/management/api/v1/…`) is a different API: it powers the backoffice and is for managing content, not for front ends.

## Quick recap

- The Delivery API serves published content as JSON for headless front ends; enable it with `.AddDeliveryApi()` and `DeliveryApi:Enabled`.
- `/content/item/{path}` fetches one page; `/content?fetch=&filter=&sort=&take=` queries many.
- Built-in filters and sorts only; add handlers in C# for your own properties.
- Use `Start-Item`, `Accept-Language`, `Api-Key` and `Preview` headers as needed.
- Restrict exposed types, keep the API key secret, and sanitise rich text if editors aren't fully trusted.
