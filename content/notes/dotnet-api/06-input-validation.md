# Input Validation

> **Remember:** **Never trust input.** Accept a **DTO** with validation attributes (`[Required]`, `[StringLength]`, `[Range]`…). Controllers with `[ApiController]` reject invalid input with a **400** `ValidationProblemDetails` automatically; Minimal APIs do the same once you call **`AddValidation()`** (.NET 10). Put cross-field rules in `IValidatableObject` or FluentValidation, and **business rules** (duplicates, stock) in services, returning 404, 409 or 422. Browser checks are only for convenience.

## Cheat sheet

| I want to… | Minimal API | Controller |
|---|---|---|
| Accept only the fields a caller may set | A DTO record, never the database entity | Same |
| Require a field, limit its length | `[Required, StringLength(100)] string Name` on the DTO | Same |
| Turn validation on | `builder.Services.AddValidation()` (.NET 10) | Automatic with `[ApiController]` |
| Get the full error shape | `builder.Services.AddProblemDetails()` | Automatic |
| Check a query or route value | `[Range(1, 100)] int pageSize = 20` (with `AddValidation()`) | `[Range(1, 100)] int pageSize = 20` |
| A rule across two fields | `IValidatableObject.Validate()` on the DTO | Same |
| Many rules, or rules needing services | FluentValidation + `Results.ValidationProblem(result.ToDictionary())` | FluentValidation + `ValidationProblem(ModelState)` |
| "That email is already taken" | Service check → `TypedResults.Problem(…, statusCode: 409)` | Service check → `Problem(…, statusCode: 409)` |
| Reject unknown JSON properties | `UnmappedMemberHandling.Disallow` ([Requests & Responses](/notes/dotnet-api/requests-and-responses#reject-missing-or-unknown-properties)) | Same |
| Limit the body size | `[RequestSizeLimit(1_000_000)]` / `.WithMetadata(new RequestSizeLimitAttribute(…))` | `[RequestSizeLimit(1_000_000)]` |

## Accept a DTO, not the entity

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

If the endpoint accepted `User`, anyone could send `{"email":"me@example.com","isAdmin":true}` and make themselves an admin. This applies equally to both styles.

## Add rules to a DTO

Put **data annotations** (from `System.ComponentModel.DataAnnotations`) on the DTO:

```csharp
// Features/Products/ProductDtos.cs
using System.ComponentModel.DataAnnotations;

public record CreateProduct(
    [Required, StringLength(100)] string Name,
    [Range(0.01, 10_000)] decimal Price,
    [EmailAddress] string? ContactEmail);
```

On a record, put the attributes on the constructor parameters as above. (Older code writes `[property: Required]`; from .NET 10, controllers reject that on records with an error at start-up.)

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

## Turn validation on

**Minimal API:** from .NET 10, call **`AddValidation()`** once. Add **`AddProblemDetails()`** too, for the full error shape:

```csharp
// Program.cs
builder.Services.AddValidation();
builder.Services.AddProblemDetails();

app.MapPost("/products", (CreateProduct dto) => TypedResults.Created("/products/1", dto));

// Attributes work on route and query parameters too
app.MapGet("/products", ([Range(1, 100)] int pageSize = 20) => TypedResults.Ok(pageSize));
```

**Controller:** nothing to add. With **`[ApiController]`**, the DTO and parameters are validated **before** the action runs, and invalid input never reaches your code:

```csharp
[ApiController]
[Route("api/products")]
public class ProductsController : ControllerBase
{
    [HttpPost]
    public IActionResult Create(CreateProduct dto)                     // only reached when dto is valid
        => CreatedAtAction(nameof(Get), new { id = 1 }, dto);

    [HttpGet]
    public IActionResult List([Range(1, 100)] int pageSize = 20) => Ok(pageSize);

    [HttpGet("{id:int}")]
    public IActionResult Get(int id) => Ok();
}
```

Sending `{"name": "", "price": 0, "contactEmail": "nope"}` to either returns:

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

This shape is **`ValidationProblemDetails`**, based on the "Problem Details" standard (RFC 9457). A front end can read `errors` and show each message next to the right field (see [Forms & Validation](/notes/vue/forms-and-validation#show-the-servers-validation-errors) in Vue).

> **Gotcha:** Without `AddValidation()`, a Minimal API **ignores** the attributes: the handler runs with an empty name. It also skips DTOs that aren't `public` (a plain `record CreateProduct(…)` at the bottom of `Program.cs` is `internal`), so write `public record`. On .NET 8 and 9 there's no `AddValidation()`; use FluentValidation (below) or an endpoint filter.

JSON that can't be read at all (`"price": "abc"`) is rejected before validation runs, also with a 400.

## Check a rule across two fields

Implement **`IValidatableObject`** to add your own checks. They run after the attribute checks pass, in both styles:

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

## Keep many rules in a validator class

**FluentValidation** keeps rules in a separate class, which reads well when there are many of them, can use services, and is easy to unit test:

```bash
dotnet add package FluentValidation.DependencyInjectionExtensions
```

```csharp
// Features/Bookings/CreateBookingValidator.cs
using FluentValidation;

public class CreateBookingValidator : AbstractValidator<CreateBooking>
{
    public CreateBookingValidator()
    {
        RuleFor(b => b.Guests).InclusiveBetween(1, 8);
        RuleFor(b => b.CheckOut).GreaterThan(b => b.CheckIn)
            .WithMessage("Check-out must be after check-in.");
    }
}

// Program.cs: registers every validator in the project
builder.Services.AddValidatorsFromAssemblyContaining<CreateBookingValidator>();
```

**Minimal API:** ask for the validator and return `ValidationProblem`:

```csharp
app.MapPost("/bookings", async (CreateBooking dto, IValidator<CreateBooking> validator) =>
{
    var result = await validator.ValidateAsync(dto);
    if (!result.IsValid)
        return Results.ValidationProblem(result.ToDictionary());   // the same 400 shape as above

    return Results.Created("/bookings/1", dto);
});
```

**Controller:** copy the errors into `ModelState`:

```csharp
[HttpPost]
public async Task<IActionResult> Create(CreateBooking dto, [FromServices] IValidator<CreateBooking> validator)
{
    var result = await validator.ValidateAsync(dto);
    if (!result.IsValid)
    {
        foreach (var error in result.Errors) ModelState.AddModelError(error.PropertyName, error.ErrorMessage);
        return ValidationProblem(ModelState);
    }
    return Created("/bookings/1", dto);
}
```

## Check business rules in a service

"Is this email already registered?" needs the database, so it isn't a DTO rule. Check it in the service and return a suitable status:

**Minimal API:**

```csharp
app.MapPost("/users", async (CreateUser dto, UserService users) =>
{
    if (await users.EmailExistsAsync(dto.Email))
        return Results.Problem("That email is already registered.", statusCode: StatusCodes.Status409Conflict);

    var user = await users.CreateAsync(dto);
    return Results.Created($"/users/{user.Id}", user);
});
```

**Controller:**

```csharp
[HttpPost]
public async Task<IActionResult> Create(CreateUser dto)
{
    if (await users.EmailExistsAsync(dto.Email))
        return Problem("That email is already registered.", statusCode: StatusCodes.Status409Conflict);

    var user = await users.CreateAsync(dto);
    return Created($"/users/{user.Id}", user);
}
```

| Situation | Status |
|---|---|
| The input's **shape** is wrong | **400** Bad Request (`ValidationProblemDetails`) |
| The thing referred to doesn't exist | **404** Not Found |
| It clashes with current state (duplicate email, stale version) | **409** Conflict |
| Well-formed, but breaks a business rule (not enough stock) | **422** Unprocessable Content |

## Limit how much a caller can send

Put a maximum length on every string and collection in your DTOs. For the request body as a whole, Kestrel allows about 30 MB by default; lower it where an endpoint only needs a little:

```csharp
// Minimal API
app.MapPost("/comments", (CreateComment dto) => …)
   .WithMetadata(new RequestSizeLimitAttribute(10_000));   // 10 KB

// Controller
[HttpPost]
[RequestSizeLimit(10_000)]
public IActionResult Create(CreateComment dto) => …;
```

A body over the limit is rejected with **413 Content Too Large**. With `UseExceptionHandler()` in a controller API, add the `BadHttpRequestException` handler from [Errors & Logging](/notes/dotnet-api/errors-and-logging#keep-400-and-413-errors-from-turning-into-500s), or it comes out as a 500.

## How it works

### Why validate?

Anything that comes over the network can be **anything**: a typo, an old version of your app, or someone deliberately sending odd data with `curl`. Validation stops bad data reaching your database, gives the caller a **clear, fixable** error instead of a 500, and is one layer of **security**. It's **not** a replacement for parameterised queries or output encoding (see [Injection Attacks](/notes/security/injection-attacks)).

> **Warning:** Checks in the browser (`required`, Vue form rules) only help honest users. Anyone can skip them and call your API directly, so the **server must always validate too**.

### Layers of validation

| Layer | Checks | Example | How |
|---|---|---|---|
| Binding / types | Can the input be read at all? | `"price": "abc"` for a `decimal` | Automatic 400 |
| Shape (DTO rules) | Required fields, lengths, ranges, formats | Name 1–100 characters, price > 0 | Data annotations, FluentValidation |
| Cross-field rules | Fields that depend on each other | Check-out after check-in | `IValidatableObject`, FluentValidation |
| Business rules | Needs the database or current state | In stock? Email already registered? | Your service, returning 404/409/422 |
| Database | Last line of defence | `NOT NULL`, unique index, foreign keys | Constraints in migrations |

### Good habits

- **Allow-list, don't block-list.** Say what **is** allowed (`^[A-Z]{3}$`) rather than trying to list every bad character.
- **Validate ids from the route against the current user.** `GET /orders/42` is well-formed, but is order 42 **theirs**? That's authorisation ([Sign-in & Security](/notes/dotnet-api/sign-in-and-security#only-let-people-see-their-own-data)).
- **Validation isn't sanitisation.** Validation **rejects** bad input. Don't try to "clean" text by deleting `<script>`: store what the user typed, and **encode it on output**.
- **Check uploaded files:** size, extension **and** content type, and save them with a generated name.
- **Return all the errors at once**, so the user can fix everything in one go.

## Quick recap

- Validate every input on the server; browser checks are only for convenience.
- Accept DTOs (no over-posting) with `[Required]`, `[StringLength]`, `[Range]`… on record constructor parameters.
- Controllers: automatic 400 with `[ApiController]`. Minimal APIs: `AddValidation()` + `AddProblemDetails()` (.NET 10), and `public` DTOs.
- `IValidatableObject` or FluentValidation for cross-field rules (`Results.ValidationProblem` / `ValidationProblem(ModelState)`).
- Business rules live in services: 404, 409 or 422.
- Limit sizes, allow-list, and encode on output instead of "cleaning" input.
