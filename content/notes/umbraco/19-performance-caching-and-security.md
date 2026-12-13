# Performance, Caching & Security

> **Remember:** Umbraco is fast when you read **published content from its cache** and avoid walking the whole tree. Cache shared pieces with **`CachedPartialAsync`**, serve images at the right size with **`GetCropUrl`**, and put media behind a CDN. For security: **keep Umbraco updated**, lock down the **backoffice** (strong passwords, two-factor, least privilege), restrict uploads, and protect any secrets and APIs.

## Where Umbraco sites get slow

| Cause | Fix |
|---|---|
| `IContentService` used to render pages | Use published content (`IPublishedContent`, models): it's cached in memory |
| `Descendants()` from the root on every request | Navigate from a known parent with `Children()`, or use a search index |
| The same menu or footer built on every page | `CachedPartialAsync` |
| Full-size photos sent to phones | Image crops at the size you need |
| Slow work in notification handlers | Queue it for a background service |
| Big, unpaginated lists | Paginate (`Skip`/`Take`) or use search |

Umbraco keeps published content in memory, so reading it is cheap. Most performance problems come from doing too much of it on every request.

## Caching partial views

`CachedPartialAsync` stores a partial's HTML and reuses it:

```cshtml
@await Html.CachedPartialAsync("navigation", home, TimeSpan.FromMinutes(10))
```

It has options to vary the cache by page (`cacheByPage: true`) or by member (`cacheByMember: true`). Umbraco clears these caches when content is published, so editors' changes still appear.

> **Gotcha:** never cache a partial that shows something personal (a member's name, a basket) without `cacheByMember: true`. Otherwise one visitor's details can be shown to everyone.

## Images

Umbraco resizes images on request with ImageSharp. Ask for the size the layout needs, and let editors' **focal points** decide the crop:

```cshtml
<img src="@Model.MainImage.GetCropUrl(width: 800, height: 450)" alt="@Model.MainImage.Name" />
```

- Resized images are cached on disk after the first request.
- Set `Umbraco:CMS:Imaging:HMACSecretKey` so image URLs are **signed**. Without it, anyone can request thousands of odd sizes and keep your server busy resizing.
- Use `srcset` for responsive images, and a CDN in front of media in production.

## Other speed-ups

- Bundle and minify your own CSS and JavaScript, and use `asp-append-version="true"` so browsers can cache them for a long time.
- Turn on response compression for your pages (the template disables .NET compression only for the backoffice's own pre-compressed files).
- Measure first: browser developer tools and the server's logs show which pages and queries are actually slow.

## Security basics

**Keep Umbraco updated.** Umbraco publishes security advisories and patch releases; apply patches promptly, and plan upgrades before your major version's support ends. An outdated CMS is one of the most common ways sites are compromised.

**Lock down the backoffice:**

- Give each person their own user, in a user group with only the sections and permissions they need, and **start nodes** limiting where they can work.
- Require strong passwords and set up **two-factor authentication** for backoffice users (Umbraco supports adding two-factor providers).
- Remove users who leave. Review the Administrators group regularly.
- Never commit the unattended install password or real connection strings; use User Secrets locally and the host's secret settings in production.

**Restrict uploads:** `Umbraco:CMS:Content:AllowedUploadedFileExtensions` (an allow-list) or `DisallowedUploadedFileExtensions` stops editors uploading files like `.exe` or `.svg` with scripts. Remember that media URLs are public.

**Protect the website:**

- HTTPS everywhere (`Umbraco:CMS:Global:UseHttps`), plus HSTS.
- Add security headers, including a Content Security Policy, to the **website's** pages. The backoffice needs its own, more relaxed policy, so apply a strict policy only to front-end requests.
- Forms: anti-forgery tokens (added by `BeginUmbracoForm`), validation, and spam protection (see [Surface Controllers & Forms](/notes/umbraco/surface-controllers-and-forms)).
- APIs: an API key or member authentication where content isn't public, and an allow-list of content types in the Delivery API.

**Watch what editors can put in pages:** rich text and block content are HTML written by editors. Limit the Rich Text Editor's toolbar and allowed elements, and only give "trusted" editors the ability to embed scripts or iframes.

See [The OWASP Top 10](/notes/security/owasp-top-10) for the wider picture.

## Quick recap

- Render from the published content cache; avoid `IContentService` and root-level `Descendants()` on the front end.
- `CachedPartialAsync` for shared pieces (vary by member for anything personal); queue slow work.
- Serve images with `GetCropUrl` at the size needed, sign image URLs with `HMACSecretKey`, and use a CDN.
- Keep Umbraco patched; give backoffice users least privilege, strong passwords and two-factor authentication.
- Restrict upload types, use HTTPS and security headers on the website, and protect APIs and secrets.
