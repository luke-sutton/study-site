# Web Security & Performance

> **Remember:** **Never trust input.** Encode output, parameterise queries, use HTTPS, and set secure cookies and headers.

## The big web vulnerabilities

### XSS — Cross-Site Scripting

Attacker gets their script to run on your page (e.g. a comment containing `<script>`).

- **Stored** (saved in DB), **Reflected** (from the URL), **DOM-based** (client JS writes untrusted data into the page).
- **Defences:** encode output (frameworks do by default), avoid `innerHTML`/`v-html`/`Html.Raw` with user data, sanitise HTML (DOMPurify), **Content Security Policy**, `HttpOnly` cookies.

### CSRF — Cross-Site Request Forgery

Another site makes the user's browser send a request to your site, using their cookies.

- **Defences:** `SameSite` cookies, anti-forgery tokens, require custom headers for APIs, don't change state with GET.

### SQL injection

User input becomes part of a SQL command.

```sql
-- Input: ' OR 1=1 --
SELECT * FROM Users WHERE Name = '' OR 1=1 --'
```

- **Defences:** **parameterised queries** / ORMs, least-privilege DB accounts, input validation.

### Others to know

| Attack | Short version | Defence |
|---|---|---|
| Clickjacking | Your site in an invisible iframe | `X-Frame-Options: DENY` / CSP `frame-ancestors` |
| Open redirect | `?returnUrl=evil.com` | Only redirect to local/allowed URLs |
| SSRF | Server tricked into requesting internal URLs | Allow-list outbound destinations |
| Broken access control | User reads another user's data by changing an ID | Check ownership on every request |
| Insecure deserialisation | Malicious payload executes on deserialise | Don't deserialise untrusted types |
| Brute force | Guessing passwords | Rate limiting, lockout, MFA |

The **OWASP Top 10** lists the most critical risks; **Broken Access Control** is currently #1.

## Security headers

```http
Content-Security-Policy: default-src 'self'; script-src 'self'; img-src 'self' data:
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=()
```

- **CSP** — allow-list where scripts/styles/images can load from. Strongest XSS mitigation.
- **HSTS** — force HTTPS for future visits.

## Passwords

- Hash with a **slow, salted** algorithm: **bcrypt**, **scrypt**, **Argon2**, PBKDF2.
- Never MD5/SHA-1/plain SHA-256 for passwords.
- **Hashing** is one-way; **encryption** is reversible with a key; **encoding** (Base64) is not security at all.

## HTTPS / TLS

TLS gives **encryption** (privacy), **integrity** (no tampering) and **authentication** (certificate proves the server's identity, signed by a trusted Certificate Authority).

Asymmetric crypto (public/private keys) is used in the handshake to agree a **symmetric** session key, which encrypts the actual traffic (faster).

## Performance: Core Web Vitals

| Metric | Measures | Good |
|---|---|---|
| **LCP** — Largest Contentful Paint | Loading: when the main content appears | ≤ 2.5 s |
| **INP** — Interaction to Next Paint | Responsiveness to input | ≤ 200 ms |
| **CLS** — Cumulative Layout Shift | Visual stability (things jumping) | ≤ 0.1 |

## Performance techniques

**Load less**

- Minify and compress (gzip / **Brotli**).
- Code-split and lazy-load routes and components.
- Tree-shake unused code.
- Modern image formats (**WebP**, **AVIF**), responsive images (`srcset`), `loading="lazy"`.

**Load smarter**

- Cache aggressively with fingerprinted filenames (`app.3f9a.js` + `max-age=1y, immutable`).
- Use a **CDN**.
- `<link rel="preload">` critical assets, `preconnect` to third-party origins.
- `defer` scripts; inline critical CSS.

**Render smarter**

- Set `width`/`height` (or `aspect-ratio`) on images to prevent CLS.
- Avoid long JS tasks (> 50 ms) — break them up.
- Virtualise long lists; debounce expensive handlers.
- Avoid **layout thrashing** (reading layout then writing styles in a loop).

## Browser storage & workers

- **Service Worker** — a script that sits between the page and the network: offline support, caching, push notifications (the core of a **PWA**).
- **Web Worker** — run heavy JS off the main thread.

## Quick recap

- XSS → encode + CSP. CSRF → SameSite + tokens. SQLi → parameterise.
- HTTPS + HSTS; slow salted password hashing.
- Core Web Vitals: LCP, INP, CLS.
- Ship less JS, compress, cache with fingerprints, lazy-load, use a CDN.
