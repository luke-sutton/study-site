# HTTP in Depth

> **Remember:** An HTTP message is **a start line + headers + an optional body**. Methods say *what to do*, status codes say *what happened*.

## Request and response

```http
POST /api/orders HTTP/1.1
Host: shop.example.com
Content-Type: application/json
Authorization: Bearer eyJhbGciOi...
Accept: application/json

{ "productId": 5, "qty": 2 }
```

```http
HTTP/1.1 201 Created
Content-Type: application/json
Location: /api/orders/981
Cache-Control: no-store

{ "id": 981, "status": "pending" }
```

## Methods

| Method | Purpose | Safe? | Idempotent? | Body? |
|---|---|---|---|---|
| `GET` | Read | ✅ | ✅ | No |
| `HEAD` | Like GET, headers only | ✅ | ✅ | No |
| `OPTIONS` | Ask what's allowed (CORS preflight) | ✅ | ✅ | No |
| `POST` | Create / process | ❌ | ❌ | Yes |
| `PUT` | Replace entirely | ❌ | ✅ | Yes |
| `PATCH` | Partial update | ❌ | ❌ (usually) | Yes |
| `DELETE` | Remove | ❌ | ✅ | Optional |

- **Safe** = doesn't change server state.
- **Idempotent** = doing it 1 time or 10 times has the same effect. (Safe to retry.)

## Status codes

| Range | Meaning |
|---|---|
| **1xx** | Informational (`101 Switching Protocols` for WebSockets) |
| **2xx** | Success |
| **3xx** | Redirection |
| **4xx** | Client error — *you* did something wrong |
| **5xx** | Server error — *we* did something wrong |

The ones to know:

| Code | Name | When |
|---|---|---|
| 200 | OK | General success |
| 201 | Created | Resource created (with `Location`) |
| 204 | No Content | Success, nothing to return |
| 301 | Moved Permanently | URL changed forever (SEO transfers) |
| 302 | Found | Temporary redirect |
| 304 | Not Modified | Cached copy is still valid |
| 307 / 308 | Temporary / Permanent Redirect | Like 302/301 but method must not change |
| 400 | Bad Request | Malformed or invalid input |
| 401 | Unauthorized | **Not authenticated** (who are you?) |
| 403 | Forbidden | Authenticated but **not allowed** |
| 404 | Not Found | No such resource |
| 405 | Method Not Allowed | e.g. DELETE on a read-only route |
| 409 | Conflict | State conflict (duplicate, version mismatch) |
| 422 | Unprocessable Content | Well-formed but semantically invalid |
| 429 | Too Many Requests | Rate limited |
| 500 | Internal Server Error | Unhandled server failure |
| 502 | Bad Gateway | Proxy got a bad response upstream |
| 503 | Service Unavailable | Overloaded / maintenance |
| 504 | Gateway Timeout | Proxy timed out waiting upstream |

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

## Caching

```http
Cache-Control: public, max-age=31536000, immutable    # fingerprinted static assets
Cache-Control: no-cache                               # store, but revalidate every time
Cache-Control: no-store                               # never store (sensitive data)
Cache-Control: private, max-age=60                    # browser only, not shared caches
```

> **Gotcha:** `no-cache` does **not** mean "don't cache". It means "check with the server before using". `no-store` means don't cache.

**Revalidation:** the server sends an `ETag: "abc"`. Next time the browser sends `If-None-Match: "abc"`. If unchanged, the server replies `304 Not Modified` with no body.

## CORS

The **same-origin policy** stops JS on `https://a.com` from reading responses from `https://b.com`. **CORS** lets `b.com` opt in.

- **Simple requests** (GET/POST with basic headers) are sent; the browser checks `Access-Control-Allow-Origin` on the response.
- **Preflighted requests** (PUT/DELETE, JSON content type, custom headers) first send an `OPTIONS` request asking permission.

```http
OPTIONS /api/orders
Origin: https://app.example.com
Access-Control-Request-Method: DELETE

HTTP/1.1 204 No Content
Access-Control-Allow-Origin: https://app.example.com
Access-Control-Allow-Methods: GET, POST, DELETE
Access-Control-Allow-Credentials: true
```

## REST vs GraphQL vs others

| Style | Idea |
|---|---|
| **REST** | Resources at URLs + HTTP methods. Simple, cacheable |
| **GraphQL** | One endpoint; client asks for exactly the fields it needs |
| **gRPC** | Binary (Protocol Buffers) over HTTP/2; fast service-to-service |
| **WebSockets** | Persistent two-way connection for real-time (chat, live updates) |
| **Server-Sent Events** | One-way server → client stream over HTTP |
| **Long polling** | Client holds a request open until there's news |

## Quick recap

- Methods: know safe vs idempotent.
- 401 = not logged in, 403 = logged in but not allowed.
- `no-cache` = revalidate; `no-store` = don't store.
- CORS preflight is an `OPTIONS` request.
