# Cookies, Sessions & Storage

> **Remember:** HTTP is **stateless**, so each request stands alone. Servers remember users with **cookies** (sent automatically on every request) or **tokens** (sent in a header). Browsers can also store data locally in `localStorage`, `sessionStorage` and IndexedDB, which are never sent to the server.

## Why state needs help

HTTP is **stateless** — each request stands alone. To remember users, servers use:

- **Cookies** — the server sets `Set-Cookie`; the browser sends `Cookie` back on later requests.
- **Tokens** — e.g. a JWT in an `Authorization: Bearer ...` header.

```http
Set-Cookie: session=abc123; HttpOnly; Secure; SameSite=Lax; Max-Age=3600; Path=/
```

| Cookie flag | Effect |
|---|---|
| `HttpOnly` | JavaScript can't read it (protects against XSS theft) |
| `Secure` | Only sent over HTTPS |
| `SameSite=Strict/Lax/None` | Controls sending on cross-site requests (CSRF protection) |
| `Max-Age` / `Expires` | Lifetime; without them it's a session cookie |

The browser sends back only `name=value` pairs, all in one header: `Cookie: session=abc123; theme=dark`. The attributes stay in the browser.

### `SameSite` values

| Value | Sent when a request starts on another site? |
|---|---|
| `Strict` | Never, not even when the user follows a link to your site |
| `Lax` | Only on top-level navigations with `GET` (following a link); not on cross-site form `POST`s, iframes or `fetch` calls. The usual choice for session cookies |
| `None` | Always. The cookie **must** also be `Secure`, or the browser rejects it |

## Sessions vs tokens

| | Server-side session | Token (e.g. JWT) |
|---|---|---|
| What the browser holds | A random session ID in a cookie | A signed token with the user's details |
| Where the data lives | On the server (memory, Redis, database) | Inside the token |
| Logging out | Delete the session on the server | Hard to revoke before it expires |
| Typical use | Traditional web apps, same-site SPAs | APIs, mobile apps, service-to-service |

For a browser app on the same site as its API, an `HttpOnly` session cookie is usually the safest choice. See [Passwords & Authentication](/notes/security/passwords-and-authentication).

## Storage in the browser

| | Lifetime | Approx. size | Sent to server? | Access |
|---|---|---|---|---|
| Cookies | Configurable | 4 KB each | **Yes**, every request | JS (unless `HttpOnly`) and server |
| `localStorage` | Until cleared | ~5 MB | No | JS, synchronous, strings only |
| `sessionStorage` | Until the tab closes | ~5 MB | No | JS |
| IndexedDB | Until cleared | Large | No | JS, asynchronous, structured data |
| Cache Storage | Until cleared | Large | No | Service workers |

```js
localStorage.setItem('theme', 'dark')
const theme = localStorage.getItem('theme')          // 'dark'
localStorage.setItem('cart', JSON.stringify(cart))   // only strings: use JSON for objects
```

> **Warning:** Any script on the page can read `localStorage`, so an XSS bug can steal what's in it. Don't keep session tokens there; prefer `HttpOnly` cookies.

## Quick recap

- HTTP is stateless; cookies and tokens add memory between requests.
- Cookies: `HttpOnly` (no JS access), `Secure` (HTTPS only), `SameSite` (cross-site rules).
- Sessions keep data on the server; tokens carry it with them.
- `localStorage` persists, `sessionStorage` lasts for the tab, IndexedDB holds large structured data.
- Never put secrets in storage that JavaScript can read.
