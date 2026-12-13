# Security & Authentication

> **Remember:** **Authentication** finds out **who** is calling; **authorisation** decides what they may do. An API usually reads a **bearer token** (often a **JWT**) from the `Authorization` header with `AddJwtBearer()`. Protect endpoints with `RequireAuthorization()` or `[Authorize]`, using **roles** and **policies**, and check **ownership** in code. **401** means "who are you?", **403** means "not allowed". Add **CORS** for browser front ends, **HTTPS**, **rate limiting** and safe error messages.

## Authentication, authorisation, 401 and 403

| | Question | Fails with |
|---|---|---|
| **Authentication** | Who is calling? Is their token genuine and in date? | **401 Unauthorized** (really "unauthenticated"): no token, or a bad one |
| **Authorisation** | Is this caller allowed to do **this**? | **403 Forbidden**: we know who you are, and the answer is no |

The middleware for both must be in this order (see [Dependency Injection & Middleware](/notes/dotnet-api/dependency-injection-and-middleware)):

```csharp
app.UseAuthentication();   // reads the token and sets the user
app.UseAuthorization();    // checks the endpoint's rules against that user
```

Swap them and every protected endpoint returns 401, even with a valid token.

## How an API knows who's calling

A browser visiting a website sends a **cookie** automatically. API callers (a Vue app, a mobile app, another service) usually send a **bearer token** in a header instead:

```http
GET /orders HTTP/1.1
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0MiIsInJvbGUiOiJBZG1pbiJ9.Xb3…
```

"Bearer" means whoever holds the token can use it, so it must only travel over **HTTPS** and should expire quickly.

### JSON Web Tokens (JWTs)

Most bearer tokens are **JWTs**: three Base64URL parts separated by dots, `header.payload.signature`.

```json
{ "sub": "42", "name": "ann@example.com", "role": "Admin", "aud": "shop-api", "iss": "https://login.example.com", "exp": 1797105700 }
```

The payload holds **claims** (facts about the caller: `sub` is the user ID, `exp` the expiry time). The **signature** proves who issued the token and that nobody changed it, so the API can trust the claims **without a database lookup**.

> **Warning:** A JWT payload is **encoded, not encrypted**: anyone holding the token can read it (paste one into jwt.io). Never put secrets or personal data in it.

### Where tokens come from

| Option | How it works | Good for |
|---|---|---|
| An **identity provider** (Microsoft Entra ID, Auth0, Okta, Keycloak, Duende IdentityServer) | Users sign in there; it issues JWTs your API checks | Most real apps: they handle passwords, MFA, social logins |
| **ASP.NET Core Identity's API endpoints** | Your API stores users and has `/register` and `/login` endpoints | Small apps that must keep their own user accounts |
| `dotnet user-jwts` | Makes test tokens on your machine | Development only |

Signing in with an identity provider uses **OAuth 2.0** (an app gets an **access token** to call an API) and **OpenID Connect** (adds an **ID token** saying who the user is). Front ends use the **authorisation code flow with PKCE**; one service calling another uses **client credentials**. Your API's part is the same either way: check the access token.

## Checking JWTs with `AddJwtBearer`

```bash
dotnet add package Microsoft.AspNetCore.Authentication.JwtBearer
```

```csharp
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.Authority = "https://login.example.com";   // the identity provider: issuer and signing keys come from here
        o.Audience = "shop-api";                     // tokens must be meant for this API
    });
builder.Services.AddAuthorization();

var app = builder.Build();
app.UseAuthentication();
app.UseAuthorization();
```

For each request, the handler checks the token's **signature**, **issuer** (`iss`), **audience** (`aud`) and **expiry** (`exp`). If any check fails, the caller is anonymous, and a protected endpoint returns 401 with a `WWW-Authenticate: Bearer error="invalid_token"` header saying why.

### Test tokens in development

`dotnet user-jwts` creates a signing key in your [User Secrets](/notes/dotnet-api/configuration-and-environment-variables) and prints tokens signed with it:

```bash
dotnet user-jwts create --name ann --role Admin
# Token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…
```

It also adds the issuer and audiences to `appsettings.Development.json` under `Authentication:Schemes:Bearer`, which `AddJwtBearer()` reads with no options at all:

```csharp
builder.Services.AddAuthentication().AddJwtBearer();   // settings come from configuration
```

```bash
curl -H "Authorization: Bearer eyJhbGciOi…" http://localhost:5256/me
# {"name":"ann","id":"ann","admin":true}
```

## Protecting endpoints

```csharp
app.MapGet("/products", GetProducts);                                  // anyone
app.MapGet("/orders", GetMyOrders).RequireAuthorization();             // any signed-in caller
app.MapGet("/admin/reports", GetReports).RequireAuthorization(p => p.RequireRole("Admin"));

var account = app.MapGroup("/account").RequireAuthorization();         // every endpoint in the group
account.MapGet("/profile", GetProfile);
account.MapPost("/help", AskForHelp).AllowAnonymous();                 // opt one back out
```

Controllers use attributes for the same rules:

```csharp
[ApiController]
[Route("api/orders")]
[Authorize]                                   // every action needs a signed-in caller
public class OrdersController : ControllerBase
{
    [HttpGet]                                 public IActionResult Mine() => Ok();
    [HttpDelete("{id:int}")] [Authorize(Roles = "Admin")] public IActionResult Delete(int id) => NoContent();
    [HttpGet("open")] [AllowAnonymous]        public IActionResult OpeningHours() => Ok();
}
```

> **Tip:** Forgetting `RequireAuthorization()` on one new endpoint is an easy mistake. A **fallback policy** makes every endpoint require a signed-in user unless it says `AllowAnonymous()`.

```csharp
builder.Services.AddAuthorizationBuilder()
    .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());
```

## Reading the caller's claims

Ask for a `ClaimsPrincipal` parameter (in a controller it's the `User` property):

```csharp
app.MapGet("/me", (ClaimsPrincipal user) => new
{
    id = user.FindFirstValue(ClaimTypes.NameIdentifier),   // the token's "sub"
    name = user.Identity?.Name,
    isAdmin = user.IsInRole("Admin"),
}).RequireAuthorization();
```

> **Gotcha:** By default, the JWT handler **renames** some standard claims to long .NET names: `sub` becomes `ClaimTypes.NameIdentifier` and `role` becomes `ClaimTypes.Role`. So `user.FindFirstValue("sub")` returns `null`. Use the `ClaimTypes` constants, or set `o.MapInboundClaims = false` to keep the names from the token (and then `o.TokenValidationParameters.RoleClaimType = "role"` so role checks still work).

## Roles and policies

A **role** check is simple: `RequireRole("Admin")`. A **policy** is a named set of requirements, defined once and used in many places:

```csharp
builder.Services.AddAuthorizationBuilder()
    .AddPolicy("CanEditProducts", p => p.RequireClaim("permission", "products:write"))
    .AddPolicy("Staff", p => p.RequireRole("Admin", "Support"));   // either role

app.MapDelete("/products/{id:int}", DeleteProduct).RequireAuthorization("CanEditProducts");
// or on a controller action: [Authorize(Policy = "CanEditProducts")]
```

```text
DELETE /products/1   no token                         → 401 (WWW-Authenticate: Bearer)
DELETE /products/1   token without products:write     → 403
DELETE /products/1   token with products:write        → 204
```

Both errors have an **empty body** by default. With `AddProblemDetails()` and `app.UseStatusCodePages()` (from [Dependency Injection & Middleware](/notes/dotnet-api/dependency-injection-and-middleware)) they become Problem Details JSON (`"title": "Unauthorized"`, `"status": 401`) like your other errors, which front ends can handle the same way.

## Checking ownership

Roles say what **kind** of caller this is. They can't say whether order 42 belongs to **this** caller. Check that in the endpoint or service:

```csharp
app.MapGet("/orders/{id:int}", async Task<Results<Ok<OrderDto>, NotFound>> (int id, ClaimsPrincipal user, ShopDb db) =>
{
    var userId = user.FindFirstValue(ClaimTypes.NameIdentifier);
    var order = await db.Orders
        .Where(o => o.Id == id && o.CustomerId == userId)        // only the caller's own orders
        .Select(o => new OrderDto(o.Id, o.Total))
        .FirstOrDefaultAsync();

    return order is null ? TypedResults.NotFound() : TypedResults.Ok(order);
}).RequireAuthorization();
```

Returning **404** for someone else's order (rather than 403) doesn't even confirm it exists. Missing ownership checks, called **broken access control** or IDOR, are the most common serious API flaw (see [Authorisation & Access Control](/notes/security/authorisation-and-access-control)).

## Running your own sign-in: Identity API endpoints

If the API must store its own users, **ASP.NET Core Identity** hashes passwords properly, locks out repeated failures and can add two-factor authentication. Its API endpoints give you `/register`, `/login`, `/refresh` and more:

```csharp
// dotnet add package Microsoft.AspNetCore.Identity.EntityFrameworkCore
builder.Services.AddDbContext<AppDb>(o => o.UseSqlServer(builder.Configuration.GetConnectionString("Shop")));
builder.Services.AddAuthorization();
builder.Services.AddIdentityApiEndpoints<IdentityUser>()
    .AddEntityFrameworkStores<AppDb>();

var app = builder.Build();
app.MapIdentityApi<IdentityUser>();

public class AppDb(DbContextOptions<AppDb> options) : IdentityDbContext<IdentityUser>(options);
```

```text
POST /register  {"email":"ann@example.com","password":"S3cure!pass"}   → 200
POST /login     {"email":"ann@example.com","password":"S3cure!pass"}
              → 200 {"tokenType":"Bearer","accessToken":"CfDJ8…","expiresIn":3600,"refreshToken":"CfDJ8…"}
```

The access token is ASP.NET Core's own format, not a JWT: only this API can read it. Send it as `Authorization: Bearer …` like any other token. Weak passwords get a 400 listing what's missing.

> **Tip:** Never store passwords yourself, in plain text or with fast hashes like MD5 or SHA-256. Identity (or your identity provider) uses a slow, salted hash for you (see [Passwords & Authentication](/notes/security/passwords-and-authentication)).

## CORS: letting a front end on another site call you

Browsers stop JavaScript on one **origin** (scheme + host + port) from reading responses from another, unless the API says it's allowed. If your Vue app on `https://shop.example.com` calls `https://api.example.com`, the API needs a CORS policy:

```csharp
builder.Services.AddCors(o => o.AddPolicy("Frontend", p => p
    .WithOrigins("https://shop.example.com")   // exact origins, never "*" with credentials
    .AllowAnyHeader()
    .AllowAnyMethod()));

var app = builder.Build();
app.UseCors("Frontend");   // before authentication and your endpoints
```

The browser first sends a **preflight** `OPTIONS` request; the API answers with `Access-Control-Allow-Origin: https://shop.example.com`, and only then does the browser send the real request. An origin not on the list gets no CORS headers, so the browser blocks it.

> **Note:** CORS is enforced by **browsers** only. It doesn't stop `curl`, Postman or another server calling your API, so it's never a replacement for authentication. See [CORS & the Same-Origin Policy](/notes/web-fundamentals/cors-and-the-same-origin-policy).

### Tokens in browser apps

A token kept in `localStorage` can be stolen by any script that runs on the page (XSS). For a browser front end, prefer one of these:

- an identity provider's library that keeps tokens in memory and refreshes them,
- the **BFF** (backend-for-frontend) pattern: a small server on the front end's own site signs the user in with a secure, `HttpOnly` cookie and attaches the token when it calls the API.

The Vue side is covered in [Security & Authentication](/notes/vue/security-and-authentication) in Vue.

## Other essentials

- **HTTPS everywhere:** `UseHttpsRedirection()`, plus `UseHsts()` outside Development so browsers refuse plain HTTP. Many hosts end HTTPS at a load balancer in front of the app; it still counts.
- **Rate limiting** stops one caller hammering an endpoint, such as guessing passwords. Over the limit, they get **429 Too Many Requests**:

```csharp
using Microsoft.AspNetCore.RateLimiting;

builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddFixedWindowLimiter("login", w =>
    {
        w.PermitLimit = 5;                    // 5 requests…
        w.Window = TimeSpan.FromMinutes(1);   // …per minute
    });
});

app.UseRateLimiter();
app.MapPost("/login", Login).RequireRateLimiting("login");
```

> **Gotcha:** Without the `RejectionStatusCode` line, rejected requests get **503 Service Unavailable**, the rate limiter's default. That tells clients your server is broken rather than "slow down", so always set it to 429.

- **Validate all input** and use parameterised queries (EF Core does): [Input Validation](/notes/dotnet-api/input-validation).
- **Safe errors:** Problem Details without stack traces in production ([Dependency Injection & Middleware](/notes/dotnet-api/dependency-injection-and-middleware)).
- **Secrets** (signing keys, client secrets, connection strings) in User Secrets locally and environment variables or a vault in production, never in Git.
- **Short-lived access tokens** (minutes to an hour) with refresh tokens, so a stolen token isn't useful for long.

## Quick recap

- Authentication = who (401 when missing or invalid); authorisation = allowed (403). `UseAuthentication()` before `UseAuthorization()`.
- APIs read bearer tokens from the `Authorization` header; JWTs are signed, readable, and checked for signature, issuer, audience and expiry.
- `AddJwtBearer` with `Authority` and `Audience`; `dotnet user-jwts` for development tokens.
- `RequireAuthorization()`, `[Authorize]`, `AllowAnonymous()`; roles and named policies; a fallback policy to secure by default.
- `sub` arrives as `ClaimTypes.NameIdentifier`; check ownership in code and return 404 for other people's data.
- Identity API endpoints (`MapIdentityApi`) when you must store users yourself.
- CORS with exact origins for browser front ends; HTTPS, HSTS, rate limiting (set 429: the default is 503), safe errors and secrets out of Git.
