# Testing

> **Remember:** Test **business logic** with fast **unit tests** (xUnit, with fakes from NSubstitute), and test **endpoints** with **integration tests**: `WebApplicationFactory<Program>` runs the whole API in memory and gives you an `HttpClient`, so you check **status codes**, **headers** and **JSON**, whichever style the API uses. Swap services with `ConfigureTestServices`, sign in with a **test authentication handler**, and use a **real database** (Testcontainers) for data access.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Add a test project | `dotnet new xunit -o ShopApi.Tests`, `dotnet add ShopApi.Tests reference ShopApi` |
| Run the tests | `dotnet test` |
| One test / several inputs | `[Fact]` / `[Theory]` + `[InlineData(…)]` |
| Fake a dependency | `var email = Substitute.For<IEmailSender>();` (NSubstitute) |
| Check a fake was called | `await email.Received(1).SendAsync(Arg.Any<EmailMessage>(), Arg.Any<CancellationToken>());` |
| Test a Minimal API handler directly | Call the static method; `Assert.IsType<NotFound>(result.Result)` |
| Test a controller action directly | `new ProductsController(fakes).Get(99)`; `Assert.IsType<NotFoundResult>(result.Result)` |
| Call the real API in memory | `WebApplicationFactory<Program>` + `factory.CreateClient()` |
| Replace a service for a test | `factory.WithWebHostBuilder(b => b.ConfigureTestServices(s => …))` |
| Change a setting for a test | `b.UseSetting("ConnectionStrings:Shop", "…")` |
| Test signed-in endpoints | A test `AuthenticationHandler` registered in `ConfigureTestServices` |
| Use a real database | Testcontainers (`Testcontainers.MsSql`, `Testcontainers.PostgreSql`) |
| Measure coverage | `dotnet test --collect:"XPlat Code Coverage"` |

## Add a test project

```bash
dotnet new xunit -o ShopApi.Tests
dotnet add ShopApi.Tests reference ShopApi
dotnet add ShopApi.Tests package Microsoft.AspNetCore.Mvc.Testing
dotnet add ShopApi.Tests package NSubstitute
dotnet new sln -n Shop && dotnet sln add ShopApi ShopApi.Tests   # one solution for both
dotnet test
```

Visual Studio's **Test Explorer**, Rider's **Unit Tests** window and VS Code's **Testing** panel all find and run xUnit tests. Mirror the app's folders in the test project (`Features/Products/ProductEndpointsTests.cs`).

## Test business logic

```csharp
// ShopApi.Tests/Features/Orders/PriceCalculatorTests.cs
public class PriceCalculatorTests
{
    [Fact]                                        // one test
    public void Members_get_ten_percent_off()
    {
        // Arrange
        var calculator = new PriceCalculator();

        // Act
        var price = calculator.Calculate(100m, isMember: true);

        // Assert
        Assert.Equal(90m, price);
    }

    [Theory]                                      // the same test with several inputs
    [InlineData(0, 0)]
    [InlineData(100, 100)]
    [InlineData(250, 225)]
    public void Orders_over_200_get_ten_percent_off(decimal total, decimal expected) =>
        Assert.Equal(expected, new PriceCalculator().Calculate(total, isMember: false));
}
```

**Arrange → Act → Assert**, one behaviour per test, and a name that says what should happen.

## Fake a dependency

Because services receive their dependencies through the constructor ([Services & Dependency Injection](/notes/dotnet-api/services-and-dependency-injection)), a test can pass in fakes:

```csharp
[Fact]
public async Task Placing_an_order_sends_a_confirmation_email()
{
    var orders = Substitute.For<IOrderRepository>();
    var email = Substitute.For<IEmailSender>();
    orders.AddAsync(Arg.Any<Order>()).Returns(new Order { Id = 42 });   // a stub: canned answer

    var service = new OrderService(orders, email);
    await service.PlaceAsync(customerId: 7);

    await email.Received(1).SendAsync(                                    // a mock: check the call
        Arg.Is<EmailMessage>(m => m.HtmlBody.Contains("42")), Arg.Any<CancellationToken>());
}
```

| Test double | What it does |
|---|---|
| **Stub** | Returns canned answers |
| **Mock** | Records calls so the test can check them |
| **Fake** | A simple working version, such as an in-memory repository |

For time, inject `TimeProvider` and use `FakeTimeProvider` (package `Microsoft.Extensions.TimeProvider.Testing`) to move the clock in tests.

## Test an endpoint's code directly

These tests are fast, but they skip routing, binding, validation, filters and JSON; integration tests (next task) cover those.

**Minimal API:** handlers written as named static methods returning `TypedResults` can be called directly:

```csharp
[Fact]
public void GetById_returns_NotFound_for_a_missing_product()
{
    var result = ProductEndpoints.GetById(99, new ProductStore());

    Assert.IsType<NotFound>(result.Result);        // Results<Ok<Product>, NotFound> → which one?
}

[Fact]
public void GetById_returns_the_product()
{
    var result = ProductEndpoints.GetById(1, new ProductStore());

    var ok = Assert.IsType<Ok<Product>>(result.Result);
    Assert.Equal("Desk lamp", ok.Value!.Name);
}
```

**Controller:** create the controller with fake services, call the action, and inspect the `ActionResult<T>`:

```csharp
[Fact]
public void Get_returns_NotFound_for_a_missing_product()
{
    var result = new ProductsController(new ProductStore()).Get(99);

    Assert.IsType<NotFoundResult>(result.Result);
}

[Fact]
public void Get_returns_the_product()
{
    var result = new ProductsController(new ProductStore()).Get(1);

    Assert.Equal("Desk lamp", result.Value!.Name);   // `return product;` sets Value, not Result
}
```

> **Gotcha:** When an action does `return product;`, the `ActionResult<T>` has `Value` set and `Result` is `null`. When it does `return Ok(product);`, it's the other way round: `Result` is an `OkObjectResult`. Check the one the action uses.

## Call the real API in a test

**`WebApplicationFactory<Program>`** starts your real `Program.cs` **in memory** (no network port) and gives you an `HttpClient`. The tests are the same for Minimal APIs and controllers: they only see HTTP.

```csharp
// ShopApi.Tests/Features/Products/ProductApiTests.cs
using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.Testing;

public class ProductApiTests(WebApplicationFactory<Program> factory)
    : IClassFixture<WebApplicationFactory<Program>>      // one app shared by the tests in this class
{
    [Fact]
    public async Task Get_returns_the_product_as_json()
    {
        var client = factory.CreateClient();

        var response = await client.GetAsync("/products/1");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var product = await response.Content.ReadFromJsonAsync<ProductDto>();
        Assert.Equal("Desk lamp", product!.Name);
    }

    [Fact]
    public async Task Post_creates_a_product_and_points_to_it()
    {
        var client = factory.CreateClient();

        var created = await client.PostAsJsonAsync("/products", new { name = "Pen", price = 1.5 });

        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var product = await client.GetFromJsonAsync<ProductDto>(created.Headers.Location);
        Assert.Equal("Pen", product!.Name);
    }

    [Fact]
    public async Task Post_with_an_empty_name_returns_validation_errors()
    {
        var client = factory.CreateClient();

        var response = await client.PostAsJsonAsync("/products", new { name = "", price = 1.5 });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<HttpValidationProblemDetails>();
        Assert.Contains("Name", problem!.Errors.Keys);
    }
}
```

The test project needs to see the `Program` class. In .NET 10 the class generated from top-level statements is already `public`; older projects add `public partial class Program { }` at the end of `Program.cs`, which you'll still see in lots of code.

> **Tip:** Test the JSON **as the client sees it** at least once: `await response.Content.ReadAsStringAsync()` and check the property names (`"name"`, not `"Name"`). Deserialising into the same C# record would hide a naming mistake.

## Replace a service or setting for a test

`WithWebHostBuilder` + **`ConfigureTestServices`** change the app's registrations for one factory, after `Program.cs` has made its own:

```csharp
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection.Extensions;

public class OrderApiTests(WebApplicationFactory<Program> factory) : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly FakeEmailSender _email = new();

    private HttpClient CreateClient() =>
        factory.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");                 // load appsettings.Testing.json, skip dev-only code
            builder.UseSetting("Features:NewCheckout", "true");
            builder.ConfigureTestServices(services =>
            {
                services.RemoveAll<IEmailSender>();
                services.AddSingleton<IEmailSender>(_email);   // the test can read what was "sent"
            });
        }).CreateClient();
}
```

## Test endpoints that need a signed-in user

Real tokens come from an identity provider you don't want in your tests. Register a **test authentication handler** that signs callers in from test headers:

```csharp
// ShopApi.Tests/TestAuthHandler.cs
using System.Security.Claims;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;

public class TestAuthHandler(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder)
    : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    public const string SchemeName = "Test";

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (!Request.Headers.ContainsKey("X-Test-User"))
            return Task.FromResult(AuthenticateResult.NoResult());      // anonymous → 401 as usual

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, Request.Headers["X-Test-User"].ToString()),
            new Claim(ClaimTypes.Role, Request.Headers["X-Test-Role"].ToString()),
        };
        var principal = new ClaimsPrincipal(new ClaimsIdentity(claims, SchemeName));
        return Task.FromResult(AuthenticateResult.Success(new AuthenticationTicket(principal, SchemeName)));
    }
}

// In WithWebHostBuilder
builder.ConfigureTestServices(services =>
    services.AddAuthentication(defaultScheme: TestAuthHandler.SchemeName)
            .AddScheme<AuthenticationSchemeOptions, TestAuthHandler>(TestAuthHandler.SchemeName, _ => { }));
```

```csharp
[Fact]
public async Task Only_admins_can_delete_products()
{
    var client = CreateClient();

    var anonymous = await client.DeleteAsync("/products/1");

    var request = new HttpRequestMessage(HttpMethod.Delete, "/products/1");
    request.Headers.Add("X-Test-User", "42");
    request.Headers.Add("X-Test-Role", "Customer");
    var customer = await client.SendAsync(request);

    Assert.Equal(HttpStatusCode.Unauthorized, anonymous.StatusCode);   // 401: not signed in
    Assert.Equal(HttpStatusCode.Forbidden, customer.StatusCode);       // 403: signed in, wrong role
}
```

It works the same for `RequireAuthorization()` and `[Authorize]`. Test both sides of every rule: the allowed caller gets in, **and** the others are kept out.

## Test against a real database

The EF Core **in-memory provider** isn't a relational database: no SQL, no constraints, no transactions, and queries that would fail on SQL Server can pass. **Testcontainers** starts a real database in Docker for the tests:

```csharp
// dotnet add package Testcontainers.MsSql
using Testcontainers.MsSql;

public class DatabaseFixture : IAsyncLifetime
{
    public MsSqlContainer Sql { get; } = new MsSqlBuilder("mcr.microsoft.com/mssql/server:2022-latest").Build();

    public Task InitializeAsync() => Sql.StartAsync();
    public Task DisposeAsync() => Sql.DisposeAsync().AsTask();
}

public class ProductDbTests(DatabaseFixture db, WebApplicationFactory<Program> factory)
    : IClassFixture<DatabaseFixture>, IClassFixture<WebApplicationFactory<Program>>
{
    private HttpClient CreateClient() =>
        factory.WithWebHostBuilder(b => b.UseSetting("ConnectionStrings:Shop", db.Sql.GetConnectionString()))
               .CreateClient();
}
```

Apply your migrations when the fixture starts (`await context.Database.MigrateAsync()`), and this tests your real SQL, migrations and [stored procedures](/notes/dotnet-api/stored-procedures). SQLite in-memory is a lighter middle ground when Docker isn't available, but it's still a different engine.

## How it works

### What to test in an API

| Level | Tests | Tools | Speed |
|---|---|---|---|
| **Unit** | One class or method alone: prices, rules, mapping | xUnit + NSubstitute or Moq | Milliseconds |
| **Integration** | A real HTTP request through routing, binding, validation, auth, JSON and the database | `WebApplicationFactory` (+ Testcontainers) | Seconds |
| **Contract / end-to-end** | The deployed API, or the front end calling it | Postman/Bruno collections, Playwright | Slowest |

For APIs, integration tests give the most confidence per test: one test catches a wrong route, a missing `[Required]`, a broken JSON name and a forgotten `RequireAuthorization()` or `[Authorize]`. Keep unit tests for logic with many cases. (See the [Testing](/notes/testing/getting-started) topic for the general ideas.)

### Good practice

- Test **behaviour** (status code, response body, what was saved), not private details.
- Keep tests **independent**: each creates the data it needs, so they pass in any order.
- Check the **unhappy paths**: 400 for bad input, 401/403 for auth, 404 for missing data, 409 for conflicts.
- Run tests in **CI** on every pull request ([Build & Deploy](/notes/dotnet-api/build-and-deploy#run-tests-on-every-push)).
- Measure coverage with `dotnet test --collect:"XPlat Code Coverage"`, but don't chase 100%.

## Quick recap

- xUnit `[Fact]` and `[Theory]` + `[InlineData]`; Arrange–Act–Assert; NSubstitute for stubs and mocks.
- Unit test handlers directly: static Minimal API methods (`Assert.IsType<NotFound>(result.Result)`) or controller actions (`NotFoundResult`, or `Value` for `return product;`).
- `WebApplicationFactory<Program>` runs the whole API in memory for either style; check status codes, `Location` headers, JSON and Problem Details.
- `WithWebHostBuilder` + `ConfigureTestServices` to swap services; `UseSetting` for configuration.
- A test authentication handler for signed-in requests; test 401, 403 and the allowed case.
- Testcontainers for a real database; the EF in-memory provider doesn't behave like one.
