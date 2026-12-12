# Web Security

> **Remember:** **Never trust input.** Encode output, parameterise queries, use HTTPS, and set secure cookies and headers. The [Security](/notes/security/getting-started) topic covers each area in depth.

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

## Quick recap

- XSS → encode output + CSP + `HttpOnly` cookies.
- CSRF → `SameSite` cookies + anti-forgery tokens; no state changes on GET.
- SQL injection → parameterised queries.
- Security headers: CSP, HSTS, `nosniff`, frame protection.
- Slow salted password hashing; HTTPS everywhere.
