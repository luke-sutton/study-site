# Security & Authentication

> **Remember:** **Authentication** = *who are you?* **Authorisation** = *what may you do?* MVC apps sign users in with an encrypted **cookie**, usually through **ASP.NET Core Identity** (registration, password hashing, lockout, 2FA) or an external provider via **OpenID Connect**. `[Authorize]` sends anonymous users to the **login page** and signed-in users without permission to **Access Denied**. Protect every form with **anti-forgery tokens** (CSRF), rely on Razor's **encoding** (XSS), only redirect to **local URLs**, and use HTTPS everywhere.

## How cookie sign-in works

```text
1. GET /Products/Create            ─▶ [Authorize]: not signed in ─▶ 302 /Account/Login?ReturnUrl=%2FProducts%2FCreate
2. POST /Account/Login (form)      ─▶ password checked ─▶ Set-Cookie: .AspNetCore.Cookies=CfDJ8… (encrypted)
                                   ─▶ 302 back to /Products/Create
3. GET /Products/Create + cookie   ─▶ authentication middleware decrypts it ─▶ User is known ─▶ page shown
```

The cookie holds the user's **claims** (facts such as name, id and roles), encrypted and signed by ASP.NET Core's **Data Protection** system, so users can't read or change it. The browser sends it with every request automatically, and `UseAuthentication()` turns it back into `HttpContext.User` (`User` in controllers and views).

## Choosing an approach

| Approach | Use when |
|---|---|
| **ASP.NET Core Identity** | Your app keeps its own user accounts (sign-up, passwords, "forgot password"). The usual choice |
| **External login (OpenID Connect)** | Users sign in with a work or social account: Microsoft Entra ID, Google, Auth0 |
| **Plain cookie authentication** | You check credentials yourself (a tiny internal tool, or learning how it works) |

All three end up with the same cookie and the same `[Authorize]` checks.

## ASP.NET Core Identity

The quickest start is the template with individual accounts:

```bash
dotnet new mvc --auth Individual -o Shop
```

It adds a database (SQLite by default), the Identity tables in a migration, ready-made **Register**, **Log in**, **Log out** and **Manage account** pages, and a `_LoginPartial.cshtml` in the layout. The key lines in `Program.cs`:

```csharp
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlite(connectionString));

builder.Services.AddDefaultIdentity<IdentityUser>(options => options.SignIn.RequireConfirmedAccount = true)
    .AddRoles<IdentityRole>()                       // add this line to use roles
    .AddEntityFrameworkStores<ApplicationDbContext>();
builder.Services.AddControllersWithViews();

// …
app.MapControllerRoute(name: "default", pattern: "{controller=Home}/{action=Index}/{id?}");
app.MapRazorPages();                                // the Identity pages are Razor Pages
```

- `ApplicationDbContext` inherits `IdentityDbContext`, which adds the `AspNetUsers`, `AspNetRoles` and related tables. Your own `DbSet`s can live in the same context.
- The pages live at `/Identity/Account/Login`, `/Identity/Account/Register` and so on, and `[Authorize]` redirects there.
- Passwords are **hashed** (PBKDF2 with a salt), never stored. Lockout after failed attempts, email confirmation, two-factor authentication and external logins are built in.
- `RequireConfirmedAccount = true` means users must click a link in an email before they can sign in, so you need a real email sender (see [Files & Email](/notes/dotnet-mvc/files-and-email)).
- To change how the pages look, **scaffold** them into your project (Visual Studio and Rider: *Add → New Scaffolded Item → Identity*) and edit the generated Razor files.

In your own code, `UserManager<IdentityUser>` and `SignInManager<IdentityUser>` do the work:

```csharp
public class AdminUsersController(UserManager<IdentityUser> users) : Controller
{
    public async Task<IActionResult> MakeAdmin(string email)
    {
        var user = await users.FindByEmailAsync(email);
        if (user is null) return NotFound();
        await users.AddToRoleAsync(user, "Admin");
        return RedirectToAction("Index");
    }
}
```

> **Tip:** Never store passwords yourself, and never with fast hashes such as MD5 or SHA-1. Let Identity (or your identity provider) do it. See [Passwords & Authentication](/notes/security/passwords-and-authentication).

## Cookie authentication by hand

Seeing the moving parts helps you understand Identity. Register the cookie handler:

```csharp
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(o =>
    {
        o.LoginPath = "/Account/Login";              // where [Authorize] sends anonymous users
        o.AccessDeniedPath = "/Account/AccessDenied"; // signed in, but not allowed
        o.ExpireTimeSpan = TimeSpan.FromHours(8);
        o.SlidingExpiration = true;
    });
builder.Services.AddAuthorization();

// …
app.UseAuthentication();
app.UseAuthorization();
```

Then sign in after checking the password, and sign out with a POST:

```csharp
public class AccountController(IAccountService accounts) : Controller
{
    [HttpPost]
    [AllowAnonymous]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Login(LoginViewModel model)
    {
        if (!ModelState.IsValid) return View(model);

        var user = await accounts.CheckPasswordAsync(model.Email, model.Password);
        if (user is null)
        {
            ModelState.AddModelError("", "Email or password is wrong.");   // shown by the summary
            return View(model);
        }

        var claims = new List<Claim>
        {
            new(ClaimTypes.Name, user.Value.Email),
            new(ClaimTypes.Role, user.Value.Role),
        };
        var identity = new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme);
        await HttpContext.SignInAsync(new ClaimsPrincipal(identity));   // writes the auth cookie

        if (Url.IsLocalUrl(model.ReturnUrl))             // only ever redirect within this site
            return Redirect(model.ReturnUrl);
        return RedirectToAction("Index", "Home");
    }

    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Logout()
    {
        await HttpContext.SignOutAsync();                // deletes the cookie
        return RedirectToAction("Index", "Home");
    }
}
```

The login form posts `ReturnUrl` back in a hidden field (`<input asp-for="ReturnUrl" type="hidden" />`), so the user lands on the page they first asked for. The error message doesn't say **which** of email or password was wrong, so attackers can't use the form to find out which emails have accounts.

> **Note:** Log out with a **POST** form, not a link. A GET link can be triggered by any `<img>` tag on another site.

## Authorisation: who may see what

```csharp
[Authorize]                                       // every action needs a signed-in user
public class OrdersController(AppDbContext db) : Controller
{
    public IActionResult Index() => View();

    [Authorize(Roles = "Admin")]                  // and must be in the Admin role
    public IActionResult All() => View();

    [Authorize(Policy = "CanRefund")]
    public IActionResult Refunds() => View();

    [AllowAnonymous]                              // opt out for this action
    public IActionResult Help() => View();
}
```

| Situation | Result |
|---|---|
| Not signed in, `[Authorize]` action | **302** to the login page with `?ReturnUrl=…` |
| Signed in, but not in the role or policy | **302** to the Access Denied page (`AccessDeniedPath`) |
| `[AllowAnonymous]` | Anyone, even inside an `[Authorize]` controller |

**Policies** name a rule once and reuse it:

```csharp
builder.Services.AddAuthorizationBuilder()
    .AddPolicy("CanRefund", p => p.RequireRole("Admin", "Support"))
    .AddPolicy("Staff", p => p.RequireClaim("employee_id"));
```

To make the whole site **private by default**, set a fallback policy; then only pages marked `[AllowAnonymous]` (such as the login page) are public:

```csharp
builder.Services.AddAuthorization(options =>
{
    options.FallbackPolicy = new AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser()
        .Build();
});
```

### In views

```cshtml
@if (User.Identity?.IsAuthenticated == true)
{
    <p>Signed in as @User.Identity.Name</p>
}
@if (User.IsInRole("Admin"))
{
    <a asp-controller="Admin" asp-action="Index">Admin</a>
}
```

Hiding a link is only **tidiness**, not security: the action behind it still needs its own `[Authorize]`.

### "Is this **their** order?"

Roles answer "may this kind of user see orders?", not "may Ann see order 42?". Check ownership in the query:

```csharp
// GET /Orders/Details/5
public async Task<IActionResult> Details(int id)
{
    var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);
    var order = await db.Orders.FirstOrDefaultAsync(o => o.Id == id && o.OwnerId == userId);
    if (order is null) return NotFound();     // someone else's order looks the same as a missing one
    return View(order);
}
```

Forgetting this check, so that changing the number in the URL shows someone else's data, is **broken access control**, the top risk in the OWASP Top 10 (see [Authorisation & Access Control](/notes/security/authorisation-and-access-control)).

## External sign-in with OpenID Connect

To let users sign in with an identity provider, the app keeps the cookie for its own session and sends sign-in to the provider:

```csharp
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
    o.ClientSecret = builder.Configuration["Auth:ClientSecret"];   // a secret: User Secrets / vault
    o.ResponseType = "code";        // authorization code flow (PKCE is on by default)
});
```

**OAuth 2.0** handles delegated *access*; **OpenID Connect** adds *identity* (an ID token saying who the user is) on top. Web apps use the **authorization code flow with PKCE**.

## CSRF: anti-forgery tokens

**Cross-site request forgery**: a page on another site contains a hidden form that posts to `https://yourshop.example/Account/Delete`. The victim's browser sends your sign-in cookie along with it, so without protection the request looks genuine.

ASP.NET Core's defence:

- `<form method="post">` built with tag helpers includes a hidden `__RequestVerificationToken` (and a matching cookie).
- `[ValidateAntiForgeryToken]` on the action rejects a POST without a valid token with **400 Bad Request**. The attacker's page can't read your token, so it can't forge one.
- Better still, turn it on for **every** unsafe request (POST, PUT, DELETE…) so you can't forget one:

```csharp
builder.Services.AddControllersWithViews(o =>
    o.Filters.Add(new AutoValidateAntiforgeryTokenAttribute()));
```

`SameSite=Lax` cookies (the default for the auth cookie) add a second layer: browsers don't send them on cross-site POSTs.

## XSS: let Razor encode

**Cross-site scripting**: an attacker stores `<script>…</script>` in a product review, and it runs in every visitor's browser. Razor **HTML-encodes** everything written with `@`, so `@review.Text` shows the text harmlessly as `&lt;script&gt;…`.

- Only `@Html.Raw(...)` skips encoding. Never use it on user input without an HTML sanitiser.
- Don't paste user data into inline `<script>` blocks or `onclick` attributes; put it in a `data-` attribute and read it from JavaScript.
- The auth cookie is `HttpOnly`, so even a successful XSS can't read it with JavaScript.

See [XSS & CSRF](/notes/security/xss-and-csrf).

## Open redirects

After login the app redirects to `ReturnUrl`. If it redirected anywhere, a phishing email could link to `/Account/Login?ReturnUrl=https://evil.example`, and your real login page would send users on to a fake one. Only redirect to **local** URLs:

```csharp
if (Url.IsLocalUrl(returnUrl)) return Redirect(returnUrl);
return RedirectToAction("Index", "Home");
```

`LocalRedirect(returnUrl)` also refuses other sites, but it **throws an exception** (a 500) for them, so checking with `Url.IsLocalUrl` gives a friendlier result.

## Cookie and transport settings

```csharp
builder.Services.ConfigureApplicationCookie(o =>    // Identity's cookie; use AddCookie(o => …) without Identity
{
    o.Cookie.HttpOnly = true;                              // JavaScript can't read it
    o.Cookie.SecurePolicy = CookieSecurePolicy.Always;     // HTTPS only
    o.Cookie.SameSite = SameSiteMode.Lax;                  // not sent on cross-site POSTs
    o.ExpireTimeSpan = TimeSpan.FromHours(8);
});
```

- **HTTPS everywhere**: `UseHttpsRedirection()`, plus `UseHsts()` in production so browsers refuse plain HTTP next time.
- **Rate-limit the login form** to slow down password guessing:

```csharp
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddFixedWindowLimiter("login", o =>
    {
        o.PermitLimit = 5;                       // 5 attempts…
        o.Window = TimeSpan.FromMinutes(1);      // …per minute
    });
});
app.UseRateLimiter();                            // after UseRouting

// On the POST Login action: [EnableRateLimiting("login")]
```

- **Friendly errors** in production: `UseExceptionHandler("/Home/Error")`, never stack traces.
- **Secrets** (client secrets, connection strings) in User Secrets locally and environment variables or a vault in production (see [Configuration & Environment Variables](/notes/dotnet-mvc/configuration-and-environment-variables)).

## Quick recap

- Cookie sign-in: `SignInAsync` writes an encrypted cookie of claims; `UseAuthentication()` (before `UseAuthorization()`) reads it into `User`.
- Identity (`--auth Individual`) gives accounts, hashed passwords, lockout, 2FA and ready-made pages; add `.AddRoles<IdentityRole>()` for roles.
- `[Authorize]` → login page with `ReturnUrl`; wrong role → Access Denied; `[AllowAnonymous]` opts out; policies and a fallback policy for site-wide rules.
- Check resource ownership in queries; hiding links isn't security.
- CSRF: tag-helper forms + `[ValidateAntiForgeryToken]` or the global `AutoValidateAntiforgeryTokenAttribute`.
- XSS: Razor encodes; avoid `Html.Raw` with user input. Open redirects: `Url.IsLocalUrl`.
- HttpOnly + Secure + SameSite cookies, HTTPS + HSTS, rate-limited login, secrets out of Git.
