# HTTP Requests & Responses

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

| Part | Request | Response |
|---|---|---|
| Start line | Method + path + version: `POST /api/orders HTTP/1.1` | Version + status: `HTTP/1.1 201 Created` |
| Headers | `Name: value` lines with extra information | Same |
| Blank line | Separates headers from the body | Same |
| Body | Optional: data being sent (JSON, form data) | Optional: the HTML, JSON, image… |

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

### Path parameters vs query strings

- **Path** identifies a resource: `/api/orders/981`.
- **Query string** filters, sorts or pages a list: `/api/orders?status=paid&page=2`.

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

## Trying requests yourself

```bash
curl -i https://example.com                                   # GET, show headers
curl -i -X POST https://httpbin.org/post \
     -H "Content-Type: application/json" -d '{"qty": 2}'     # POST with a JSON body
```

DevTools' **Network** tab shows the method, status, headers and body of every request. Tools like Postman, Bruno or a `.http` file in your IDE are handy for testing APIs.

## Quick recap

- Request = method + path + headers + optional body; response = status + headers + optional body.
- GET reads, POST creates, PUT replaces, PATCH updates part, DELETE removes.
- Know safe vs idempotent: GET/PUT/DELETE are idempotent, POST isn't.
- 2xx success, 3xx redirect, 4xx client error, 5xx server error.
- 401 = not logged in, 403 = logged in but not allowed.
