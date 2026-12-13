# Sign-in & Security

> **Remember:** MVC sites sign users in with an encrypted **cookie**, usually through **ASP.NET Core Identity** (`dotnet new mvc --auth Individual`) or an external provider via **OpenID Connect**. `[Authorize]` sends anonymous users to the **login page** and signed-in users without permission to **Access Denied**; check **ownership** in queries too. Protect every form with **anti-forgery tokens** (CSRF), let Razor **encode** output (XSS), only redirect to **local URLs**, and use HTTPS everywhere.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Add user accounts | `dotnet new mvc --auth Individual` (or add Identity to an existing app) |
| Change the sign-in pages | Scaffold Identity into the project and edit the Razor files |
| Require sign-in for a page or controller | `[Authorize]` |
| Let one action stay public | `[AllowAnonymous]` |
| Admins only | `[Authorize(Roles = "Admin")]` (Identity: `.AddRoles<IdentityRole>()`) |
| A named rule | `AddAuthorizationBuilder().AddPolicy("CanRefund", …)` + `[Authorize(Policy = "CanRefund")]` |
| Make the whole site private | A fallback policy requiring an authenticated user |
| Show things only to signed-in users | `@if (User.Identity?.IsAuthenticated == true)` / `User.IsInRole("Admin")` in a view |
| Get the user's id | `User.FindFirstValue(ClaimTypes.NameIdentifier)` |
| Only show the user's own data | Filter the query by user id; `NotFound()` otherwise |
| Write my own login | Check the password, then `HttpContext.SignInAsync(principal)` |
| Sign out | A POST action calling `HttpContext.SignOutAsync()` |
| Sign in with Microsoft, Google… | `AddOpenIdConnect(…)` (or `AddMicrosoftAccount`, `AddGoogle` with Identity) |
| Protect every form from CSRF | `AddControllersWithViews(o => o.Filters.Add(new AutoValidateAntiforgeryTokenAttribute()))` |
| Redirect back after sign-in safely | `if (Url.IsLocalUrl(returnUrl)) return Redirect(returnUrl);` |
| Slow down password guessing | Rate limiter + `[EnableRateLimiting("login")]` on the POST login |

## Add user accounts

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
app.UseAuthentication();
app.UseAuthorization();
app.MapControllerRoute(name: "default", pattern: "{controller=Home}/{action=Index}/{id?}");
app.MapRazorPages();                                // the Identity pages are Razor Pages
```

- `ApplicationDbContext` inherits `IdentityDbContext`, which adds the `AspNetUsers`, `AspNetRoles` and related tables. Your own `DbSet`s can live in the same context.
- The pages live at `/Identity/Account/Login`, `/Identity/Account/Register` and so on, and `[Authorize]` redirects there.
- Passwords are **hashed** (PBKDF2 with a salt), never stored. Lockout after failed attempts, email confirmation, two-factor authentication and external logins are built in.
- `RequireConfirmedAccount = true` means users must click a link in an email before they can sign in, so you need a real email sender ([Background Jobs, Files & Email](/notes/dotnet-mvc/background-jobs-files-and-email#send-email)).

> **Tip:** Never store passwords yourself, and never with fast hashes such as MD5 or SHA-1. Let Identity (or your identity provider) do it. See [Passwords & Authentication](/notes/security/passwords-and-authentication).

## Change how the sign-in pages look

The Identity pages come from a library, so there are no files to edit at first. **Scaffold** the ones you want into your project, then edit the generated Razor files under `Areas/Identity/Pages/`:

- Visual Studio and Rider: **Add → New Scaffolded Item → Identity**, and tick the pages you want.
- The command line: `dotnet tool install --global dotnet-aspnet-codegenerator`, then `dotnet aspnet-codegenerator identity --files "Account.Login;Account.Register"`.

## Require sign-in for a page

```csharp
using Microsoft.AspNetCore.Authorization;

[Authorize]                                       // every action needs a signed-in user
public class OrdersController(AppDbContext db) : Controller
{
    public IActionResult Index() => View();

    [AllowAnonymous]                              // opt out for this action
    public IActionResult Help() => View();
}
```

| Situation | Result |
|---|---|
| Not signed in, `[Authorize]` action | **302** to the login page with `?ReturnUrl=…` |
| Signed in, but not in the role or policy | **302** to the Access Denied page |
| `[AllowAnonymous]` | Anyone, even inside an `[Authorize]` controller |

> **Warning:** `UseAuthentication()` must come before `UseAuthorization()` in `Program.cs`, or nobody is ever signed in when `[Authorize]` checks.

## Allow only some roles or rules

```csharp
[Authorize(Roles = "Admin")]                  // must be in the Admin role
public IActionResult All() => View();

[Authorize(Roles = "Admin,Support")]          // either role
public IActionResult Queue() => View();

[Authorize(Policy = "CanRefund")]
public IActionResult Refunds() => View();
```

**Policies** name a rule once and reuse it:

```csharp
// Program.cs
builder.Services.AddAuthorizationBuilder()
    .AddPolicy("CanRefund", p => p.RequireRole("Admin", "Support"))
    .AddPolicy("Staff", p => p.RequireClaim("employee_id"));
```

To put a user in a role, use `UserManager`:

```csharp
public class AdminUsersController(UserManager<IdentityUser> users) : Controller
{
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> MakeAdmin(string email)
    {
        var user = await users.FindByEmailAsync(email);
        if (user is null) return NotFound();
        await users.AddToRoleAsync(user, "Admin");   // the role must exist (RoleManager.CreateAsync)
        return RedirectToAction("Index");
    }
}
```

> **Gotcha:** Roles are stored in the cookie when the user signs in. After adding someone to a role, they must sign out and in again (or you call `SignInManager.RefreshSignInAsync`) before it takes effect.

## Make the whole site private by default

Set a **fallback policy**; then only pages marked `[AllowAnonymous]` (such as the login page) are public:

```csharp
builder.Services.AddAuthorization(options =>
{
    options.FallbackPolicy = new AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser()
        .Build();
});
```

It's a good default for intranets and admin systems: forgetting `[Authorize]` on a new controller can no longer expose it.

## Show different things to signed-in users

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

## Only let people see their own data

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

## Write your own login (without Identity)

Seeing the moving parts helps you understand Identity. Register the cookie handler:

```csharp
// Program.cs
using Microsoft.AspNetCore.Authentication.Cookies;

builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme)
    .AddCookie(o =>
    {
        o.LoginPath = "/Account/Login";              // where [Authorize] sends anonymous users
        o.AccessDeniedPath = "/Account/AccessDenied"; // signed in, but not allowed
        o.ExpireTimeSpan = TimeSpan.FromHours(8);
        o.SlidingExpiration = true;
    });
builder.Services.AddAuthorization();
```

Then sign in after checking the password, and sign out with a POST:

```csharp
// Controllers/AccountController.cs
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
            new(ClaimTypes.NameIdentifier, user.Id),
            new(ClaimTypes.Name, user.Email),
            new(ClaimTypes.Role, user.Role),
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

The login form posts `ReturnUrl` back in a hidden field (`<input asp-for="ReturnUrl" type="hidden" />`), so the user lands on the page they first asked for. The error doesn't say **which** of email or password was wrong, so attackers can't use the form to find out which emails have accounts.

> **Note:** Log out with a **POST** form, not a link. A GET link can be triggered by any `<img>` tag on another site.

## Send users back where they were after signing in

After sign-in the app redirects to `ReturnUrl`. If it redirected anywhere, a phishing email could link to `/Account/Login?ReturnUrl=https://evil.example`, and your real login page would send users on to a fake one (an **open redirect**). Only redirect to **local** URLs:

```csharp
if (Url.IsLocalUrl(returnUrl)) return Redirect(returnUrl);
return RedirectToAction("Index", "Home");
```

`LocalRedirect(returnUrl)` also refuses other sites, but it **throws an exception** (a 500) for them, so checking with `Url.IsLocalUrl` gives a friendlier result.

## Sign in with Microsoft, Google or another provider

To let users sign in with an identity provider, the app keeps the cookie for its own session and sends sign-in to the provider:

```csharp
// dotnet add package Microsoft.AspNetCore.Authentication.OpenIdConnect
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

With Identity, provider packages add a "Sign in with…" button to the ready-made pages: `.AddMicrosoftAccount(…)`, `.AddGoogle(…)`.

**OAuth 2.0** handles delegated *access*; **OpenID Connect** adds *identity* (an ID token saying who the user is). Web apps use the **authorization code flow with PKCE**.

## Protect every form from CSRF

**Cross-site request forgery**: a page on another site contains a hidden form that posts to `https://yourshop.example/Account/Delete`. The victim's browser sends your sign-in cookie along with it, so without protection the request looks genuine.

- `<form method="post">` built with tag helpers includes a hidden `__RequestVerificationToken` (and a matching cookie).
- `[ValidateAntiForgeryToken]` on the action rejects a POST without a valid token with **400 Bad Request**. The attacker's page can't read your token, so it can't forge one.
- Better: turn it on for **every** unsafe request (POST, PUT, DELETE…) so you can't forget one:

```csharp
builder.Services.AddControllersWithViews(o =>
    o.Filters.Add(new AutoValidateAntiforgeryTokenAttribute()));
```

`SameSite=Lax` cookies (the default for the auth cookie) add a second layer: browsers don't send them on cross-site POSTs.

## Show user content safely

**Cross-site scripting (XSS)**: an attacker stores `<script>…</script>` in a product review, and it runs in every visitor's browser. Razor **HTML-encodes** everything written with `@`, so `@review.Text` shows the text harmlessly as `&lt;script&gt;…`.

- Only `@Html.Raw(…)` skips encoding. Never use it on user input without an HTML sanitiser.
- Don't paste user data into inline `<script>` blocks or `onclick` attributes; put it in a `data-` attribute and read it from JavaScript.
- The auth cookie is `HttpOnly`, so even a successful XSS can't read it with JavaScript.

See [XSS & CSRF](/notes/security/xss-and-csrf).

## Harden the sign-in cookie

```csharp
builder.Services.ConfigureApplicationCookie(o =>    // Identity's cookie; use AddCookie(o => …) without Identity
{
    o.Cookie.HttpOnly = true;                              // JavaScript can't read it
    o.Cookie.SecurePolicy = CookieSecurePolicy.Always;     // HTTPS only
    o.Cookie.SameSite = SameSiteMode.Lax;                  // not sent on cross-site POSTs
    o.ExpireTimeSpan = TimeSpan.FromHours(8);
});
```

Use HTTPS everywhere: `UseHttpsRedirection()`, plus `UseHsts()` in production so browsers refuse plain HTTP next time.

## Slow down password guessing

```csharp
using Microsoft.AspNetCore.RateLimiting;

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

// On the POST Login action:
[EnableRateLimiting("login")]
```

> **Gotcha:** Without `RejectionStatusCode`, rejected requests get **503**, which looks like your site is broken. Identity's own lockout (after several wrong passwords for one account) works alongside this.

## How it works

### Cookie sign-in

```text
1. GET /Products/Create            ─▶ [Authorize]: not signed in ─▶ 302 /Account/Login?ReturnUrl=%2FProducts%2FCreate
2. POST /Account/Login (form)      ─▶ password checked ─▶ Set-Cookie: .AspNetCore.Cookies=CfDJ8… (encrypted)
                                   ─▶ 302 back to /Products/Create
3. GET /Products/Create + cookie   ─▶ authentication middleware decrypts it ─▶ User is known ─▶ page shown
```

The cookie holds the user's **claims** (facts such as name, id and roles), encrypted and signed by ASP.NET Core's **Data Protection** system, so users can't read or change it. The browser sends it with every request, and `UseAuthentication()` turns it back into `HttpContext.User` (`User` in controllers and views). With several servers, they must share Data Protection keys ([Build & Deploy](/notes/dotnet-mvc/build-and-deploy#share-data-protection-keys-between-servers)).

### Choosing an approach

| Approach | Use when |
|---|---|
| **ASP.NET Core Identity** | Your app keeps its own user accounts (sign-up, passwords, "forgot password"). The usual choice |
| **External login (OpenID Connect)** | Users sign in with a work or social account: Microsoft Entra ID, Google, Auth0 |
| **Plain cookie authentication** | You check credentials yourself (a tiny internal tool, or learning how it works) |

All three end up with the same cookie and the same `[Authorize]` checks. **Authentication** = *who are you?*; **authorisation** = *what may you do?*

### Other essentials

- **Friendly errors** in production, never stack traces ([Errors & Logging](/notes/dotnet-mvc/errors-and-logging)).
- **Secrets** (client secrets, connection strings) in User Secrets locally and environment variables or a vault in production ([Configuration & Environments](/notes/dotnet-mvc/configuration-and-environments)).
- **Validate all input** on the server ([Forms & Validation](/notes/dotnet-mvc/forms-and-validation)).

## Quick recap

- Identity (`--auth Individual`) gives accounts, hashed passwords, lockout, 2FA and ready-made pages; scaffold them to change their look; `.AddRoles<IdentityRole>()` for roles.
- `[Authorize]` → login page with `ReturnUrl`; wrong role → Access Denied; `[AllowAnonymous]` opts out; policies and a fallback policy for site-wide rules.
- Check ownership in queries; hiding links isn't security.
- Own login: `HttpContext.SignInAsync` with claims; sign out with a POST; only `Redirect` to `Url.IsLocalUrl` addresses.
- CSRF: tag-helper forms + `[ValidateAntiForgeryToken]` or the global `AutoValidateAntiforgeryTokenAttribute`. XSS: Razor encodes; avoid `Html.Raw` with user input.
- HttpOnly + Secure + SameSite cookies, HTTPS + HSTS, a rate-limited login with 429.
