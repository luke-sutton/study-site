# HTTP Headers & Caching

> **Remember:** Headers carry extra information about a request or response: format, credentials, caching rules, compression. `Cache-Control` decides what may be cached and for how long; `no-cache` means "revalidate", `no-store` means "never store".

## Important headers

| Header | Direction | Purpose |
|---|---|---|
| `Content-Type` | both | Body format: `application/json`, `text/html; charset=utf-8` |
| `Accept` | request | Formats the client wants (content negotiation) |
| `Authorization` | request | Credentials, e.g. `Bearer <token>` |
| `Cookie` / `Set-Cookie` | req / resp | Session state |
| `Cache-Control` | both | Caching rules |
| `ETag` / `If-None-Match` | resp / req | Validate cached copies (→ 304) |
| `Location` | response | Redirect target or new resource URL |
| `Origin` | request | Where a cross-origin request came from |
| `Access-Control-Allow-Origin` | response | CORS permission |
| `Content-Encoding` | response | Compression: `gzip`, `br` |
| `User-Agent` | request | Client software |

## Content negotiation

The client says what it can handle and the server picks:

```http
Accept: application/json
Accept-Language: en-GB, en;q=0.8
Accept-Encoding: gzip, br
```

The response says what it chose with `Content-Type`, `Content-Language` and `Content-Encoding`.

## Compression

Text (HTML, CSS, JS, JSON) shrinks a lot when compressed. Servers send `Content-Encoding: br` (**Brotli**) or `gzip` when the browser's `Accept-Encoding` allows it. Most hosts do this automatically.

## Caching

```http
Cache-Control: public, max-age=31536000, immutable    # fingerprinted static assets
Cache-Control: no-cache                               # store, but revalidate every time
Cache-Control: no-store                               # never store (sensitive data)
Cache-Control: private, max-age=60                    # browser only, not shared caches
```

> **Gotcha:** `no-cache` does **not** mean "don't cache". It means "check with the server before using". `no-store` means don't cache.

**Revalidation:** the server sends an `ETag: "abc"`. Next time the browser sends `If-None-Match: "abc"`. If unchanged, the server replies `304 Not Modified` with no body. `Last-Modified` and `If-Modified-Since` work the same way, using a date instead of a version tag.

### Where things are cached

| Cache | Shared? | Example |
|---|---|---|
| Browser cache | No: one user | Your CSS file on your laptop |
| CDN / proxy | Yes: many users | A CDN edge server in London |
| Server-side cache | Yes | Redis, in-memory caches in the app |

> **Tip:** Give built files a **fingerprint** in their name (`app.3f9a.js`) and cache them for a year with `immutable`. A new build gets a new name, so users never see stale files. Keep `index.html` on `no-cache` so it always points to the latest files.

## Quick recap

- `Content-Type` = body format; `Accept` = what the client wants; `Authorization` = credentials.
- Compression with Brotli/gzip via `Accept-Encoding` / `Content-Encoding`.
- `Cache-Control: max-age`, `no-cache` (revalidate), `no-store` (never), `private`/`public`.
- `ETag` + `If-None-Match` → `304 Not Modified`.
- Fingerprinted files + long `max-age`; `index.html` revalidated.
