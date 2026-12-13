# Forms & Validation

> **Remember:** A form on an Umbraco page posts to a **surface controller**: a controller that inherits `SurfaceController`, rendered with **`Html.BeginUmbracoForm<TController>(action)`**. Validate with data annotations and `ModelState`. Invalid: `return CurrentUmbracoPage();` to show the page again with the errors. Valid: do the work and **`RedirectToCurrentUmbracoPage()`** (Post/Redirect/Get), with a `TempData` message. Never `return View()`.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Add a form to a page | A form model + a `SurfaceController` + a partial view using `Html.BeginUmbracoForm<T>(…)` |
| Validate the fields | `[Required]`, `[EmailAddress]`, `[StringLength]` on the form model |
| Show the page again with errors | `return CurrentUmbracoPage();` |
| Finish after a successful post | `TempData["ContactSent"] = true; return RedirectToCurrentUmbracoPage();` |
| Send the visitor to a "thank you" page | `return RedirectToUmbracoPage(thankYouKey);` |
| Show a form-wide error | `ModelState.AddModelError("", "…")` + `<div asp-validation-summary="ModelOnly">` |
| Protect against CSRF | `[ValidateAntiForgeryToken]` (`BeginUmbracoForm` adds the token) |
| Stop spam | A honeypot field, rate limiting, or a CAPTCHA |
| Let editors build forms without code | **Umbraco Forms** (a paid add-on) |

## Add a form to a page

A contact form needs four pieces: a model, a controller, the form partial, and the page that shows it.

**1. The model** carries the fields and their validation rules:

```csharp
// Models/ContactFormModel.cs
using System.ComponentModel.DataAnnotations;

namespace Northwind.Web.Models;

public class ContactFormModel
{
    [Required, StringLength(100)]
    public string Name { get; set; } = "";

    [Required, EmailAddress]
    public string Email { get; set; } = "";

    [Required, StringLength(2000)]
    public string Message { get; set; } = "";
}
```

**2. The surface controller.** The constructor parameters are what the `SurfaceController` base class needs; add your own services at the end:

```csharp
// Controllers/ContactSurfaceController.cs
using Microsoft.AspNetCore.Mvc;
using Northwind.Web.Models;
using Umbraco.Cms.Core.Cache;
using Umbraco.Cms.Core.Logging;
using Umbraco.Cms.Core.Routing;
using Umbraco.Cms.Core.Services;
using Umbraco.Cms.Core.Web;
using Umbraco.Cms.Infrastructure.Persistence;
using Umbraco.Cms.Web.Website.Controllers;

namespace Northwind.Web.Controllers;

public class ContactSurfaceController(
    IUmbracoContextAccessor umbracoContextAccessor,
    IUmbracoDatabaseFactory databaseFactory,
    ServiceContext services,
    AppCaches appCaches,
    IProfilingLogger profilingLogger,
    IPublishedUrlProvider publishedUrlProvider,
    ILogger<ContactSurfaceController> logger)
    : SurfaceController(umbracoContextAccessor, databaseFactory, services, appCaches, profilingLogger, publishedUrlProvider)
{
    [HttpPost, ValidateAntiForgeryToken]
    public IActionResult Submit(ContactFormModel model)
    {
        if (!ModelState.IsValid)
            return CurrentUmbracoPage();             // show the page again with the errors

        logger.LogInformation("Contact message from {Email}", model.Email);   // then save or email it
        TempData["ContactSent"] = true;
        return RedirectToCurrentUmbracoPage();       // Post/Redirect/Get
    }
}
```

**3. The form** is a partial view with `@model ContactFormModel`, so the tag helpers (`asp-for`, `asp-validation-for`) work:

```cshtml
@* Views/Partials/contactForm.cshtml *@
@using Northwind.Web.Controllers
@model Northwind.Web.Models.ContactFormModel

@using (Html.BeginUmbracoForm<ContactSurfaceController>(nameof(ContactSurfaceController.Submit)))
{
    <div asp-validation-summary="ModelOnly"></div>

    <label asp-for="Name"></label>
    <input asp-for="Name" />
    <span asp-validation-for="Name"></span>

    <label asp-for="Email"></label>
    <input asp-for="Email" />
    <span asp-validation-for="Email"></span>

    <label asp-for="Message"></label>
    <textarea asp-for="Message" rows="5"></textarea>
    <span asp-validation-for="Message"></span>

    <button type="submit">Send</button>
}
```

**4. The page.** Create a **Contact Page** document type with template, and show the form or a thank-you message:

1. **Settings → Document Types → … → Create → Document Type with Template**, name **Contact Page**, add a **Title** (Textstring) property, **Save**.
2. Allow it under **Home**: **Home → Structure → Allowed child node types → Choose → Contact Page → Save**.
3. Create and **Save and publish** a **Contact** page in **Content**.

```cshtml
@* Views/contactPage.cshtml *@
@using Northwind.Web.Models
@using Umbraco.Cms.Web.Common.PublishedModels
@inherits UmbracoViewPage<ContactPage>
@{
    Layout = "master.cshtml";
}
<h1>@Model.Title</h1>

@if (TempData["ContactSent"] is true)
{
    <p role="status">Thanks, we'll reply within one working day.</p>
}
else
{
    @await Html.PartialAsync("contactForm", new ContactFormModel())
}
```

> **Gotcha:** The form partial uses `@model`, not `@inherits UmbracoViewPage`. If you create it in **Settings → Partial Views**, replace the `@inherits` line the backoffice adds.

## Show the page again with errors

When `ModelState.IsValid` is false, **`CurrentUmbracoPage()`** re-renders the current page with its template, keeping the visitor's values and showing an error next to each field.

> **Gotcha:** Don't `return View()` from a surface controller. Umbraco pages are rendered by their templates, not by views named after actions; `View()` looks for a view that doesn't exist.

## Finish after a successful post

**Redirect** after a successful post, so refreshing can't send the form twice. Use `TempData` to show a message on the page you land on:

| Situation | Controller returns | Visitor sees |
|---|---|---|
| Fields invalid | `CurrentUmbracoPage()` | The same page, with their values and the errors |
| Success | `RedirectToCurrentUmbracoPage()` | A fresh GET of the page with the thank-you message |
| Success, elsewhere | `RedirectToUmbracoPage(key)` or `Redirect(url)` | Another page, such as a "thank you" page an editor chose |

To let editors choose the thank-you page, add a **Content Picker** property (**Thank-you page**, `thankYouPage`) to the Contact Page type, then:

```csharp
var thanks = CurrentPage?.Value<IPublishedContent>("thankYouPage");
return thanks is null ? RedirectToCurrentUmbracoPage() : RedirectToUmbracoPage(thanks.Key);
```

## Show a form-wide error

Errors that aren't about one field go in with an empty key, and appear in the `ModelOnly` summary:

```csharp
ModelState.AddModelError("", "We couldn't send your message. Please try again later.");
return CurrentUmbracoPage();
```

## Stop spam

- Add a hidden **honeypot** field that real people leave empty, and reject posts where it's filled in:

```cshtml
<input name="Website" class="visually-hidden" tabindex="-1" autocomplete="off" />
```

```csharp
if (!string.IsNullOrEmpty(Request.Form["Website"])) return RedirectToCurrentUmbracoPage();   // quietly ignore bots
```

- For busy sites, add rate limiting or a CAPTCHA.
- **Don't trust hidden fields:** anything in the form can be changed by the visitor. Look up prices, page keys and permissions on the server.
- A contact form collects names and emails: say how you'll use them, and keep only what you need.

## How it works

### Why a surface controller?

Umbraco pages are found by URL in the content tree, not by MVC routes, so a normal controller can't easily handle a form that posts back to `/contact/`. A **surface controller** is an MVC controller Umbraco wires up for you:

- It inherits `SurfaceController`, and its name ends in `SurfaceController`.
- `BeginUmbracoForm` adds a hidden, encrypted `ufprt` field naming the controller and action, plus the anti-forgery token.
- The form posts to the **current page's URL**; Umbraco reads `ufprt`, runs your action, and the controller still knows which page it's on (`CurrentPage`).

### Umbraco Forms

**Umbraco Forms** is a paid add-on that lets editors build forms in the backoffice (fields, validation, emails, storing entries) without code. Write your own surface controllers when a form needs custom logic, or when you'd rather not add a licence. Forms for signed-in members are covered in [Sign-in & Security](/notes/umbraco/sign-in-and-security).

## Quick recap

- Form model (data annotations) + `SurfaceController` + a `@model` partial with `Html.BeginUmbracoForm<T>(action)` + a page template that renders it.
- `[HttpPost, ValidateAntiForgeryToken]`; invalid → `CurrentUmbracoPage()`; valid → `RedirectToCurrentUmbracoPage()` or `RedirectToUmbracoPage(key)` with a `TempData` message.
- Never `return View()`; form-wide errors with `AddModelError("", …)`.
- Honeypot or rate limiting against spam; never trust hidden fields.
