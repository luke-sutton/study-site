# Forms & Validation

> **Remember:** A form needs **two actions**: a `GET` that shows it and a `[HttpPost]` + `[ValidateAntiForgeryToken]` one that handles it. Bind to a **view model** with only the editable fields; **data annotations** fill **`ModelState`**. Invalid: refill any drop-downs and `return View(form)` so the **validation tag helpers** show the errors. Valid: save, set a **`TempData`** message and **redirect** (Post/Redirect/Get). Browser checks are a convenience; the server check is what counts.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Add a form | A view model, a GET action, a `[HttpPost]` action, and a view with `<form asp-action="Create" method="post">` |
| Bind an input to a property | `<label asp-for="Name"></label> <input asp-for="Name" />` |
| Make a field required, limit its length | `[Required, StringLength(100)]` on the view model property |
| Require a number or drop-down choice | A **nullable** property: `[Required] public int? CategoryId` |
| Show a field's error | `<span asp-validation-for="Name"></span>` |
| Show errors not tied to a field | `<div asp-validation-summary="ModelOnly"></div>` |
| Check the result in the action | `if (!ModelState.IsValid) return View(form);` |
| Add my own error (needs the database) | `ModelState.AddModelError(nameof(form.Name), "Already taken.")` |
| A rule across two fields | `IValidatableObject.Validate()` on the view model |
| Fill a drop-down | `form.Categories = new SelectList(list, "Id", "Name")` + `<select asp-for="CategoryId" asp-items="Model.Categories">` |
| Show "Saved!" after redirecting | `TempData["Message"] = "Saved."; return RedirectToAction(…);` |
| Check fields in the browser too | `@section Scripts { <partial name="_ValidationScriptsPartial" /> }` |
| Protect the form from CSRF | `[ValidateAntiForgeryToken]` (the form tag helper adds the token) |
| Edit an existing record | GET `Edit(int id)` loads it into the view model; POST `Edit(int id, form)` saves |
| Share the fields between Create and Edit | A `_ProductForm.cshtml` partial ([Layouts & Partials](/notes/dotnet-mvc/layouts-and-partials#share-a-form-between-create-and-edit)) |

## Add a form

**1. A view model** with only the fields the form edits, plus anything the form needs to show:

```csharp
// Models/ProductFormModel.cs
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc.Rendering;

public class ProductFormModel
{
    [Required, StringLength(100)]
    public string Name { get; set; } = "";

    [Required, Range(0.01, 10_000)]
    public decimal? Price { get; set; }          // nullable so the box starts empty

    [Required(ErrorMessage = "Choose a category.")]
    [Display(Name = "Category")]
    public int? CategoryId { get; set; }

    // Filled by the controller for the drop-down; never posted back
    public IEnumerable<SelectListItem> Categories { get; set; } = [];
}
```

**2. Two actions**: one shows the form, one handles it:

```csharp
// Controllers/ProductsController.cs
public class ProductsController(IProductService products) : Controller
{
    // GET /Products/Create: show the empty form
    public async Task<IActionResult> Create()
    {
        var form = new ProductFormModel();
        await FillCategoriesAsync(form);
        return View(form);
    }

    // POST /Products/Create: handle the submitted form
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Create(ProductFormModel form)
    {
        if (ModelState.IsValid && await products.NameExistsAsync(form.Name))
            ModelState.AddModelError(nameof(form.Name), "A product with this name already exists.");

        if (!ModelState.IsValid)
        {
            await FillCategoriesAsync(form);     // the drop-down isn't posted back
            return View(form);                   // show the form again, with errors
        }

        var id = await products.CreateAsync(form);
        TempData["Message"] = $"Added {form.Name}.";
        return RedirectToAction(nameof(Details), new { id });   // Post/Redirect/Get
    }

    private async Task FillCategoriesAsync(ProductFormModel form) =>
        form.Categories = new SelectList(await products.GetCategoriesAsync(), "Id", "Name");
}
```

**3. The view**, built with tag helpers:

```cshtml
@* Views/Products/Create.cshtml *@
@model ProductFormModel

<h1>Add a product</h1>

<form asp-action="Create" method="post">
    <div asp-validation-summary="ModelOnly" class="text-danger"></div>

    <label asp-for="Name"></label>
    <input asp-for="Name" />
    <span asp-validation-for="Name" class="text-danger"></span>

    <label asp-for="Price"></label>
    <input asp-for="Price" />
    <span asp-validation-for="Price" class="text-danger"></span>

    <label asp-for="CategoryId"></label>
    <select asp-for="CategoryId" asp-items="Model.Categories">
        <option value="">Choose…</option>
    </select>
    <span asp-validation-for="CategoryId" class="text-danger"></span>

    <button type="submit">Save</button>
</form>

@section Scripts {
    <partial name="_ValidationScriptsPartial" />
}
```

Things to notice:

- `ModelState.IsValid` is decided **before** your action runs: binding and the attributes have been checked.
- When you return the view, the posted values are shown again, so the user only fixes what's wrong.
- Anything not posted back (the category list) must be **loaded again** before returning the view.

## Bind inputs to the model

**`asp-for`** reads a model property and writes the matching HTML: `id`, `name`, current value, input type and validation attributes. For `[Required, StringLength(100)] public string Name`:

```html
<label for="Name">Name</label>
<input type="text" data-val="true"
       data-val-length="The field Name must be a string with a maximum length of 100." data-val-length-max="100"
       data-val-required="The Name field is required." id="Name" maxlength="100" name="Name" value="" />
```

| Property | `<input asp-for>` type |
|---|---|
| `string` | `text` |
| `string` with `[EmailAddress]` | `email` |
| `string` with `[DataType(DataType.Password)]` | `password` (its value is never written back) |
| `int`, `long` | `number` |
| `decimal` | `text` (add `type="number" step="0.01"` yourself if you want the number keyboard) |
| `bool` | `checkbox`, plus a hidden `false` field so unticked boxes still post a value |
| `DateTime` | `datetime-local` |
| `DateOnly` | `text` (add `type="date"` yourself for a date picker) |

```cshtml
<textarea asp-for="Description" rows="4"></textarea>

<input type="radio" asp-for="Delivery" value="Standard" /> Standard
<input type="radio" asp-for="Delivery" value="Express" /> Express
```

For a nested or list property, `asp-for="Address.Postcode"` or `asp-for="Lines[0].Quantity"` writes names that model binding understands.

## Add validation rules

Put **data annotations** on the view model:

| Attribute | Checks |
|---|---|
| `[Required]` | Has a value (not null, not an empty string) |
| `[StringLength(100, MinimumLength = 2)]` | Text length (also adds `maxlength` to the input) |
| `[Range(1, 10)]` | Number (or date) within a range |
| `[EmailAddress]`, `[Phone]`, `[Url]` | Rough format checks (and the right input type) |
| `[RegularExpression("^[A-Z]{3}$")]` | Matches a pattern |
| `[Compare(nameof(Password))]` | Two fields match ("confirm password") |
| `[Display(Name = "Category")]` | The label text and the name used in messages |
| `[DataType(DataType.Password)]` | A hint for the input type, not a check |

Every attribute takes `ErrorMessage = "…"` to replace the default message.

> **Note:** With nullable reference types turned on (the default in new projects), a **non-nullable** `string` property is treated as `[Required]` even without the attribute. Use `string?` for optional text.

## Require a number or a drop-down choice

> **Gotcha:** Value types always have a value, so `[Required]` on an `int` can't catch an empty box: binding fails first with **"The value '' is invalid."** Make required numbers, dates and drop-down ids **nullable** (`int?`, `decimal?`, `DateOnly?`) with `[Required]`, and you get your own message and an empty box instead of `0`.

```csharp
[Required(ErrorMessage = "Choose a category.")]
public int? CategoryId { get; set; }
```

## Show errors in the view

| Tag helper | Shows |
|---|---|
| `<span asp-validation-for="Name">` | The error for one field |
| `<div asp-validation-summary="ModelOnly">` | Errors that aren't tied to a field (added with `AddModelError("", …)`) |
| `<div asp-validation-summary="All">` | Every error in one list |

After an invalid post, the field gets the CSS class `input-validation-error` and the span `field-validation-error`, so you can style them:

```html
<input type="text" class="input-validation-error" … id="Name" name="Name" value="" />
<span class="text-danger field-validation-error" data-valmsg-for="Name" data-valmsg-replace="true">The Name field is required.</span>
```

## Check a rule that needs the database

Rules such as "is this name already taken?" or "is it in stock?" can't be attributes. Check them in the action (or a service) and add the error yourself:

```csharp
if (await products.NameExistsAsync(form.Name))
    ModelState.AddModelError(nameof(form.Name), "A product with this name already exists.");

if (!await stock.IsAvailableAsync(form.ProductId, form.Quantity))
    ModelState.AddModelError("", "Sorry, there isn't enough stock.");   // "" = a form-level error
```

## Check a rule across two fields

Implement **`IValidatableObject`** on the view model:

```csharp
public class PromotionForm : IValidatableObject
{
    [Required, StringLength(50)]
    public string Title { get; set; } = "";

    [Required] public DateOnly? Starts { get; set; }
    [Required] public DateOnly? Ends { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext context)
    {
        if (Ends < Starts)
            yield return new ValidationResult("The end date must be after the start date.", [nameof(Ends)]);
    }
}
```

`Validate` only runs once **all the attributes have passed**, so a user may see this error only after fixing the others.

## Write a reusable rule

```csharp
// Models/Validation/NoBadWordsAttribute.cs
public class NoBadWordsAttribute : ValidationAttribute
{
    private static readonly string[] Banned = ["free money", "click here"];

    protected override ValidationResult? IsValid(object? value, ValidationContext context)
    {
        if (value is string text && Banned.Any(b => text.Contains(b, StringComparison.OrdinalIgnoreCase)))
            return new ValidationResult($"{context.DisplayName} contains a banned phrase.");
        return ValidationResult.Success;
    }
}

// [Required, StringLength(50), NoBadWords] public string Title { get; set; } = "";
```

## Fill a drop-down list

Give the view model a list of `SelectListItem`s, and bind the `<select>` with `asp-for` and `asp-items`:

```csharp
form.Categories = new SelectList(await products.GetCategoriesAsync(), "Id", "Name");
```

```cshtml
<select asp-for="CategoryId" asp-items="Model.Categories">
    <option value="">Choose…</option>
</select>
```

`asp-for` selects the option matching `CategoryId` when the form is shown again. For an enum: `asp-items="Html.GetEnumSelectList<Delivery>()"`.

> **Gotcha:** The list isn't posted back. When the POST action shows the form again after an error, load the list again first, or the drop-down is empty.

## Show a message after saving

After a **successful** POST, **redirect** instead of returning a view (Post/Redirect/Get). If you return a view, the browser's last request is still the POST, and pressing **Refresh** sends the form again: a second order, a duplicate product.

A redirect starts a **new request**, so `ViewData` is gone. **`TempData`** keeps a value until it's **read**, which is exactly one redirect later:

```csharp
TempData["Message"] = "Added Red pen.";      // in the POST action
return RedirectToAction(nameof(Details), new { id });
```

```cshtml
@* In the Details view, or once in _Layout.cshtml for every page *@
@if (TempData["Message"] is string message)
{
    <p class="alert alert-success">@message</p>
}
```

Refresh the page and the message has gone: reading it marked it for deletion. `TempData.Peek("Message")` reads without removing; `TempData.Keep()` keeps everything for another request. TempData is stored in a cookie by default, so keep it to short strings.

## Check fields in the browser as well

`asp-for` writes the rules into the HTML as `data-val-*` attributes. The template's `_ValidationScriptsPartial` loads **jQuery Validation** and **jQuery Unobtrusive Validation**, which read them and show errors **before** the form is submitted:

```cshtml
@section Scripts {
    <partial name="_ValidationScriptsPartial" />
}
```

> **Warning:** Client-side validation is for **convenience**. Anyone can turn JavaScript off or send a request with `curl`. The server's `ModelState.IsValid` check is the one that protects your data, so never skip it.

## Edit existing data

The Edit pair looks the same, with the id from the route:

```csharp
// GET /Products/Edit/5
public async Task<IActionResult> Edit(int id)
{
    var product = await products.GetAsync(id);
    if (product is null) return NotFound();

    var form = new ProductFormModel { Name = product.Name, Price = product.Price, CategoryId = product.CategoryId };
    await FillCategoriesAsync(form);
    return View(form);
}

// POST /Products/Edit/5
[HttpPost]
[ValidateAntiForgeryToken]
public async Task<IActionResult> Edit(int id, ProductFormModel form)
{
    if (!ModelState.IsValid)
    {
        await FillCategoriesAsync(form);
        return View(form);
    }

    if (!await products.UpdateAsync(id, form)) return NotFound();

    TempData["Message"] = "Changes saved.";
    return RedirectToAction(nameof(Details), new { id });
}
```

In the view, `<form asp-action="Edit" method="post">` posts back to `/Products/Edit/5`: the tag helper reuses the current `id` from the URL. How `UpdateAsync` saves the change is on [Database with EF Core](/notes/dotnet-mvc/database-with-ef-core).

## Stop users setting fields they shouldn't

Model binding fills **any** property whose name matches a posted field. Bind to the `Product` entity, and someone can add `Discontinued=true` or `IsAdmin=true` to the request with the browser's developer tools (**over-posting**). A view model only has the fields the form should change, which is why the form above uses one.

If you must bind to an entity, `[Bind("Name,Price")]` on the parameter limits which properties are bound, and `[BindNever]` on a property stops it ever being bound. A view model is simpler and safer.

## Protect forms from cross-site requests

A `<form method="post">` built with tag helpers includes a hidden **anti-forgery token**:

```html
<input name="__RequestVerificationToken" type="hidden" value="CfDJ8Bia…" />
```

`[ValidateAntiForgeryToken]` on the POST action rejects any request without a valid token with **400 Bad Request**. That stops another website tricking a signed-in user's browser into posting your form (**CSRF**). Put it on every action that changes data, or turn it on for the whole site: see [Sign-in & Security](/notes/dotnet-mvc/sign-in-and-security#protect-every-form-from-csrf).

## How it works

### The form loop

```text
GET  /Products/Create  ─▶ Create()            ─▶ empty form
POST /Products/Create  ─▶ Create(form)
                            ├─ invalid ─▶ View(form): same page, fields kept, errors shown (200)
                            └─ valid   ─▶ save ─▶ RedirectToAction(Details) (302)
GET  /Products/Details/4 ─▶ "Added Red pen." message, then the product
```

### Where data can live

| Storage | Lasts | Use for |
|---|---|---|
| `ViewData` / `ViewBag` | This request | Extras for this view |
| `TempData` | Until read (normally one redirect) | "Saved!" messages after Post/Redirect/Get |
| Session (`AddSession` + `UseSession`) | The user's visit | Small per-user state, such as a basket id |
| Database | For ever | Anything that matters |

## Quick recap

- A GET action shows the form; a `[HttpPost]` action with `[ValidateAntiForgeryToken]` handles it.
- Bind to a view model with only the editable fields (no over-posting); `asp-for` for labels and inputs.
- Attributes fill `ModelState`; nullable types for required numbers and ids; `AddModelError` for database rules; `IValidatableObject` for cross-field rules.
- Invalid: refill drop-downs and `return View(form)`; `asp-validation-for` and `asp-validation-summary` show the errors.
- Valid: save, set `TempData["Message"]`, `RedirectToAction` (Post/Redirect/Get).
- Client-side validation (`_ValidationScriptsPartial`) is a nicety; the server check is what counts.
