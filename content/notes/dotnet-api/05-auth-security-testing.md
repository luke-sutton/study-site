# Auth, Security, Caching & Testing

> **Remember:** **Authentication** = *who are you?* **Authorization** = *what are you allowed to do?*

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

| | Cookies | JWT bearer tokens |
|---|---|---|
| Stored | Browser cookie (sent automatically) | Usually memory / `Authorization` header |
| Best for | Server-rendered apps, same-site SPAs | APIs, mobile, service-to-service |
| Risks | CSRF (mitigate with SameSite / anti-forgery) | XSS theft if stored in localStorage |

**OAuth 2.0** = delegated *authorization* (access tokens). **OpenID Connect** = an identity layer on top of OAuth 2.0 (adds the *ID token* for authentication).

## CORS

Browsers block JS from calling a different **origin** (scheme + host + port) unless the server allows it.

```csharp
builder.Services.AddCors(o => o.AddPolicy("spa", p =>
    p.WithOrigins("https://app.example.com").AllowAnyHeader().AllowAnyMethod()));
app.UseCors("spa");
```

CORS is enforced by **browsers**, not servers — it doesn't protect your API from curl or other servers.

## Other security essentials

- **HTTPS** everywhere; `UseHsts()` in production.
- **Rate limiting**: `builder.Services.AddRateLimiter(...)` + `app.UseRateLimiter()`.
- **Validate input**, use DTOs, parameterised queries (EF does this).
- Store secrets in a vault, not `appsettings.json`.
- Return generic error messages in production — no stack traces.

## Caching

| Type | API | Notes |
|---|---|---|
| In-memory | `IMemoryCache` | Per server; lost on restart |
| Distributed | `IDistributedCache` (Redis, SQL) | Shared between servers |
| Hybrid | `HybridCache` (.NET 9) | In-memory + distributed, stampede protection |
| Output caching | `app.UseOutputCache()`, `.CacheOutput()` | Caches whole responses on the server |
| Response caching | `Cache-Control` headers | Lets clients/proxies cache |

```csharp
var product = await cache.GetOrCreateAsync($"product:{id}", async entry =>
{
    entry.AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5);
    return await db.Products.FindAsync(id);
});
```

## Background work

```csharp
public class CleanupWorker(IServiceScopeFactory scopes) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        while (!ct.IsCancellationRequested)
        {
            using var scope = scopes.CreateScope();
            // use scoped services...
            await Task.Delay(TimeSpan.FromHours(1), ct);
        }
    }
}
```

## Health checks

```csharp
builder.Services.AddHealthChecks().AddDbContextCheck<AppDbContext>();
app.MapHealthChecks("/health");
```

## Testing

- **Unit tests** (xUnit / NUnit / MSTest) — test services in isolation with mocks (Moq, NSubstitute).
- **Integration tests** — `WebApplicationFactory<Program>` spins up the app in memory and gives you an `HttpClient`.

```csharp
public class ProductsTests(WebApplicationFactory<Program> factory) : IClassFixture<WebApplicationFactory<Program>>
{
    [Fact]
    public async Task Get_returns_ok()
    {
        var client = factory.CreateClient();
        var res = await client.GetAsync("/api/products");
        res.EnsureSuccessStatusCode();
    }
}
```

Use Testcontainers for a real database in integration tests rather than the EF in-memory provider (which doesn't behave like a relational DB).

## Quick recap

- AuthN (who) before AuthZ (what). JWTs are signed, not encrypted.
- Policies and claims for fine-grained permissions.
- CORS is a browser rule; configure allowed origins explicitly.
- `IMemoryCache`/`IDistributedCache`/`HybridCache`; output caching for whole responses.
- `WebApplicationFactory` for integration tests.
