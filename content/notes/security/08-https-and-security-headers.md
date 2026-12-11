# HTTPS & Security Headers

> **Remember:** **HTTPS** (HTTP over **TLS**) encrypts traffic, proves it hasn't been changed, and proves the server is who it says it is. Use it **everywhere**, redirect HTTP to HTTPS, and add **HSTS** so browsers never use plain HTTP again. **Security headers** tell the browser to protect your users: **CSP** limits scripts, `X-Content-Type-Options: nosniff` stops content-type guessing, `frame-ancestors` stops clickjacking, and cookie flags keep sessions safe.

## What HTTPS gives you

On plain HTTP, anyone between the user and your server (public Wi-Fi, a compromised router, an internet provider) can **read** and **change** the traffic. TLS fixes three things:

| Property | Means | Without it |
|---|---|---|
| **Confidentiality** | Traffic is encrypted | Passwords and cookies are readable on café Wi-Fi |
| **Integrity** | Changes are detected | Someone injects adverts or malware into your pages |
| **Authenticity** | The certificate proves which server you reached | A fake site pretends to be yours |

A **certificate** links your domain to a public key, signed by a **certificate authority** that browsers trust. **Let's Encrypt** issues them free, and most hosts (Netlify, Azure App Service, Cloudflare, Vercel) set them up and renew them automatically.

> **Note:** HTTPS protects data **in transit**. It doesn't make the server itself secure, or protect data **at rest** in the database. You need both.

## HTTPS everywhere

- Serve **every** page over HTTPS, not just login and checkout. A session cookie sent once over HTTP can be stolen.
- **Redirect** `http://` to `https://` (301).
- Mark cookies **`Secure`** so they're never sent over HTTP.
- Use HTTPS for calls **between** your own services too, and to your database where possible.
- Don't load scripts, images or fonts over HTTP on an HTTPS page ("mixed content"); browsers block or warn.

### HSTS: never use HTTP again

A redirect still means the **first** request goes over HTTP, where it could be intercepted. **HTTP Strict Transport Security** tells the browser: "for the next year, only ever use HTTPS for this site":

```http
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

After one visit, the browser upgrades every request itself. Don't send HSTS from `localhost`, and only add `includeSubDomains` when **every** subdomain supports HTTPS.

## Security headers

These response headers switch on browser protections. Each line is cheap to add:

| Header | Example value | Protects against |
|---|---|---|
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | Downgrade to HTTP |
| `Content-Security-Policy` | `default-src 'self'; object-src 'none'; frame-ancestors 'none'` | XSS (scripts from elsewhere, inline scripts), clickjacking |
| `X-Content-Type-Options` | `nosniff` | The browser treating an uploaded "image" as a script |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Leaking full URLs (with IDs or tokens) to other sites |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` | Embedded content using device features |
| `X-Frame-Options` | `DENY` | Clickjacking in old browsers (CSP `frame-ancestors` replaces it) |

And **remove** headers that advertise your software and version (`Server`, `X-Powered-By`). They don't stop an attack, but they make an attacker's job easier.

### Adding them

Each framework can add headers to every response with a small piece of middleware:

```js
import express from 'express'

const app = express()
app.disable('x-powered-by')                      // don't advertise the framework

app.use((req, res, next) => {
  res.set({
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
    'Content-Security-Policy': "default-src 'self'; object-src 'none'; frame-ancestors 'none'",
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  })
  next()
})
```

```python
from flask import Flask

app = Flask(__name__)


@app.after_request
def add_security_headers(response):
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    response.headers["Content-Security-Policy"] = "default-src 'self'; object-src 'none'; frame-ancestors 'none'"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    return response
```

```csharp
var builder = WebApplication.CreateBuilder(args);
builder.WebHost.ConfigureKestrel(o => o.AddServerHeader = false);   // don't advertise the server
builder.Services.AddHsts(o => { o.MaxAge = TimeSpan.FromDays(365); o.IncludeSubDomains = true; });

var app = builder.Build();

if (!app.Environment.IsDevelopment())
    app.UseHsts();                       // Strict-Transport-Security
app.UseHttpsRedirection();               // http:// → https://

app.Use(async (context, next) =>
{
    var headers = context.Response.Headers;
    headers.ContentSecurityPolicy = "default-src 'self'; object-src 'none'; frame-ancestors 'none'";
    headers.XContentTypeOptions = "nosniff";
    headers["Referrer-Policy"] = "strict-origin-when-cross-origin";
    headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()";
    await next();
});
```

Libraries do the same with sensible defaults: **helmet** (Express), **django-csp** and Django's `SecurityMiddleware`, **NetEscapades.AspNetCore.SecurityHeaders** (.NET).

For a static site (such as a Vue app on Netlify), set them in the host's configuration instead:

```text
# public/_headers (Netlify)
/*
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  Content-Security-Policy: default-src 'self'; object-src 'none'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
```

## Content Security Policy in more detail

CSP is the most powerful header and the trickiest. It lists where each kind of resource may come from:

| Directive | Controls | Example |
|---|---|---|
| `default-src` | Anything not listed separately | `'self'` (your own domain only) |
| `script-src` | JavaScript | `'self' https://js.stripe.com` |
| `style-src` | CSS | `'self'` |
| `img-src` | Images | `'self' data: https://images.example-cdn.com` |
| `connect-src` | `fetch`, WebSocket | `'self' https://api.example.com` |
| `frame-ancestors` | Who may frame **your** page | `'none'` |
| `object-src` | Plugins (`<object>`, `<embed>`) | `'none'` |

Tips for adding one to an existing site:

- Start with **`Content-Security-Policy-Report-Only`**: the browser reports violations (in DevTools, or to a reporting URL) without blocking, so you can see what would break.
- Avoid `'unsafe-inline'` and `'unsafe-eval'` for scripts; they remove most of the protection. Move inline scripts into files, or use a **nonce** (a random value per response) for the few that must stay.
- Vite-built Vue apps work well with `script-src 'self'`, because the build produces separate script files.

## Checking your headers

```bash
curl -sI https://example.com | grep -iE "strict-transport|content-security|x-content-type|referrer-policy"
```

Online scanners such as Mozilla's **HTTP Observatory** grade a site's headers and explain what's missing. DevTools → **Network** → a request → **Headers** shows them too.

## A word on CORS

**CORS** is often mistaken for a security feature you **add**. It's the opposite: browsers block scripts on other sites from **reading** your API's responses by default (the **same-origin policy**), and CORS headers **relax** that for origins you choose.

- Only allow the specific origins of your own front ends.
- Never combine `Access-Control-Allow-Origin: *` with credentials, or reflect back whatever `Origin` the request sends.
- CORS doesn't stop requests being **sent** (see [XSS & CSRF](/notes/security/xss-and-csrf)), and it doesn't protect your API from non-browser clients like `curl`. Authentication and authorisation do that.

## Quick recap

- TLS gives confidentiality, integrity and authenticity. Use HTTPS for everything, with free automatic certificates.
- Redirect HTTP to HTTPS, mark cookies `Secure`, and add HSTS so browsers stop trying HTTP.
- Key headers: HSTS, CSP, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'`; remove `Server`/`X-Powered-By`.
- Add them with middleware, a library like helmet, or the host's config (`_headers`).
- Roll out CSP with Report-Only first; avoid `'unsafe-inline'`.
- CORS relaxes the same-origin policy; keep it to known origins.
