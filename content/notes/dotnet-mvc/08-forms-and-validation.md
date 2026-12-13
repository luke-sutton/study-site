# Forms & Validation

> **Remember:** A form needs **two actions**: a `GET` that shows it and a `[HttpPost]` that handles it. **Model binding** fills a **view model** from the posted fields; **data annotations** (`[Required]`, `[Range]`) fill **`ModelState`**. If `ModelState.IsValid` is `false`, return the same view so the **validation tag helpers** show the errors; if it's valid, save and **redirect** (Post/Redirect/Get), with a **`TempData`** message for the next page. Always validate on the server: browser checks are only a convenience.

## The form loop

```text
GET  /Products/Create  ─▶ Create()            ─▶ empty form
POST /Products/Create  ─▶ Create(form)
                            ├─ invalid ─▶ View(form): same page, fields kept, errors shown (200)
                            └─ valid   ─▶ save ─▶ RedirectToAction(Details) (302)
GET  /Products/Details/4 ─▶ "Added Red pen." message, then the product
```

## Step 1: a view model for the form

Bind forms to a class made for that form, not to your database entity:

```csharp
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

Why a view model?

- **Over-posting protection.** Model binding fills **any** property whose name matches a posted field. If you bind to the `Product` entity, someone can add `Discontinued=true` or `IsAdmin=true` to the request with the browser's developer tools. A view model only has the fields the form should change.
- It can hold things the form needs that aren't in the database, such as the list of categories for a drop-down.
- Validation rules for **this form** live in one place.

> **Note:** If you must bind to an entity, `[Bind("Name,Price")]` on the parameter limits which properties are bound, and `[BindNever]` on a property stops it ever being bound. A view model is simpler and safer.

## Step 2: the two actions

```csharp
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

Things to notice:

- `ModelState.IsValid` is already decided **before** your action runs: binding and the attributes have been checked.
- `AddModelError` adds your own errors, such as rules that need the database. The first argument is the property name; `""` means a general error for the whole form.
- When you return the view, the posted values are shown again, so the user only fixes what's wrong.
- Anything not posted back (the category list) must be **loaded again** before returning the view.

## Step 3: the view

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

> **Tip:** Create and Edit forms are usually identical. Put the fields in a partial view (`_ProductForm.cshtml`) and render it from both with `<partial name="_ProductForm" model="Model" />`.

## Validation attributes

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

Every attribute takes `ErrorMessage = "…"` to replace the default English message.

> **Gotcha:** Value types always have a value, so `[Required]` on an `int` can't catch an empty box: binding fails first with **"The value '' is invalid."** Make required numbers, dates and drop-down ids **nullable** (`int?`, `decimal?`, `DateOnly?`) with `[Required]`, and you get your own message and an empty box instead of `0`.

> **Note:** With nullable reference types turned on (the default in new projects), a **non-nullable** `string` property is treated as `[Required]` even without the attribute. Use `string?` for optional text.

### Rules across several fields

Implement **`IValidatableObject`** for rules that compare properties:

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

### A reusable custom attribute

```csharp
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

Rules that need the **database** (is this email already registered? is it in stock?) belong in the action or a service, added with `ModelState.AddModelError`, as in the Create action above.

## Client-side validation

`asp-for` writes the rules into the HTML as `data-val-*` attributes. The template's `_ValidationScriptsPartial` loads **jQuery Validation** and **jQuery Unobtrusive Validation**, which read those attributes and show errors **before** the form is submitted.

```cshtml
@section Scripts {
    <partial name="_ValidationScriptsPartial" />
}
```

> **Warning:** Client-side validation is for **convenience**. Anyone can turn JavaScript off or send a request with `curl`. The server-side `ModelState.IsValid` check is the one that protects your data, so never skip it.

## Post/Redirect/Get and `TempData`

After a **successful** POST, redirect instead of returning a view. If you return a view, the browser's last request is still the POST, and pressing **Refresh** asks to send the form again: a second order, a duplicate product.

```text
POST /Products/Create ─▶ 302 Location: /Products/Details/4 ─▶ GET /Products/Details/4
```

A redirect starts a **new request**, so `ViewData` is gone. `TempData` keeps a value until it's **read**, which is exactly one redirect later:

```csharp
TempData["Message"] = "Added Red pen.";      // in the POST action
return RedirectToAction(nameof(Details), new { id });
```

```cshtml
@* In the Details view, or once in the layout for every page *@
@if (TempData["Message"] is string message)
{
    <p class="alert alert-success">@message</p>
}
```

Refresh the details page and the message has gone: reading it marked it for deletion. (`TempData.Peek("Message")` reads without removing; `TempData.Keep()` keeps everything for another request.) By default TempData is stored in a cookie, so keep it to short strings.

| Storage | Lasts | Use for |
|---|---|---|
| `ViewData` / `ViewBag` | This request | Extras for this view |
| `TempData` | Until read (normally one redirect) | "Saved!" messages after PRG |
| Session (`AddSession` + `UseSession`) | The user's visit | Small per-user state, such as a basket id |
| Database | For ever | Anything that matters |

## Anti-forgery tokens

A `<form method="post">` built with tag helpers includes a hidden token:

```html
<input name="__RequestVerificationToken" type="hidden" value="CfDJ8Bia…" />
```

`[ValidateAntiForgeryToken]` on the POST action rejects any request without a valid token with **400 Bad Request**. This stops another website tricking a signed-in user's browser into posting your form (**CSRF**). Put it on every action that changes data, or turn it on globally: see [Security & Authentication](/notes/dotnet-mvc/security-and-authentication).

## Editing existing data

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

In the view, `<form asp-action="Edit" method="post">` posts back to `/Products/Edit/5`: the tag helper reuses the current `id` from the URL. How `UpdateAsync` saves the change is on [Entity Framework Core](/notes/dotnet-mvc/entity-framework-core).

## Quick recap

- A GET action shows the form; a `[HttpPost]` action with `[ValidateAntiForgeryToken]` handles it.
- Bind to a view model with only the editable fields, which prevents over-posting.
- Attributes fill `ModelState`; add your own errors with `AddModelError`; `IValidatableObject` for cross-field rules; nullable types for required numbers and ids.
- Invalid: refill drop-downs and `return View(form)`; the validation tag helpers show the errors.
- Valid: save, set `TempData["Message"]`, `RedirectToAction` (Post/Redirect/Get).
- Client-side validation (`_ValidationScriptsPartial`) is a nicety; the server check is what counts.
