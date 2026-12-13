# Input Validation

> **Remember:** **Never trust input.** Check everything that arrives from outside (body, route, query string, headers, files) at the **edge** of your API, using **DTOs** with validation rules. Return **400** with a `ValidationProblemDetails` body when the shape is wrong, and check **business rules** (stock, permissions, duplicates) in your services. Client-side checks are for convenience only.

## Why validate?

Anything that comes over the network can be **anything**: a typo, an old version of your app, or someone deliberately sending odd data with a tool like `curl`. Validation:

- stops bad data reaching your database (a negative price, an empty name),
- gives the caller a **clear, fixable** error instead of a 500,
- is one layer of **security**: limits on length and format make attacks harder. It's **not** a replacement for parameterised queries or output encoding (see [Injection Attacks](/notes/security/injection-attacks)).

> **Warning:** Checks in the browser (`required`, Vue form rules) only help honest users. Anyone can skip them and call your API directly, so the **server must always validate too**.

## Layers of validation

| Layer | Checks | Example | How |
|---|---|---|---|
| Binding / types | Can the input be read at all? | `"price": "abc"` for a `decimal` | Automatic 400 |
| Shape (DTO rules) | Required fields, lengths, ranges, formats | Name 1–100 characters, price > 0 | Data annotations, FluentValidation |
| Cross-field rules | Fields that depend on each other | Check-out after check-in | `IValidatableObject`, FluentValidation |
| Business rules | Needs the database or current state | Is the product in stock? Is the email already registered? | Your service, returning 404/409/422 |
| Database | Last line of defence | `NOT NULL`, unique index, foreign keys | Constraints in migrations |

## Validate DTOs, not entities

Accept a **DTO** (a small class or record made for this one request) rather than the class you store in the database. You choose exactly which fields can be sent, which prevents **over-posting**:

```csharp
public class User                       // what's stored
{
    public int Id { get; set; }
    public string Email { get; set; } = "";
    public bool IsAdmin { get; set; }   // a caller must never set this
}

public record UpdateProfile(string Email);   // what a caller may send: no IsAdmin to set
```

If the endpoint accepted `User`, anyone could send `{"email":"me@example.com","isAdmin":true}` and make themselves an admin. Add the rules to the DTO with **data annotations** (in `System.ComponentModel.DataAnnotations`):

```csharp
public record CreateProduct(
    [Required, StringLength(100)] string Name,
    [Range(0.01, 10_000)] decimal Price,
    [EmailAddress] string? ContactEmail);
```

On a record, put the attributes on the constructor parameters as above. (Older code writes `[property: Required]`; from .NET 10 controllers reject that on records with an error at start-up.)

### Common attributes

| Attribute | Checks |
|---|---|
| `[Required]` | Not null (and not an empty string) |
| `[StringLength(100, MinimumLength = 2)]` | Text length |
| `[MinLength]` / `[MaxLength]` | Length of a string or collection |
| `[Range(1, 10)]` | Number (or date) within a range |
| `[EmailAddress]`, `[Phone]`, `[Url]` | Rough format checks |
| `[RegularExpression("^[A-Z]{3}$")]` | Matches a pattern |
| `[Compare(nameof(Password))]` | Two fields are equal (confirm password) |

## Controller APIs: automatic 400s

With `[ApiController]` on a controller, ASP.NET Core validates the DTO **before** your action runs. If anything fails, it returns **400 Bad Request** automatically and your code never sees the bad data.

```csharp
[ApiController]
[Route("api/products")]
public class ProductsController : ControllerBase
{
    [HttpPost]
    public IActionResult Create(CreateProduct dto)
    {
        // Only reached when dto is valid
        return CreatedAtAction(nameof(Get), new { id = 1 }, dto);
    }

    [HttpGet("{id:int}")]
    public IActionResult Get(int id) => Ok();
}
```

## Minimal APIs: `AddValidation()` (.NET 10)

From .NET 10, Minimal APIs can validate the same attributes. Turn it on once:

```csharp
builder.Services.AddValidation();
builder.Services.AddProblemDetails();   // full Problem Details shape for errors (see Dependency Injection & Middleware)

app.MapPost("/products", (CreateProduct dto) => TypedResults.Created("/products/1", dto));

// Attributes work on route and query parameters too
app.MapGet("/products", ([Range(1, 100)] int pageSize = 20) => TypedResults.Ok(pageSize));
```

Sending `{"name": "", "price": 0, "contactEmail": "nope"}` (to either kind of endpoint, with `AddProblemDetails()` registered) returns:

```json
{
  "type": "https://tools.ietf.org/html/rfc9110#section-15.5.1",
  "title": "One or more validation errors occurred.",
  "status": 400,
  "errors": {
    "Name": ["The Name field is required."],
    "Price": ["The field Price must be between 0.01 and 10000."],
    "ContactEmail": ["The ContactEmail field is not a valid e-mail address."]
  },
  "traceId": "00-9f1c…-00"
}
```

This shape is **`ValidationProblemDetails`**, based on the "Problem Details" standard (RFC 9457). A front end can read `errors` and show each message next to the right field (see [Form & Input Validation](/notes/vue/form-and-input-validation) in Vue).

> **Gotcha:** Without `AddValidation()`, a Minimal API ignores the attributes completely: the handler runs with an empty name. It also skips DTOs that aren't `public` (a plain `record CreateProduct(…)` at the bottom of `Program.cs` is `internal`), so write `public record`. And without `AddProblemDetails()`, the Minimal API response has only `title` and `errors` (controllers always include `type` and `status`). On .NET 8 and 9 there's no `AddValidation()`; use FluentValidation (below) or an endpoint filter.

JSON that can't be read at all (`"price": "abc"`) is rejected before validation runs, also with a 400.

## Rules that involve more than one field

Implement `IValidatableObject` to add your own checks. They run after the attribute checks pass, for both controllers and Minimal APIs.

```csharp
public class CreateBooking : IValidatableObject
{
    public DateOnly CheckIn { get; set; }
    public DateOnly CheckOut { get; set; }

    [Range(1, 8)]
    public int Guests { get; set; }

    public IEnumerable<ValidationResult> Validate(ValidationContext context)
    {
        if (CheckOut <= CheckIn)
            yield return new ValidationResult("Check-out must be after check-in.", [nameof(CheckOut)]);
    }
}
```

## FluentValidation (popular library)

**FluentValidation** keeps rules in a separate class, which reads well when there are many of them and is easy to unit test.

```csharp
public class CreateBookingValidator : AbstractValidator<CreateBooking>
{
    public CreateBookingValidator()
    {
        RuleFor(b => b.Guests).InclusiveBetween(1, 8);
        RuleFor(b => b.CheckOut).GreaterThan(b => b.CheckIn)
            .WithMessage("Check-out must be after check-in.");
    }
}

// dotnet add package FluentValidation
builder.Services.AddScoped<IValidator<CreateBooking>, CreateBookingValidator>();

app.MapPost("/bookings", async (CreateBooking dto, IValidator<CreateBooking> validator) =>
{
    var result = await validator.ValidateAsync(dto);
    if (!result.IsValid)
        return Results.ValidationProblem(result.ToDictionary());   // same 400 shape as above

    return Results.Created("/bookings/1", dto);
});
```

## Business rules belong in services

"Is this email already registered?" needs the database, so it isn't a DTO rule. Check it in the service and return a suitable status:

| Situation | Status |
|---|---|
| The input's **shape** is wrong | **400** Bad Request (`ValidationProblemDetails`) |
| The thing referred to doesn't exist | **404** Not Found |
| It clashes with current state (duplicate email, stale version) | **409** Conflict |
| Well-formed, but breaks a business rule (not enough stock) | **422** Unprocessable Content |

```csharp
app.MapPost("/users", async (CreateUser dto, UserService users) =>
{
    if (await users.EmailExistsAsync(dto.Email))
        return Results.Problem("That email is already registered.", statusCode: StatusCodes.Status409Conflict);

    var user = await users.CreateAsync(dto);
    return Results.Created($"/users/{user.Id}", user);
});
```

## Good habits

- **Allow-list, don't block-list.** Say what **is** allowed (`^[A-Z]{3}$`) rather than trying to list every bad character.
- **Limit sizes.** Put a maximum length on every string and collection. Kestrel limits request bodies to about 30 MB by default; lower it for endpoints that only need a little.
- **Validate IDs from the route against the current user.** `GET /orders/42` is well-formed, but is order 42 **theirs**? That's authorisation (see [Authorisation & Access Control](/notes/security/authorisation-and-access-control)).
- **Validation isn't sanitisation.** Validation **rejects** bad input. Don't try to "clean" text by deleting `<script>`: store what the user typed, and **encode it on output** (Vue's `{{ }}` does this for you in the front end).
- **Check uploaded files:** size, extension **and** content type, and save them with a generated name, never the one the user sent.
- **Return all the errors at once**, so the user can fix everything in one go.

## Quick recap

- Validate every input on the server; browser checks are only for convenience.
- Use DTOs with data annotations (`[Required]`, `[StringLength]`, `[Range]`…) to avoid over-posting.
- `[ApiController]` (controllers) and `AddValidation()` (Minimal APIs, .NET 10) return **400** with `ValidationProblemDetails` automatically.
- `IValidatableObject` or FluentValidation for cross-field rules.
- Business rules live in services: 404, 409 or 422 as appropriate.
- Allow-list, limit sizes, and encode on output instead of "cleaning" input.
