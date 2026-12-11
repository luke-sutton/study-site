# XSS & CSRF

> **Remember:** **Cross-site scripting (XSS)** gets an attacker's JavaScript running on **your** page, where it can do anything the user can. Stop it by **encoding output** (frameworks do this by default), avoiding raw-HTML features such as `innerHTML` and `v-html`, **sanitising** HTML you must render, and adding a **Content Security Policy**. **Cross-site request forgery (CSRF)** tricks a logged-in user's browser into sending a request to your site; stop it with **`SameSite` cookies** and **anti-forgery tokens**.

## Cross-site scripting (XSS)

XSS is injection into a web page. If user input is placed into HTML **as HTML**, the browser runs any script inside it, with the same power as your own code:

- read anything on the page and send it to the attacker,
- make requests as the user (change their email, transfer money),
- steal tokens from `localStorage`, or cookies that aren't `HttpOnly`,
- show a fake login form.

### Three kinds

| Kind | How the script arrives | Example |
|---|---|---|
| **Stored** | Saved in your database and shown to other users | A product review containing `<script>` |
| **Reflected** | Sent in a link and echoed straight back by the server | `/search?q=<script>…</script>` shows "Results for …" |
| **DOM-based** | Front-end JavaScript copies input (URL, `postMessage`) into the page | `el.innerHTML = location.hash.slice(1)` |

Stored XSS is the worst: one review attacks every visitor.

## Defence 1: encode output

**Encoding** (also called escaping) turns characters with special meaning in HTML into harmless text versions, so `<` is **displayed** as `<` instead of starting a tag:

```js
function escapeHtml(text) {
  return text
    .replaceAll('&', '&amp;')    // first, so we don't double-encode the others
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

const comment = '<img src=x onerror="alert(document.cookie)">'
console.log(escapeHtml(comment))
// &lt;img src=x onerror=&quot;alert(document.cookie)&quot;&gt;
```

```python
import html

comment = "<img src=x onerror=\"alert(document.cookie)\">"
print(html.escape(comment))
# &lt;img src=x onerror=&quot;alert(document.cookie)&quot;&gt;
```

```csharp
using System.Net;

string comment = "<img src=x onerror=\"alert(document.cookie)\">";
Console.WriteLine(WebUtility.HtmlEncode(comment));
// &lt;img src=x onerror=&quot;alert(document.cookie)&quot;&gt;
```

You rarely call these yourself, because **modern frameworks encode by default**:

| Framework | Safe by default | Raw HTML (dangerous) |
|---|---|---|
| Vue | `{{ comment }}` | `v-html="comment"` |
| React | `{comment}` | `dangerouslySetInnerHTML` |
| Razor (ASP.NET Core) | `@Model.Comment` | `@Html.Raw(Model.Comment)` |
| Jinja2 / Django templates | `{{ comment }}` | `{{ comment \| safe }}`, `mark_safe()` |
| Plain DOM | `el.textContent = comment` | `el.innerHTML = comment` |

> **Tip:** When reviewing code, search for the right-hand column. Each one needs a good reason and sanitised input.

### Context matters

HTML encoding protects text **between tags**. Other places need other care:

- **Inside a URL** (`<a :href="link">`): encoding doesn't stop `javascript:alert(1)`. Allow only `https:` (and maybe `mailto:`) links.
- **Inside `<script>` or an event attribute** (`onclick="…"`): don't put user data there at all; pass it via a `data-` attribute or a JSON block.
- **Inside CSS**: avoid user-controlled styles.

## Defence 2: sanitise HTML you must render

Sometimes you **do** want formatting: a rich-text editor, Markdown comments. Then **sanitise**: keep a small allow-list of safe tags (`<b>`, `<i>`, `<a href="https:…">`) and remove everything else, including `<script>`, event attributes (`onerror`) and `javascript:` links. Use a library; don't write your own regular expressions.

| Language | Library |
|---|---|
| JavaScript | **DOMPurify** (`DOMPurify.sanitize(html)`) |
| Python | **nh3** or **bleach** |
| C# | **HtmlSanitizer** (Ganss.Xss) |

## Defence 3: Content Security Policy

A **Content Security Policy** (CSP) is a response header telling the browser which scripts it may run. Even if an attacker gets a `<script>` into the page, the browser refuses it:

```http
Content-Security-Policy: default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'
```

This allows scripts only from your own domain, and blocks **inline** scripts and `onclick="…"` attributes. It's a **second** layer, not a replacement for encoding. See [HTTPS & Security Headers](/notes/security/https-and-security-headers).

## Defence 4: limit the damage

- Keep session cookies **`HttpOnly`**, so a script can't read them.
- Don't keep tokens in `localStorage`; any script on the page can read it.
- Ask for the password again before sensitive changes (email, password, payment details).

## Cross-site request forgery (CSRF)

Browsers automatically attach your cookies to requests sent to your site, **even when another site starts the request**. CSRF abuses that:

```html
<!-- On evil.example, which you visit while logged in to bank.example -->
<form action="https://bank.example/transfer" method="POST">
  <input type="hidden" name="to" value="attacker" />
  <input type="hidden" name="amount" value="1000" />
</form>
<script>document.forms[0].submit()</script>
```

Your browser sends the form **with your bank cookie**, so the bank sees a genuine-looking request from you. The attacker can't read the response, but they don't need to: the money has moved.

### Defences

| Defence | How it helps |
|---|---|
| **`SameSite=Lax`** (or `Strict`) cookies | The browser doesn't send the cookie on cross-site `POST`s, so the forged request arrives logged out. Modern browsers treat cookies without a `SameSite` attribute as `Lax`, but set it explicitly |
| **Anti-forgery tokens** | The server puts a random token in each form; a request without the matching token is rejected. The attacker's site can't read the token |
| **No state changes on `GET`** | `GET` requests should only read. `SameSite=Lax` still sends cookies on top-level `GET` links |
| **Check the `Origin` header** | Reject state-changing requests from origins you don't recognise |
| **Re-authenticate** | Ask for the password again for the most sensitive actions |

Frameworks build these in: ASP.NET Core MVC and Razor Pages add anti-forgery tokens to forms automatically, as do Django and Rails.

### Do APIs need CSRF protection?

It depends on **how the API authenticates**:

- **Bearer tokens in an `Authorization` header**: the browser never adds these automatically, so a forged request has no token. CSRF isn't a risk (but XSS can steal the token instead).
- **Cookies** (common for SPAs on the same site): CSRF **is** a risk. Use `SameSite` cookies plus an anti-forgery token or a custom header the attacker's form can't set (see [Vue Security & Authentication](/notes/vue/security-and-authentication)).

> **Note:** CORS doesn't stop CSRF. CORS controls whether a script on another site can **read** your response; a simple form `POST` is still **sent**.

## Clickjacking

Another site loads yours in an invisible `<iframe>` and tricks the user into clicking your "Delete account" button. Stop other sites framing you with:

```http
Content-Security-Policy: frame-ancestors 'none'
```

(The older header `X-Frame-Options: DENY` does the same.)

## Quick recap

- XSS = attacker's script runs on your page. Stored, reflected and DOM-based.
- Encode output (frameworks do it by default); be very careful with `v-html`, `innerHTML`, `Html.Raw`, `| safe`.
- Watch the context: only allow `https:` links; no user data inside scripts.
- Sanitise HTML you must render with a library (DOMPurify, nh3, HtmlSanitizer); add a CSP; keep cookies `HttpOnly`.
- CSRF = another site makes the user's browser send a request with their cookies.
- Defend with `SameSite` cookies, anti-forgery tokens, no state changes on `GET`, and `Origin` checks.
- Bearer-token APIs avoid CSRF; cookie-based APIs don't. CORS isn't a CSRF defence.
- Stop clickjacking with `frame-ancestors 'none'`.
