# Sign-in & Security

> **Remember:** **Authentication** finds out **who** is calling (401 if it can't); **authorisation** decides what they may do (403). An API reads a **bearer token** (usually a **JWT**) with `AddJwtBearer()`. Protect endpoints with `.RequireAuthorization()` (Minimal API) or `[Authorize]` (controller), using **roles** and **policies**, and check **ownership** in code. `UseAuthentication()` comes before `UseAuthorization()`. Add **CORS** for browser front ends, **HTTPS**, and **rate limiting** with status 429.

## Cheat sheet

| I want to… | Minimal API | Controller |
|---|---|---|
| Accept JWTs | `AddAuthentication().AddJwtBearer(o => { o.Authority = …; o.Audience = …; })` | Same |
| Turn it on | `app.UseAuthentication(); app.UseAuthorization();` (in that order) | Same |
| Make a test token | `dotnet user-jwts create --name ann --role Admin` | Same |
| Require a signed-in caller | `.RequireAuthorization()` | `[Authorize]` |
| …for a whole group / controller | `app.MapGroup("/account").RequireAuthorization()` | `[Authorize]` on the class |
| Let one endpoint be public | `.AllowAnonymous()` | `[AllowAnonymous]` |
| Require a role | `.RequireAuthorization(p => p.RequireRole("Admin"))` | `[Authorize(Roles = "Admin")]` |
| Use a named policy | `.RequireAuthorization("CanEditProducts")` | `[Authorize(Policy = "CanEditProducts")]` |
| Secure everything by default | `SetFallbackPolicy(…RequireAuthenticatedUser()…)` | Same |
| Know who's calling | A `ClaimsPrincipal user` parameter | The `User` property |
| Get the user's id | `user.FindFirstValue(ClaimTypes.NameIdentifier)` | `User.FindFirstValue(ClaimTypes.NameIdentifier)` |
| Only show the caller's own data | Filter by user id; 404 if not theirs | Same |
| Store users myself | `AddIdentityApiEndpoints<IdentityUser>()` + `app.MapIdentityApi<IdentityUser>()` | Same |
| Let a browser app on another site call me | `AddCors(…WithOrigins(…))` + `app.UseCors("Frontend")` | Same (or `[EnableCors("Frontend")]`) |
| Limit requests | `AddRateLimiter(…)`, `.RequireRateLimiting("login")` | `[EnableRateLimiting("login")]` |

## Accept tokens from an identity provider

Most APIs check **JWTs** issued by an identity provider (Microsoft Entra ID, Auth0, Okta, Keycloak…):

```bash
dotnet add package Microsoft.AspNetCore.Authentication.JwtBearer
```

```csharp
// Program.cs
using Microsoft.AspNetCore.Authentication.JwtBearer;

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.Authority = "https://login.example.com";   // the identity provider: issuer and signing keys come from here
        o.Audience = "shop-api";                     // tokens must be meant for this API
    });
builder.Services.AddAuthorization();

var app = builder.Build();
app.UseAuthentication();   // reads the token and sets the user
app.UseAuthorization();    // checks each endpoint's rules
```

For each request, the handler checks the token's **signature**, **issuer** (`iss`), **audience** (`aud`) and **expiry** (`exp`). If any check fails, the caller is anonymous, and a protected endpoint returns 401 with a `WWW-Authenticate: Bearer error="invalid_token"` header saying why.

> **Warning:** Swap `UseAuthentication()` and `UseAuthorization()` and every protected endpoint returns 401, even with a valid token.

## Make test tokens in development

`dotnet user-jwts` creates a signing key in your [User Secrets](/notes/dotnet-api/configuration-and-environments#keep-secrets-out-of-git) and prints tokens signed with it:

```bash
dotnet user-jwts create --name ann --role Admin
# Token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…
```

It also writes the issuer and audiences to `appsettings.Development.json` under `Authentication:Schemes:Bearer`, which `AddJwtBearer()` reads with no options at all:

```csharp
builder.Services.AddAuthentication().AddJwtBearer();   // settings come from configuration
```

```bash
curl -H "Authorization: Bearer eyJhbGciOi…" http://localhost:5256/me
```

## Require a signed-in caller

**Minimal API:** `RequireAuthorization()` on an endpoint or a group; `AllowAnonymous()` opts one back out:

```csharp
app.MapGet("/products", GetProducts);                                  // anyone
app.MapGet("/orders", GetMyOrders).RequireAuthorization();             // any signed-in caller

var account = app.MapGroup("/account").RequireAuthorization();         // every endpoint in the group
account.MapGet("/profile", GetProfile);
account.MapPost("/help", AskForHelp).AllowAnonymous();
```

**Controller:** `[Authorize]` on the class or an action; `[AllowAnonymous]` opts out:

```csharp
using Microsoft.AspNetCore.Authorization;

[ApiController]
[Route("api/orders")]
[Authorize]                                   // every action needs a signed-in caller
public class OrdersController : ControllerBase
{
    [HttpGet]
    public IActionResult Mine() => Ok();

    [HttpGet("opening-hours")]
    [AllowAnonymous]
    public IActionResult OpeningHours() => Ok("9–5");
}
```

> **Tip:** Forgetting to protect one new endpoint is an easy mistake. A **fallback policy** makes every endpoint (and every controller action) require a signed-in user unless it says otherwise:

```csharp
builder.Services.AddAuthorizationBuilder()
    .SetFallbackPolicy(new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build());
```

## Allow only some roles or permissions

A **role** check is simple. A **policy** is a named set of requirements, defined once and used in many places:

```csharp
// Program.cs
builder.Services.AddAuthorizationBuilder()
    .AddPolicy("CanEditProducts", p => p.RequireClaim("permission", "products:write"))
    .AddPolicy("Staff", p => p.RequireRole("Admin", "Support"));   // either role
```

**Minimal API:**

```csharp
app.MapGet("/admin/reports", GetReports).RequireAuthorization(p => p.RequireRole("Admin"));
app.MapDelete("/products/{id:int}", DeleteProduct).RequireAuthorization("CanEditProducts");
```

**Controller:**

```csharp
[HttpGet("reports")]
[Authorize(Roles = "Admin")]
public IActionResult Reports() => Ok();

[HttpDelete("{id:int}")]
[Authorize(Policy = "CanEditProducts")]
public IActionResult Delete(int id) => NoContent();
```

```text
DELETE /products/1   no token                         → 401 (WWW-Authenticate: Bearer)
DELETE /products/1   token without products:write     → 403
DELETE /products/1   token with products:write        → 204
```

Both errors have an **empty body** by default. With `AddProblemDetails()` and `app.UseStatusCodePages()` ([Errors & Logging](/notes/dotnet-api/errors-and-logging)) they become Problem Details JSON like your other errors.

## Find out who's calling

**Minimal API:** ask for a **`ClaimsPrincipal`** parameter:

```csharp
using System.Security.Claims;

app.MapGet("/me", (ClaimsPrincipal user) => new
{
    id = user.FindFirstValue(ClaimTypes.NameIdentifier),   // the token's "sub"
    name = user.Identity?.Name,
    isAdmin = user.IsInRole("Admin"),
}).RequireAuthorization();
```

**Controller:** the **`User`** property:

```csharp
[HttpGet("me")]
[Authorize]
public object Me() => new
{
    id = User.FindFirstValue(ClaimTypes.NameIdentifier),
    name = User.Identity?.Name,
    isAdmin = User.IsInRole("Admin"),
};
```

> **Gotcha:** By default, the JWT handler **renames** some standard claims to long .NET names: `sub` becomes `ClaimTypes.NameIdentifier` and `role` becomes `ClaimTypes.Role`. So `FindFirstValue("sub")` returns `null`. Use the `ClaimTypes` constants, or set `o.MapInboundClaims = false` to keep the token's names (and then `o.TokenValidationParameters.RoleClaimType = "role"` so role checks still work).

## Only let people see their own data

Roles say what **kind** of caller this is. They can't say whether order 42 belongs to **this** caller. Check that in the query:

**Minimal API:**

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

**Controller:**

```csharp
[HttpGet("{id:int}")]
public async Task<ActionResult<OrderDto>> Get(int id)
{
    var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
    var order = await db.Orders
        .Where(o => o.Id == id && o.CustomerId == userId)
        .Select(o => new OrderDto(o.Id, o.Total))
        .FirstOrDefaultAsync();

    return order is null ? NotFound() : order;
}
```

Returning **404** for someone else's order (rather than 403) doesn't even confirm it exists. Missing ownership checks, called **broken access control** or IDOR, are the most common serious API flaw (see [Authorisation & Access Control](/notes/security/authorisation-and-access-control)).

## Store users yourself

If the API must keep its own user accounts, **ASP.NET Core Identity** hashes passwords properly, locks out repeated failures and can add two-factor authentication. Its API endpoints give you `/register`, `/login`, `/refresh` and more, for either style:

```csharp
// dotnet add package Microsoft.AspNetCore.Identity.EntityFrameworkCore
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;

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

The access token is ASP.NET Core's own format, not a JWT: only this API can read it. Send it as `Authorization: Bearer …`; `[Authorize]` and `RequireAuthorization()` accept it.

> **Tip:** Never store passwords yourself, in plain text or with fast hashes like MD5 or SHA-256. Identity (or your identity provider) uses a slow, salted hash (see [Passwords & Authentication](/notes/security/passwords-and-authentication)).

## Let a browser front end on another site call the API

Browsers stop JavaScript on one **origin** (scheme + host + port) from reading responses from another, unless the API allows it. If your Vue app on `https://shop.example.com` calls `https://api.example.com`, add a **CORS** policy:

```csharp
// Program.cs
builder.Services.AddCors(o => o.AddPolicy("Frontend", p => p
    .WithOrigins(builder.Configuration.GetSection("AllowedOrigins").Get<string[]>()!)   // exact origins, never "*" with credentials
    .AllowAnyHeader()
    .AllowAnyMethod()
    .WithExposedHeaders("X-Total-Count")));      // custom response headers the front end may read

var app = builder.Build();
app.UseCors("Frontend");   // before authentication and the endpoints
```

That applies to every endpoint in both styles. To use a policy only on some, call `app.UseCors()` with no name and add `.RequireCors("Frontend")` (Minimal API) or `[EnableCors("Frontend")]` (controller).

The browser first sends a **preflight** `OPTIONS` request; the API answers with `Access-Control-Allow-Origin: https://shop.example.com`, and only then does the browser send the real request.

> **Note:** CORS is enforced by **browsers** only. It doesn't stop `curl`, Postman or another server, so it never replaces authentication. See [CORS & the Same-Origin Policy](/notes/web-fundamentals/cors-and-the-same-origin-policy).

For a browser front end, don't keep tokens in `localStorage` (any XSS can steal them). Prefer an identity provider's library that keeps them in memory, or the **BFF** pattern: a small server on the front end's own site with an `HttpOnly` cookie. The Vue side is covered in [Sign-in & Security](/notes/vue/sign-in-and-security) in Vue.

## Limit how often callers can call

**Rate limiting** stops one caller hammering an endpoint, such as guessing passwords:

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
```

```csharp
// Minimal API
app.MapPost("/login", Login).RequireRateLimiting("login");

// Controller
[HttpPost("login")]
[EnableRateLimiting("login")]
public IActionResult Login(LoginRequest request) => …;
```

> **Gotcha:** Without the `RejectionStatusCode` line, rejected requests get **503 Service Unavailable**, the default. That tells clients your server is broken rather than "slow down", so always set 429.

## Force HTTPS

```csharp
if (!app.Environment.IsDevelopment())
{
    app.UseHsts();             // tell browsers to refuse plain HTTP for this site
}
app.UseHttpsRedirection();     // HTTP → HTTPS
```

Many hosts end HTTPS at a load balancer in front of the app; it still counts.

## How it works

### Authentication, authorisation, 401 and 403

| | Question | Fails with |
|---|---|---|
| **Authentication** | Who is calling? Is their token genuine and in date? | **401 Unauthorized** (really "unauthenticated"): no token, or a bad one |
| **Authorisation** | Is this caller allowed to do **this**? | **403 Forbidden**: we know who you are, and the answer is no |

### Bearer tokens and JWTs

A browser visiting a website sends a **cookie** automatically. API callers usually send a **bearer token** in a header instead:

```http
GET /orders HTTP/1.1
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0MiIsInJvbGUiOiJBZG1pbiJ9.Xb3…
```

"Bearer" means whoever holds the token can use it, so it must only travel over **HTTPS** and should expire quickly. Most are **JWTs**: three Base64URL parts, `header.payload.signature`:

```json
{ "sub": "42", "name": "ann@example.com", "role": "Admin", "aud": "shop-api", "iss": "https://login.example.com", "exp": 1797105700 }
```

The payload holds **claims** (facts about the caller: `sub` is the user id, `exp` the expiry). The **signature** proves who issued the token and that nobody changed it, so the API can trust the claims **without a database lookup**.

> **Warning:** A JWT payload is **encoded, not encrypted**: anyone holding the token can read it. Never put secrets or personal data in it.

### Where tokens come from

| Option | How it works | Good for |
|---|---|---|
| An **identity provider** (Entra ID, Auth0, Okta, Keycloak, Duende IdentityServer) | Users sign in there; it issues JWTs your API checks | Most real apps: they handle passwords, MFA, social logins |
| **ASP.NET Core Identity's API endpoints** | Your API stores users and has `/register` and `/login` | Small apps that must keep their own accounts |
| `dotnet user-jwts` | Test tokens on your machine | Development only |

Signing in with an identity provider uses **OAuth 2.0** (an app gets an **access token** to call an API) and **OpenID Connect** (adds an **ID token** saying who the user is). Front ends use the **authorisation code flow with PKCE**; one service calling another uses **client credentials**. Your API's part is the same either way: check the access token.

### Other essentials

- **Validate all input** and use parameterised queries: [Input Validation](/notes/dotnet-api/input-validation).
- **Safe errors:** Problem Details without stack traces in production ([Errors & Logging](/notes/dotnet-api/errors-and-logging)).
- **Secrets** (signing keys, client secrets, connection strings) never in Git ([Configuration & Environments](/notes/dotnet-api/configuration-and-environments)).
- **Short-lived access tokens** with refresh tokens, so a stolen token isn't useful for long.

## Quick recap

- Authentication = who (401); authorisation = allowed (403). `UseAuthentication()` before `UseAuthorization()`.
- `AddJwtBearer` with `Authority` and `Audience`; `dotnet user-jwts` for development tokens.
- Minimal API: `RequireAuthorization()`, `AllowAnonymous()`, on endpoints or groups. Controller: `[Authorize]`, `[Authorize(Roles/Policy)]`, `[AllowAnonymous]`.
- Named policies in `AddAuthorizationBuilder()`; a fallback policy to secure everything by default.
- Caller: `ClaimsPrincipal` parameter or the `User` property; `sub` arrives as `ClaimTypes.NameIdentifier`.
- Filter by the caller's id for their own data, and return 404 for anyone else's.
- `MapIdentityApi` to store users yourself; CORS with exact origins; rate limiting with 429; HTTPS + HSTS.
