# Sign-in & Security

> **Remember:** **Members** are website visitors who can sign in; **users** sign in to the backoffice. Protect pages with **Public access** (no code), protect your own controllers with **`[UmbracoMemberAuthorize]`**, sign members in with **`IMemberSignInManager`** and read the current one with **`IMemberManager`**. For security: keep Umbraco **patched**, give backoffice users least privilege and two-factor sign-in, restrict upload types, sign image URLs, and use HTTPS and security headers on the website.

## Cheat sheet

| I want to… | Backoffice | Code |
|---|---|---|
| Store extra fields for members | **Settings → Member Types → Member → Add property** | |
| Make a role (Staff, Partners) | **Members → Member Groups → … → Create** | |
| Add a member by hand | **Members → Members → … → Create → Member** | `IMemberManager.CreateAsync(…)` |
| Protect a page and its children | **Content →** the page → **… → Public access** | |
| Sign a member in | | `IMemberSignInManager.PasswordSignInAsync(…)` in a surface controller |
| Sign out | | `await signInManager.SignOutAsync()` |
| Show who's signed in | | `@inject IMemberManager` → `GetCurrentMemberAsync()` |
| Protect my own controller | | `[UmbracoMemberAuthorize]` (optionally `allowGroup: "Staff"`) |
| Start from ready-made login forms | **Settings → Partial Views → … → Create → Partial view from snippet** | |
| Limit what an editor can do | **Users → User Groups** → sections, permissions, start nodes | |
| Turn on two-factor for a user | The user's profile → **Configure Two-Factor** (once a provider is registered) | |
| Block risky uploads | | `Umbraco:CMS:Content:AllowedUploadedFileExtensions` |
| Stop people abusing image resizing | | `Umbraco:CMS:Imaging:HMACSecretKey` |

## Store fields for members

A **member type** defines the fields stored for a member, like a document type does for pages:

1. Go to **Settings → Member Types** and open **Member** (the default type).
2. On the **Design** view, **Add property**: for example **Company** (`company`, Textstring) or **Marketing consent** (`marketingConsent`, True/false).
3. Select **Save**.

## Make member roles

**Member groups** work like roles. A member can be in several groups, and pages can be limited to groups:

1. Go to the **Members** section.
2. Hover over **Member Groups**, select **…**, then **Create**.
3. Name it, for example **Staff**, and select **Save**.

## Add a member by hand

1. Go to **Members**, hover over **Members**, select **…**, then **Create**, and choose **Member**.
2. Enter the name, email, username and password.
3. Add the member to groups (**Staff**), and check **Approved** is on.
4. Select **Save**.

A member who fails to sign in too many times is **Locked out**; untick it on their record to let them back in.

## Protect a page

**Public access** protects a page and everything below it, with no code:

1. Create two pages first: a **Login** page (with a login form) and an **Access denied** page.
2. In **Content**, hover over the page to protect, select **…**, then **Public access**.
3. Choose **Group based protection** and select the groups (**Staff**), or **Specific members protection**.
4. Choose the **Login Page** (shown to visitors who aren't signed in) and the **Error Page** (shown to members without permission).
5. Select **Save**.

Editors can change it themselves later.

> **Gotcha:** Public access protects the **page**, not everything about it. Check protected content doesn't leak through other routes: site search results, menus, sitemaps, the Delivery API, and any JSON endpoints you write.

## Sign members in

A login form is a [surface controller](/notes/umbraco/forms-and-validation) that calls **`IMemberSignInManager`**:

```csharp
// Controllers/MemberLoginSurfaceController.cs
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
- `Url.IsLocalUrl(…)` stops the `ReturnUrl` sending people to another site after signing in (an **open redirect**).
- The same message for "no such email" and "wrong password" avoids telling attackers which emails have accounts.

The form is a partial view, like any surface controller form:

```cshtml
@* Views/Partials/loginForm.cshtml *@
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

> **Tip:** Umbraco ships ready-made login, registration and profile forms: **Settings → Partial Views → … → Create → Partial view from snippet**, then pick one. They're a good starting point to read and adapt.

## Show who's signed in

`IMemberManager.GetCurrentMemberAsync()` returns the signed-in member, or `null`:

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

## Protect your own controllers

`[UmbracoMemberAuthorize]` allows only signed-in members (a JSON request without a member gets **401**). Its constructor can narrow it to member types, groups or specific members, such as `[UmbracoMemberAuthorize(allowType: "", allowGroup: "Staff", allowMembers: "")]`:

```csharp
// Controllers/Api/MyBookingsController.cs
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

## Let visitors register

- Create members in code with `IMemberManager.CreateAsync(MemberIdentityUser.CreateNew(…), password)`, for example from a registration form. Consider requiring email confirmation before approving the account.
- Members can sign in with external providers (Microsoft, Google, a company's identity provider) using Umbraco's external login support, which builds on ASP.NET Core authentication.
- Password rules (length, complexity, lockout) are set under `Umbraco:CMS:Security:MemberPassword` in `appsettings.json`.

## Lock down the backoffice

- Give each person their own user, in a **User Group** with only the sections and permissions they need, and **start nodes** limiting where they can work ([Content, Media & Publishing](/notes/umbraco/content-media-and-publishing#let-someone-edit-only-part-of-the-site)).
- Require strong passwords (`Umbraco:CMS:Security:UserPassword`) and **two-factor authentication**: once a two-factor provider is registered in code, each user turns it on from their profile with **Configure Two-Factor**.
- Remove users who leave, and review the **Administrators** group regularly.
- Never commit the unattended install password or real connection strings ([Configuration & Environments](/notes/umbraco/configuration-and-environments)).

## Restrict uploads

Stop editors uploading files like `.exe`, or `.svg` files with scripts, with an allow-list:

```json
// appsettings.json
{
  "Umbraco": {
    "CMS": {
      "Content": {
        "AllowedUploadedFileExtensions": [ "jpg", "jpeg", "png", "webp", "gif", "pdf", "docx" ]
      }
    }
  }
}
```

Remember that media URLs are **public**.

## Sign image URLs

Umbraco resizes images on request (`GetCropUrl`). Without a key, anyone can request thousands of odd sizes and keep your server busy resizing. Set a secret, and image URLs are **signed**:

```bash
dotnet user-secrets set "Umbraco:CMS:Imaging:HMACSecretKey" "<a long random value>"
```

In production, set it as an environment variable (`Umbraco__CMS__Imaging__HMACSecretKey`).

## Protect the website's pages

- HTTPS everywhere (`Umbraco:CMS:Global:UseHttps`), plus HSTS.
- Security headers, including a **Content Security Policy**, on the **website's** pages. The backoffice needs its own, more relaxed policy, so apply a strict one only to front-end requests.
- Forms: anti-forgery tokens (added by `BeginUmbracoForm`), validation and spam protection ([Forms & Validation](/notes/umbraco/forms-and-validation)).
- APIs: an API key or member authentication where content isn't public, and an allow-list of content types in the Delivery API ([The Delivery API](/notes/umbraco/the-delivery-api)).
- Editors write HTML in rich text and blocks: limit the Rich Text Editor's toolbar, and only let trusted editors embed scripts or iframes.

## How it works

### Members and users are different

| | **Users** | **Members** |
|---|---|---|
| Who | Editors, admins, developers | Website visitors with an account |
| Sign in to | The backoffice (`/umbraco`) | The website |
| Defined by | User groups and permissions | **Member types** (fields) and **member groups** (roles) |
| Managed in | **Users** section | **Members** section |

Keep them separate: never give a website visitor a backoffice account so they can see a protected page.

### Keep Umbraco patched

Umbraco publishes security advisories and patch releases. Apply patches promptly, and plan upgrades before your major version's support ends: an outdated CMS is one of the most common ways sites are compromised. See [The OWASP Top 10](/notes/security/owasp-top-10) for the wider picture.

## Quick recap

- **Members** (website) and **users** (backoffice) are separate; member types define fields, member groups act as roles.
- **Public access** (**Group based protection**, **Login Page**, **Error Page**) protects pages without code; check search, menus and APIs don't leak them.
- `IMemberSignInManager.PasswordSignInAsync` (lockout on, `Url.IsLocalUrl` for `ReturnUrl`); `IMemberManager.GetCurrentMemberAsync()`; `[UmbracoMemberAuthorize]` on controllers; store the member's `Key`.
- Backoffice: least privilege via user groups and start nodes, strong passwords, two-factor.
- Allow-list upload types, sign image URLs (`HMACSecretKey`), HTTPS, security headers, and keep Umbraco patched.
