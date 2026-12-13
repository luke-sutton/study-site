# Members & Protected Content

> **Remember:** **Members** are website visitors who can sign in (customers, staff on an intranet); **users** are people who sign in to the backoffice. Protect pages with **Public access** in the backoffice, and protect your own controllers with **`[UmbracoMemberAuthorize]`**. Sign members in with **`IMemberSignInManager`** and get the current member with **`IMemberManager`**.

## Members and users are different

| | **Users** | **Members** |
|---|---|---|
| Who | Editors, admins, developers | Website visitors with an account |
| Sign in to | The backoffice (`/umbraco`) | The website |
| Defined by | User groups and permissions | **Member types** (fields) and **member groups** (roles) |
| Managed in | Users section | Members section |

Keep them separate: never give a website visitor a backoffice account so they can see a protected page.

## Member types and groups

- A **member type** defines the fields stored for a member, like a document type does for pages. The default "Member" type has a name, email and password; add properties such as company or marketing consent.
- **Member groups** work like roles ("Staff", "Partners"). A member can be in several groups, and pages can be restricted to groups.

## Protecting pages with Public access

On any page in the Content section, choose **Public access** and pick:

- which **member groups** (or specific members) may see the page and everything below it,
- a **login page** to show visitors who aren't signed in,
- an **error page** for signed-in members without permission.

No code is needed, and editors can change it themselves.

> **Gotcha:** Public access protects the **page**, not everything about it. Check that protected content doesn't leak through other routes: site search results, menus, sitemaps, the Delivery API and any JSON endpoints you write.

## Signing in

A login form is a [surface controller](/notes/umbraco/surface-controllers-and-forms) that calls `IMemberSignInManager`:

```csharp
public class MemberLoginSurfaceController(
    IUmbracoContextAccessor umbracoContextAccessor,
    IUmbracoDatabaseFactory databaseFactory,
    ServiceContext services,
    AppCaches appCaches,
    IProfilingLogger profilingLogger,
    IPublishedUrlProvider publishedUrlProvider,
    IMemberSignInManager signInManager)
    : SurfaceController(umbracoContextAccessor, databaseFactory, services, appCaches, profilingLogger, publishedUrlProvider)
{
    [HttpPost, ValidateAntiForgeryToken]
    public async Task<IActionResult> Login(LoginModel model)
    {
        if (!ModelState.IsValid) return CurrentUmbracoPage();

        var result = await signInManager.PasswordSignInAsync(model.Email, model.Password, isPersistent: false, lockoutOnFailure: true);
        if (result.Succeeded)
            return Redirect(Url.IsLocalUrl(model.ReturnUrl) ? model.ReturnUrl : "/");

        ModelState.AddModelError("", result.IsLockedOut ? "Too many attempts. Try again later." : "Email or password is incorrect.");
        return CurrentUmbracoPage();
    }

    [HttpPost, ValidateAntiForgeryToken]
    public async Task<IActionResult> Logout()
    {
        await signInManager.SignOutAsync();
        return Redirect("/");
    }
}
```

- `lockoutOnFailure: true` locks the account after repeated wrong passwords, which slows down password guessing.
- `Url.IsLocalUrl(...)` stops the `ReturnUrl` sending people to another site after signing in (an **open redirect**).
- The same message for "no such email" and "wrong password" avoids telling attackers which emails have accounts.

The form is a partial view, like any surface controller form:

```cshtml
@using Northwind.Web.Controllers
@model Northwind.Web.Models.LoginModel

@using (Html.BeginUmbracoForm<MemberLoginSurfaceController>(nameof(MemberLoginSurfaceController.Login)))
{
    <div asp-validation-summary="ModelOnly"></div>
    <input type="hidden" asp-for="ReturnUrl" />

    <label asp-for="Email"></label>
    <input asp-for="Email" autocomplete="username" />

    <label asp-for="Password"></label>
    <input asp-for="Password" autocomplete="current-password" />

    <button type="submit">Sign in</button>
}
```

> **Tip:** Umbraco also ships ready-made login, registration and profile snippets (when you create a partial view in the backoffice, choose "Create from snippet"). They're a good starting point to read and adapt.

## The current member

`IMemberManager.GetCurrentMemberAsync()` returns the signed-in member, or `null`. Inject it into views with `@inject`:

```cshtml
@inherits UmbracoViewPage
@using Umbraco.Cms.Core.Security
@inject IMemberManager MemberManager
@{
    var member = await MemberManager.GetCurrentMemberAsync();
}
@if (member is null)
{
    <a href="/login/">Sign in</a>
}
else
{
    <span>Signed in as @member.Name</span>
}
```

## Protecting your own controllers

`[UmbracoMemberAuthorize]` allows only signed-in members (a JSON request without a member gets **401**). Its constructor can narrow it to member types, groups or specific members, such as `[UmbracoMemberAuthorize(allowType: "", allowGroup: "Staff", allowMembers: "")]`:

```csharp
// Only signed-in members can call this
[ApiController, Route("api/my-bookings")]
[UmbracoMemberAuthorize]
public class MyBookingsController(IMemberManager memberManager) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var member = await memberManager.GetCurrentMemberAsync();
        return Ok(new { member!.Email, member.Key });
    }
}
```

Store the member's **`Key`** in your own tables (for example `Booking.MemberKey`), and always filter by it so members only see their own data.

## Registration and external logins

- Create members in code with `IMemberManager.CreateAsync(MemberIdentityUser.CreateNew(...), password)`, for example from a registration form. Consider requiring email confirmation before approving the account.
- Members can sign in with external providers (Microsoft, Google, a company's identity provider) using Umbraco's external login support, which builds on ASP.NET Core authentication.
- Password rules (length, complexity, lockout) are set under `Umbraco:CMS:Security:MemberPassword` in `appsettings.json`.

## Quick recap

- **Members** sign in to the website; **users** sign in to the backoffice. Keep them separate.
- Member types define fields; member groups act as roles.
- **Public access** protects pages without code; `[UmbracoMemberAuthorize]` protects controllers.
- Sign in with `IMemberSignInManager.PasswordSignInAsync` (lockout on), check `ReturnUrl` with `Url.IsLocalUrl`.
- Get the current member with `IMemberManager.GetCurrentMemberAsync()` and store its `Key` in your own data.
