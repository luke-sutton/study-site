# Surface Controllers & Forms

> **Remember:** A **surface controller** handles form posts on an Umbraco page. Render the form with **`Html.BeginUmbracoForm<TController>(action)`**, validate with `ModelState`, and on success **redirect** (`RedirectToCurrentUmbracoPage()`) so a refresh can't submit twice. On failure return **`CurrentUmbracoPage()`** to show the page again with the errors.

## What a surface controller is

Umbraco pages are found by URL in the content tree, not by MVC routes, so a normal controller can't easily handle a form that posts back to `/contact/`. A **surface controller** is an MVC controller that Umbraco wires up for you:

- It inherits `SurfaceController`.
- Its name ends in `SurfaceController`.
- Forms created with `BeginUmbracoForm` include a hidden, encrypted `ufprt` field that tells Umbraco which controller and action to run. The post goes to the **current page's URL**, and the controller still knows which page it's on (`CurrentPage`).

## A contact form, end to end

**1. The model** carries the fields and their validation rules:

```csharp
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

**4. The page template** shows the form, or a thank-you message after the redirect:

```cshtml
@using Northwind.Web.Models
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

`BeginUmbracoForm` adds the anti-forgery token for you, and `[ValidateAntiForgeryToken]` checks it.

## What happens on each path

| Situation | Controller returns | Visitor sees |
|---|---|---|
| Fields invalid | `CurrentUmbracoPage()` | The same page, with their values kept and an error next to each field |
| Success | `RedirectToCurrentUmbracoPage()` | A fresh GET of the page with the thank-you message (refreshing won't resend) |
| Need to go elsewhere | `RedirectToUmbracoPage(key)` or `Redirect(url)` | Another page, such as a "thank you" page chosen by the editor |

> **Gotcha:** don't return `View()` from a surface controller. Umbraco pages are rendered by their templates; use `CurrentUmbracoPage()` to re-render the current page instead.

## Business rules and errors

Add errors that aren't about one field with an empty key, and they appear in the `ModelOnly` summary:

```csharp
ModelState.AddModelError("", "We couldn't send your message. Please try again later.");
return CurrentUmbracoPage();
```

## Protecting forms

- **Spam:** add a hidden "honeypot" field that real people leave empty, and reject posts where it's filled in. For busy sites add rate limiting or a CAPTCHA.
- **Don't trust hidden fields:** anything in the form can be changed by the visitor. Look up prices, page keys and permissions on the server.
- **Personal data:** a contact form collects names and emails, so say how you'll use them (see [Members & Protected Content](/notes/umbraco/members-and-protected-content) for signed-in forms).

> **Note:** **Umbraco Forms** is a paid add-on that lets editors build forms in the backoffice without code. Write your own surface controllers when a form needs custom logic, or when you'd rather not add a licence.

## Quick recap

- A surface controller inherits `SurfaceController` and handles posts back to the current Umbraco page.
- Render forms with `Html.BeginUmbracoForm<TController>(action)` in a partial view with a form model; it adds the anti-forgery token.
- Invalid: `return CurrentUmbracoPage();`. Valid: do the work, then `RedirectToCurrentUmbracoPage()` (Post/Redirect/Get).
- Use `TempData` to show a message after the redirect; never `return View()`.
- Add a honeypot or rate limiting, and never trust hidden fields.
