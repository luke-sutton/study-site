# Security & Authentication

> **Remember:** **Authentication** = *who are you?* **Authorization** = *what are you allowed to do?* APIs usually authenticate with **JWT bearer tokens**; MVC apps with **cookies**. Either way: HTTPS everywhere, validate input, protect against CSRF and XSS, and keep secrets out of source control.

## Choosing an approach

| App type | Typical authentication | Main threats to handle |
|---|---|---|
| MVC / Razor app (server-rendered) | **Cookie** auth, often via **ASP.NET Core Identity** | CSRF, XSS, open redirects |
| API called by a SPA on the **same site** | Cookies (with `SameSite`) or the BFF pattern | CSRF, XSS |
| API called by mobile apps, other services, or SPAs on other domains | **JWT bearer tokens** from an identity provider (Entra ID, Auth0, Duende) | Token theft, CORS, overly long-lived tokens |

| | Cookies | JWT bearer tokens |
|---|---|---|
| Stored | Browser cookie, sent automatically | Sent in the `Authorization` header by the client |
| Revoking | Easy — clear the server session | Hard — tokens are valid until they expire (keep them short-lived) |
| Main risk | CSRF | XSS stealing a token stored in JavaScript-readable storage |

## ASP.NET Core Identity

A complete user system: registration, password hashing (PBKDF2), lockout, email confirmation, two-factor auth and external logins.

```csharp
builder.Services.AddDbContext<AppDbContext>(...);
builder.Services.AddIdentity<IdentityUser, IdentityRole>()
    .AddEntityFrameworkStores<AppDbContext>()
    .AddDefaultTokenProviders();

// For APIs (.NET 8+): ready-made /register, /login, /refresh endpoints
builder.Services.AddIdentityApiEndpoints<IdentityUser>().AddEntityFrameworkStores<AppDbContext>();
app.MapIdentityApi<IdentityUser>();
```

> **Tip:** Never store passwords yourself in plain text or with fast hashes like MD5/SHA-1 — let Identity (or your identity provider) do it.

## Authentication with cookies

```csharp
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(o => { o.LoginPath = "/Account/Login"; o.ExpireTimeSpan = TimeSpan.FromHours(8); });

// Sign in
var claims = new List<Claim> { new(ClaimTypes.Name, user.Email), new(ClaimTypes.Role, "Admin") };
await HttpContext.SignInAsync(new ClaimsPrincipal(new ClaimsIdentity(claims, "Cookies")));
```

**ASP.NET Core Identity** provides a full user system (registration, password hashing, lockout, 2FA, external logins) on top of this.

> **Tip:** Never store passwords yourself in plain text or with fast hashes like MD5/SHA-1. Identity uses PBKDF2 with salts.

## JWT bearer authentication

A **JWT** (JSON Web Token) is a signed token: `header.payload.signature` (Base64URL). The server checks the **signature**, so it can trust the claims without a database lookup.

```csharp
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.Authority = "https://login.example.com";   // identity provider
        o.Audience = "shop-api";
    });
builder.Services.AddAuthorization();

app.UseAuthentication();
app.UseAuthorization();
```

> **Warning:** A JWT payload is **encoded, not encrypted** — anyone can read it. Never put secrets in it. Keep access tokens short-lived and use refresh tokens.

### OAuth 2.0 and OpenID Connect

- **OAuth 2.0** — delegated **authorization**: an app gets an **access token** to call an API on the user's behalf.
- **OpenID Connect (OIDC)** — an **identity** layer on top, adding an **ID token** that says who the user is.
- Web apps and SPAs use the **Authorization Code flow with PKCE**; service-to-service calls use **Client Credentials**.

```csharp
// MVC app signing in with an external identity provider
builder.Services.AddAuthentication(o =>
{
    o.DefaultScheme = CookieAuthenticationDefaults.AuthenticationScheme;
    o.DefaultChallengeScheme = OpenIdConnectDefaults.AuthenticationScheme;
})
.AddCookie()
.AddOpenIdConnect(o =>
{
    o.Authority = "https://login.example.com";
    o.ClientId = builder.Configuration["Auth:ClientId"];
    o.ClientSecret = builder.Configuration["Auth:ClientSecret"];
    o.ResponseType = "code";        // authorization code flow (PKCE is on by default)
});
```

## Authorization

```csharp
[Authorize]                                 // must be logged in
[Authorize(Roles = "Admin")]                // role-based
[Authorize(Policy = "CanEditOrders")]       // policy-based
[AllowAnonymous]                            // opt out

builder.Services.AddAuthorizationBuilder()
    .AddPolicy("CanEditOrders", p => p.RequireClaim("permission", "orders:write"));

app.MapDelete("/orders/{id}", ...).RequireAuthorization("CanEditOrders");
```

**Claims** are key/value facts about the user (`sub`, `email`, `role`). Access via `User.FindFirst(ClaimTypes.NameIdentifier)`.


Resource-based checks ("can this user edit **this** order?") go in your handler or service — compare the order's owner with the current user's id. Missing ownership checks (**broken access control**) is the #1 OWASP risk.

## Anti-forgery (CSRF protection)

**CSRF** = a malicious site tricks a logged-in user's browser into submitting a form to your site (cookies are sent automatically).

- `<form asp-action="...">` includes a hidden `__RequestVerificationToken`.
- `[ValidateAntiForgeryToken]` on POST actions checks it.
- Or apply globally: `services.AddControllersWithViews(o => o.Filters.Add(new AutoValidateAntiforgeryTokenAttribute()))`.

## XSS protection

Razor encodes output: `@userInput` turns `<script>` into `&lt;script&gt;`. Only `@Html.Raw()` bypasses this — avoid it with user content (or sanitise first).

## Open redirects

After login, apps often redirect to a `returnUrl`. Use `LocalRedirect(returnUrl)` or check `Url.IsLocalUrl(returnUrl)` so attackers can't redirect users to a phishing site.

## CORS

Browsers block JS from calling a different **origin** (scheme + host + port) unless the server allows it.

```csharp
builder.Services.AddCors(o => o.AddPolicy("spa", p =>
    p.WithOrigins("https://app.example.com").AllowAnyHeader().AllowAnyMethod()));
app.UseCors("spa");
```

CORS is enforced by **browsers**, not servers — it doesn't protect your API from curl or other servers.

## Secrets management

| Environment | Store secrets in |
|---|---|
| Development | **User Secrets**: `dotnet user-secrets set "Auth:ClientSecret" "..."` |
| CI/CD | Pipeline secrets (GitHub Actions secrets) |
| Production | **Azure Key Vault** / AWS Secrets Manager, or environment variables |

Never commit secrets to `appsettings.json`. Prefer **managed identities** so the app needs no database password at all.

## Other security essentials

- **HTTPS** everywhere; `UseHsts()` in production.
- **Rate limiting**: `builder.Services.AddRateLimiter(...)` + `app.UseRateLimiter()`.
- **Validate input**, use DTOs, parameterised queries (EF does this).
- Store secrets in a vault, not `appsettings.json`.
- Return generic error messages in production — no stack traces.

## Error handling

```csharp
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");   // friendly error page
    app.UseHsts();
}
app.UseStatusCodePagesWithReExecute("/Home/Status/{0}");  // custom 404 page etc.
```

## Quick recap

- AuthN (who) before AuthZ (what); `UseAuthentication()` before `UseAuthorization()`.
- MVC: cookies / Identity; APIs: JWT bearer; external logins: OIDC with the code flow.
- Roles, policies and claims; check resource ownership in code.
- Anti-forgery tokens (CSRF), Razor encoding (XSS), `LocalRedirect`, explicit CORS origins.
- Secrets in User Secrets / Key Vault; HTTPS + HSTS; rate limiting; generic errors in production.
