# Forms & Validation

> **Remember:** Model binding turns form fields, route values and query strings into C# parameters. **Always validate on the server** — client-side validation is just a nicer experience. Bind to **view models**, not entities.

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

## Validation in APIs

The same data annotations work in API DTOs. With `[ApiController]`, an invalid model automatically returns **400** with a `ValidationProblemDetails` body. Minimal APIs get built-in validation in .NET 10 (`builder.Services.AddValidation()`), or use **FluentValidation** / endpoint filters on older versions. See [Input Validation](/notes/dotnet/input-validation).

> **Note:** Anti-forgery tokens, XSS protection, cookie sign-in and open redirects are on the [Security & Authentication](/notes/dotnet/security-and-authentication) page.

## Session & state

| Option | Stored | Notes |
|---|---|---|
| TempData | Cookie or session | One redirect |
| Session | Server (with a cookie ID) | Needs `AddSession` + `UseSession`; avoid for large data |
| Cookies | Browser | Small, sent every request |
| Database / cache | Server | Durable |

## Quick recap

- Bind to view models to avoid over-posting; `[Bind]` / `[BindNever]` if you must.
- Data annotations + `ModelState.IsValid`; `AddModelError` for custom errors.
- Client validation via `asp-for` + jQuery Unobtrusive is optional sugar.
- TempData for one redirect; Session for small per-user state.
