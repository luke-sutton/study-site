# Model Binding, Validation & Security

> **Remember:** Always **validate on the server**. Client-side validation is just a nicer user experience — it can be bypassed.

## Model binding

MVC fills action parameters from: **form fields**, **route values**, **query string** (and with attributes: body, headers, services).

```csharp
public IActionResult Search(string q, int page = 1)    // /Products/Search?q=pen&page=2
public IActionResult Edit(int id, ProductFormModel m)  // id from route, m from form
```

### Over-posting

If you bind directly to an entity, an attacker can add extra form fields (e.g. `IsAdmin=true`).

Defences:

- Bind to a **view model** containing only editable fields (best).
- `[Bind("Name,Price")]` to whitelist properties.
- `[BindNever]` on sensitive properties.

## Validation

```csharp
public class RegisterViewModel
{
    [Required, EmailAddress]
    public string Email { get; set; } = "";

    [Required, StringLength(100, MinimumLength = 8)]
    [DataType(DataType.Password)]
    public string Password { get; set; } = "";

    [Compare(nameof(Password), ErrorMessage = "Passwords don't match")]
    [Display(Name = "Confirm password")]
    public string ConfirmPassword { get; set; } = "";

    [Range(18, 120)] public int Age { get; set; }
    [Remote("CheckEmail", "Account")] public string? Username { get; set; }  // AJAX check
}
```

In the action:

```csharp
if (!ModelState.IsValid) return View(model);
ModelState.AddModelError(nameof(model.Email), "Email already registered");  // custom error
```

Custom rules: implement `IValidatableObject` (`Validate` method) or create a `ValidationAttribute`.

### Client-side validation

`asp-for` emits `data-val-*` attributes. Include **jQuery Validation + Unobtrusive** (`_ValidationScriptsPartial`) to validate in the browser before submitting.

## Anti-forgery (CSRF protection)

**CSRF** = a malicious site tricks a logged-in user's browser into submitting a form to your site (cookies are sent automatically).

- `<form asp-action="...">` includes a hidden `__RequestVerificationToken`.
- `[ValidateAntiForgeryToken]` on POST actions checks it.
- Or apply globally: `services.AddControllersWithViews(o => o.Filters.Add(new AutoValidateAntiforgeryTokenAttribute()))`.

## XSS protection

Razor encodes output: `@userInput` turns `<script>` into `&lt;script&gt;`. Only `@Html.Raw()` bypasses this — avoid it with user content (or sanitise first).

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

## Open redirects

After login, apps often redirect to a `returnUrl`. Use `LocalRedirect(returnUrl)` or check `Url.IsLocalUrl(returnUrl)` so attackers can't redirect users to a phishing site.

## Error handling

```csharp
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");   // friendly error page
    app.UseHsts();
}
app.UseStatusCodePagesWithReExecute("/Home/Status/{0}");  // custom 404 page etc.
```

## Session & state

| Option | Stored | Notes |
|---|---|---|
| TempData | Cookie or session | One redirect |
| Session | Server (with a cookie ID) | Needs `AddSession` + `UseSession`; avoid for large data |
| Cookies | Browser | Small, sent every request |
| Database / cache | Server | Durable |

## Quick recap

- Bind to view models to avoid over-posting.
- Data annotations + `ModelState.IsValid`; client validation is optional sugar.
- Anti-forgery tokens for every POST.
- Razor encodes output; avoid `Html.Raw`.
- Use `LocalRedirect` for return URLs.
