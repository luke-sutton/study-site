# Testing

> **Remember:** Test **business rules** with fast **unit tests**, test **controller actions** by calling them directly and checking the **result** (`ViewResult`, `RedirectToActionResult`, `NotFoundResult`), and test **real pages** with **integration tests**: `WebApplicationFactory` runs the whole app in memory, so you can request a page and check its **HTML**, check **redirects** to the login page, and **post forms** (fetching the anti-forgery token first). Keep a few **end-to-end** browser tests (Playwright) for the most important journeys.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Add a test project | `dotnet new xunit -n Shop.Tests`, `dotnet add Shop.Tests reference Shop`, add `Microsoft.AspNetCore.Mvc.Testing` |
| Run the tests | `dotnet test` |
| One test / several inputs | `[Fact]` / `[Theory]` + `[InlineData(…)]` |
| Fake a service | `var products = Substitute.For<IProductService>();` (NSubstitute) |
| A logger that does nothing | `NullLogger<ProductsController>.Instance` |
| Check an action shows a view | `var view = Assert.IsType<ViewResult>(result); Assert.IsType<Product>(view.Model);` |
| Check an action redirects | `var r = Assert.IsType<RedirectToActionResult>(result); Assert.Equal("Details", r.ActionName);` |
| Check a 404 | `Assert.IsType<NotFoundResult>(result);` |
| Pretend validation failed | `controller.ModelState.AddModelError("Name", "Required");` |
| Run the real site in memory | `WebApplicationFactory<Program>` + `CreateClient()` |
| Swap the database or email sender | A custom factory with `ConfigureTestServices` |
| Check a page's HTML | `await client.GetStringAsync("/Products")` + `Assert.Contains(…)` (or AngleSharp) |
| See a redirect instead of following it | `CreateClient(new() { AllowAutoRedirect = false })` |
| Post a form | GET it first, read `__RequestVerificationToken`, post it with the fields |
| Be signed in | A test `AuthenticationHandler` in `ConfigureTestServices` |
| Test in a real browser | Playwright |

## Add a test project

```bash
dotnet new xunit -n Shop.Tests
dotnet add Shop.Tests reference Shop                             # the MVC project
dotnet add Shop.Tests package Microsoft.AspNetCore.Mvc.Testing   # WebApplicationFactory
dotnet add Shop.Tests package NSubstitute                        # fakes
dotnet test
```

A solution usually keeps them side by side: `Shop/` and `Shop.Tests/`. Your IDE's test explorer runs and debugs the same tests.

## Test business logic

```csharp
public class PriceCalculatorTests
{
    [Fact]
    public void Applies_ten_percent_discount_for_members()
    {
        // Arrange
        var calc = new PriceCalculator();
        // Act
        var price = calc.Calculate(100m, isMember: true);
        // Assert
        Assert.Equal(90m, price);
    }

    [Theory]                                      // the same test with several inputs
    [InlineData(0, 0)]
    [InlineData(100, 100)]
    [InlineData(250, 225)]
    public void Discounts_orders_over_200(decimal total, decimal expected)
        => Assert.Equal(expected, new PriceCalculator().Calculate(total, isMember: false));
}
```

**Arrange → Act → Assert**, one behaviour per test, and a name that says what should happen.

## Test a controller action

Because the controller receives its services through the constructor ([Services & Dependency Injection](/notes/dotnet-mvc/services-and-dependency-injection)), a test can pass in a **fake** and call the action like any method. The `ProductsController` from [Forms & Validation](/notes/dotnet-mvc/forms-and-validation) takes an `IProductService` and an `ILogger<ProductsController>`:

```csharp
public class ProductsControllerTests
{
    private readonly IProductService _products = Substitute.For<IProductService>();

    [Fact]
    public async Task Details_shows_the_product()
    {
        _products.GetAsync(1).Returns(new Product { Id = 1, Name = "Blue pen" });
        var controller = new ProductsController(_products, NullLogger<ProductsController>.Instance);

        var result = await controller.Details(1);

        var view = Assert.IsType<ViewResult>(result);
        var model = Assert.IsType<Product>(view.Model);
        Assert.Equal("Blue pen", model.Name);
    }

    [Fact]
    public async Task Details_returns_404_for_a_missing_product()
    {
        _products.GetAsync(99).Returns((Product?)null);
        var controller = new ProductsController(_products, NullLogger<ProductsController>.Instance);

        var result = await controller.Details(99);

        Assert.IsType<NotFoundResult>(result);
    }

    [Fact]
    public async Task Create_shows_the_form_again_when_invalid()
    {
        _products.GetCategoriesAsync().Returns(new List<Category>());
        var controller = new ProductsController(_products, NullLogger<ProductsController>.Instance);
        controller.ModelState.AddModelError("Name", "Required");   // pretend validation failed

        var result = await controller.Create(new ProductFormModel());

        var view = Assert.IsType<ViewResult>(result);
        Assert.IsType<ProductFormModel>(view.Model);
        await _products.DidNotReceive().CreateAsync(Arg.Any<ProductFormModel>());
    }

    [Fact]
    public async Task Create_saves_and_redirects_to_details()
    {
        _products.CreateAsync(Arg.Any<ProductFormModel>()).Returns(42);
        var controller = new ProductsController(_products, NullLogger<ProductsController>.Instance)
        {
            TempData = Substitute.For<ITempDataDictionary>()       // the action writes a message
        };

        var result = await controller.Create(new ProductFormModel { Name = "Red pen", Price = 2m, CategoryId = 1 });

        var redirect = Assert.IsType<RedirectToActionResult>(result);
        Assert.Equal("Details", redirect.ActionName);
        Assert.Equal(42, redirect.RouteValues!["id"]);
    }
}
```

What these tests can and can't tell you:

- ✓ The action's **decisions**: 404 for a missing product, the form again when invalid, nothing saved, a redirect with the new id.
- ✗ Validation attributes **don't run** when you call an action directly; `ModelState` is valid unless you add an error yourself, as above.
- ✗ Routing, `[Authorize]`, `[ValidateAntiForgeryToken]` and the **view's HTML** aren't involved. That's what integration tests are for.

| Test double | Purpose |
|---|---|
| **Stub** | Returns canned answers (`.Returns(...)`) |
| **Mock** | Checks it was called correctly (`.Received(1)`, `.DidNotReceive()`) |
| **Fake** | A simple working version (an in-memory email sender) |

> **Tip:** `NullLogger<T>.Instance` (from `Microsoft.Extensions.Logging.Abstractions`) is a logger that does nothing: handy whenever a class needs an `ILogger<T>` in a test.

## Run the real site in a test

`WebApplicationFactory<Program>` starts your **real** app (the same `Program.cs`, services, middleware, routes and views) **in memory**, and gives you an `HttpClient` that talks to it without a network.

A custom factory swaps what shouldn't be real in tests: here a throwaway in-memory SQLite database and a fake email sender.

```csharp
public class ShopFactory : WebApplicationFactory<Program>
{
    private readonly SqliteConnection _connection = new("Data Source=:memory:");

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        _connection.Open();                       // the in-memory database lives while this is open
        builder.UseEnvironment("Development");
        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<DbContextOptions<AppDbContext>>();
            services.RemoveAll<IDbContextOptionsConfiguration<AppDbContext>>();
            services.AddDbContext<AppDbContext>(o => o.UseSqlite(_connection));

            services.RemoveAll<IEmailSender>();
            services.AddSingleton<IEmailSender, FakeEmailSender>();
        });
    }

    public void Seed()
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        db.Database.EnsureCreated();
        if (!db.Categories.Any())
        {
            var pens = new Category { Name = "Pens" };
            db.AddRange(pens, new Product { Name = "Blue pen", Price = 1.5m, Category = pens });
            db.SaveChanges();
        }
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        _connection.Dispose();
    }
}
```

> **Note:** In .NET 10 the `Program` class generated from top-level statements is `public`, so tests can use `WebApplicationFactory<Program>` directly. Older projects add `public partial class Program { }` at the end of `Program.cs`.

## Check a page's HTML

```csharp
public class ProductPagesTests : IClassFixture<ShopFactory>
{
    private readonly ShopFactory _factory;
    public ProductPagesTests(ShopFactory factory) { _factory = factory; _factory.Seed(); }

    [Fact]
    public async Task Product_list_shows_product_names()
    {
        var client = _factory.CreateClient();

        var response = await client.GetAsync("/Products");

        response.EnsureSuccessStatusCode();                      // 2xx
        Assert.Equal("text/html; charset=utf-8", response.Content.Headers.ContentType?.ToString());
        var html = await response.Content.ReadAsStringAsync();
        Assert.Contains("Blue pen", html);
    }
}
```

`IClassFixture<ShopFactory>` shares one running app between the tests in the class, which keeps them fast. For more than "does it contain this text", parse the HTML with a library such as **AngleSharp** and query it with CSS selectors.

> **Gotcha:** Remember that Razor **encodes** output. A product called `Tom's pen` appears in the HTML as `Tom&#x27;s pen`, and `£` as `&#xA3;`, so `Assert.Contains("Tom's pen", html)` fails. Check text without special characters, or decode first.

## Check a page needs sign-in

By default the test client **follows redirects**. Turn that off to see the redirect itself:

```csharp
[Fact]
public async Task Create_page_redirects_anonymous_users_to_login()
{
    var client = _factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

    var response = await client.GetAsync("/Products/Create");

    Assert.Equal(HttpStatusCode.Redirect, response.StatusCode);
    Assert.StartsWith("http://localhost/Account/Login", response.Headers.Location!.ToString());
}
```

## Post a form in a test

A real browser first **gets** the form, which sets the anti-forgery cookie and includes the token in a hidden field, then **posts** both. A test does the same. The test client keeps cookies between requests, like a browser.

```csharp
[Fact]
public async Task Posting_the_create_form_adds_a_product()
{
    var client = _factory.WithWebHostBuilder(b => b.ConfigureTestServices(services =>
            services.AddAuthentication("Test")
                .AddScheme<AuthenticationSchemeOptions, TestAuthHandler>("Test", _ => { })))
        .CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

    // 1. GET the form: the response sets the anti-forgery cookie and contains the token
    var formHtml = await client.GetStringAsync("/Products/Create");
    var token = Regex.Match(formHtml,
        @"name=""__RequestVerificationToken"" type=""hidden"" value=""([^""]+)""").Groups[1].Value;

    // 2. POST the fields, plus the token
    var response = await client.PostAsync("/Products/Create", new FormUrlEncodedContent(
        new Dictionary<string, string>
        {
            ["Name"] = "Green pen",
            ["Price"] = "1.75",
            ["CategoryId"] = "1",
            ["__RequestVerificationToken"] = token,
        }));

    // 3. Post/Redirect/Get: a redirect to the new product's page
    Assert.Equal(HttpStatusCode.Redirect, response.StatusCode);
    var details = await client.GetStringAsync(response.Headers.Location);
    Assert.Contains("Added Green pen.", details);
}
```

Leave out the token and the same post gets **400 Bad Request**, which is worth a test of its own: it proves the action is protected against CSRF. Post invalid values and you get **200** with the form and its error messages again.

## Sign in a test user

The `TestAuthHandler` above replaces the sign-in cookie with a handler that says "this request is from a signed-in admin":

```csharp
public class TestAuthHandler(IOptionsMonitor<AuthenticationSchemeOptions> options,
    ILoggerFactory logger, UrlEncoder encoder)
    : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        var claims = new[] { new Claim(ClaimTypes.Name, "test@example.com"), new Claim(ClaimTypes.Role, "Admin") };
        var principal = new ClaimsPrincipal(new ClaimsIdentity(claims, "Test"));
        return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(principal, "Test")));
    }
}
```

The alternative is to sign in for real: GET the login page, POST the email, password and token, and let the client keep the auth cookie. That also tests your login form.

## Test in a real browser

**Playwright** drives a real browser against the running site, so JavaScript, CSS and client-side validation are tested too:

```csharp
[Fact]
public async Task Admin_can_add_a_product()
{
    using var playwright = await Playwright.CreateAsync();
    await using var browser = await playwright.Chromium.LaunchAsync();
    var page = await browser.NewPageAsync();

    await page.GotoAsync("https://localhost:7131/Account/Login");
    await page.GetByLabel("Email").FillAsync("ann@example.com");
    await page.GetByLabel("Password").FillAsync("Pa55word!");
    await page.GetByRole(AriaRole.Button, new() { Name = "Sign in" }).ClickAsync();

    await page.GotoAsync("https://localhost:7131/Products/Create");
    await page.GetByLabel("Name").FillAsync("Purple pen");
    await page.GetByLabel("Price").FillAsync("1.25");
    await page.GetByLabel("Category").SelectOptionAsync("Pens");
    await page.GetByRole(AriaRole.Button, new() { Name = "Save" }).ClickAsync();

    await Expect(page.GetByText("Added Purple pen.")).ToBeVisibleAsync();   // using static Microsoft.Playwright.Assertions
}
```

`GetByLabel` works because `<label asp-for>` links each label to its input: accessible forms are easier to test. Keep end-to-end tests **few**: they're the slowest and break most easily.

## How it works

### What to test, and how

| Level | Tests | Tools | Speed |
|---|---|---|---|
| Unit | One class or method, with its dependencies faked | xUnit + NSubstitute or Moq | Milliseconds |
| Controller unit | An action's decision: which view, which model, which redirect | xUnit + fakes | Milliseconds |
| Integration | Routing, filters, authorisation, model binding, views and the database together | `WebApplicationFactory` | Tens of milliseconds |
| End-to-end | A real browser clicking through the site | Playwright | Seconds |

Write lots of the fast ones and a handful of the slow ones. See the [Testing](/notes/testing/getting-started) topic for the ideas behind this.

### Which database?

| Option | Notes |
|---|---|
| SQLite in memory (above) | Fast, real SQL, nothing to install; a little different from SQL Server |
| **Testcontainers** | Starts a real SQL Server or PostgreSQL in Docker for the tests: the most realistic, needs Docker |
| EF Core's in-memory provider | Not a relational database (no SQL, constraints or transactions); avoid for integration tests |

### Good practice

- Test **behaviour** (what the user sees and what gets saved), not private details.
- Keep tests **independent**: each sets up its own data, in any order.
- Run them in **CI** on every pull request (see [Build & Deploy](/notes/dotnet-mvc/build-and-deploy#run-tests-on-every-push)).
- Measure coverage (`dotnet test --collect:"XPlat Code Coverage"`), but don't chase 100%.

## Quick recap

- xUnit `[Fact]`/`[Theory]`, Arrange–Act–Assert; NSubstitute fakes for constructor-injected services; `NullLogger<T>.Instance` for loggers.
- Controller unit tests check the `IActionResult`: `ViewResult` + model, `RedirectToActionResult` + route values, `NotFoundResult`; attributes and validation don't run.
- `WebApplicationFactory<Program>` runs the real app in memory; `ConfigureTestServices` swaps the database and email sender.
- Check HTML (remember it's encoded), status codes and redirects (`AllowAutoRedirect = false`).
- Post forms by fetching the anti-forgery token first; no token → 400. Sign in with a test auth handler or the real login form.
- A few Playwright tests for key journeys; SQLite or Testcontainers rather than the EF in-memory provider.
