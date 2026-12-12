# CORS & the Same-Origin Policy

> **Remember:** The **same-origin policy** stops JavaScript on one origin reading responses from another. **CORS** headers let a server allow specific other origins. Non-simple requests send an `OPTIONS` **preflight** first. CORS is enforced by the **browser**, not the server.

## Same origin?

Two URLs have the same origin only if **scheme, host and port** all match:

| Compared with `https://app.example.com` | Same origin? |
|---|---|
| `https://app.example.com/orders` | ✅ Path doesn't matter |
| `http://app.example.com` | ❌ Different scheme |
| `https://api.example.com` | ❌ Different host |
| `https://app.example.com:8443` | ❌ Different port |

## Why the policy exists

Without it, any site you visit could use JavaScript to read your email or bank pages, because your browser would send your cookies along. The policy blocks **reading** the response; it doesn't stop the request being sent (that's what CSRF defences are for).

## How CORS works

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

## Common CORS errors

| Error says | Usually means |
|---|---|
| No `Access-Control-Allow-Origin` header | The API hasn't allowed your origin (or it crashed and the error page has no CORS headers) |
| Wildcard `*` not allowed with credentials | With cookies you must name the exact origin, not `*` |
| Method not allowed in preflight | Add it to `Access-Control-Allow-Methods` |

> **Tip:** In development, avoid CORS completely by having the dev server **proxy** `/api` to the back end (Vite's `server.proxy`), so the browser sees one origin.

> **Gotcha:** CORS isn't a security feature for your API. Tools like `curl` ignore it completely. It protects **users' browsers**; your API still needs authentication and authorisation.

## Quick recap

- Origin = scheme + host + port; all three must match.
- The browser blocks reading cross-origin responses unless the server sends CORS headers.
- Preflight `OPTIONS` for PUT/DELETE, JSON bodies and custom headers.
- No `*` with credentials; proxy `/api` in development.
- CORS protects users, not your API.
