# Testing

> **Remember:** Test **business logic** with fast **unit tests** (xUnit, with fakes from NSubstitute), and test **endpoints** with **integration tests**: `WebApplicationFactory<Program>` runs the whole API in memory and gives you an `HttpClient`, so you can check **status codes**, **headers** and **JSON**. Swap services with `ConfigureTestServices`, sign in with a **test authentication handler**, and use a **real database** (Testcontainers) for data access.

## What to test in an API

| Level | Tests | Tools | Speed |
|---|---|---|---|
| **Unit** | One class or method alone: prices, rules, mapping | xUnit + NSubstitute or Moq | Milliseconds |
| **Integration** | A real HTTP request through routing, binding, validation, auth, JSON and the database | `WebApplicationFactory` (+ Testcontainers) | Seconds |
| **Contract / end-to-end** | The deployed API, or the front end calling it | Postman/Bruno collections, Playwright | Slowest |

For APIs, integration tests give the most confidence per test: one test catches a wrong route, a missing `[Required]`, a broken JSON name and a forgotten `RequireAuthorization()`. Keep unit tests for logic with many cases. (See the [Testing](/notes/testing/getting-started) topic for the general ideas.)

## Setting up a test project

```bash
dotnet new xunit -o ShopApi.Tests
dotnet add ShopApi.Tests reference ShopApi
dotnet add ShopApi.Tests package Microsoft.AspNetCore.Mvc.Testing
dotnet add ShopApi.Tests package NSubstitute
dotnet new sln -n Shop && dotnet sln add ShopApi ShopApi.Tests   # optional: one solution for both
dotnet test
```

Visual Studio's **Test Explorer**, Rider's **Unit Tests** window and VS Code's **Testing** panel all find and run xUnit tests too.

## Unit tests with xUnit

```csharp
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

## Faking dependencies

Because services receive their dependencies through the constructor ([Dependency Injection & Middleware](/notes/dotnet-api/dependency-injection-and-middleware)), a test can pass in fakes:

```csharp
[Fact]
public async Task Placing_an_order_sends_a_confirmation_email()
{
    var orders = Substitute.For<IOrderRepository>();
    var email = Substitute.For<IEmailSender>();
    orders.AddAsync(Arg.Any<Order>()).Returns(new Order { Id = 42 });   // a stub: canned answer

    var service = new OrderService(orders, email);
    await service.PlaceAsync(customerId: 7);

    await email.Received(1).SendAsync(Arg.Is<string>(body => body.Contains("42")));   // a mock: check the call
}
```

| Test double | What it does |
|---|---|
| **Stub** | Returns canned answers |
| **Mock** | Records calls so the test can check them |
| **Fake** | A simple working version, such as an in-memory repository |

## Unit testing endpoint handlers

[Minimal API](/notes/dotnet-api/minimal-apis) handlers written as named static methods returning `TypedResults` can be called directly:

```csharp
[Fact]
public void GetById_returns_NotFound_for_a_missing_product()
{
    var store = new ProductStore();

    var result = ProductEndpoints.GetById(99, store);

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

Controller actions work the same way: create the controller with fake services, call the action and inspect the `ActionResult<T>`:

```csharp
var result = new ProductsController(new ProductStore()).Get(99);
Assert.IsType<NotFoundResult>(result.Result);
```

These tests are fast, but they skip routing, binding, validation, filters and JSON. That's what integration tests are for.

## Integration tests with `WebApplicationFactory`

`WebApplicationFactory<Program>` starts your real `Program.cs` **in memory** (no network port) and gives you an `HttpClient` that talks to it:

```csharp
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

## Swapping services for a test

`WithWebHostBuilder` + `ConfigureTestServices` change the app's registrations for one factory, after `Program.cs` has made its own:

```csharp
public class OrderApiTests(WebApplicationFactory<Program> factory) : IClassFixture<WebApplicationFactory<Program>>
{
    private readonly FakeEmailSender _email = new();

    private HttpClient CreateClient() =>
        factory.WithWebHostBuilder(builder =>
        {
            builder.UseEnvironment("Testing");                 // load appsettings.Testing.json, skip dev-only code
            builder.ConfigureTestServices(services =>
            {
                services.RemoveAll<IEmailSender>();            // using Microsoft.Extensions.DependencyInjection.Extensions
                services.AddSingleton<IEmailSender>(_email);   // the test can read what was "sent"
            });
        }).CreateClient();
}
```

You can override configuration the same way with `builder.UseSetting("ConnectionStrings:Shop", "…")`.

## Testing endpoints that need a signed-in user

Real tokens come from an identity provider you don't want in your tests. Instead, register a **test authentication handler** that signs everyone in as a test user:

```csharp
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

// In the factory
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

Test both sides of every rule: the allowed caller gets in, **and** the others are kept out.

## A real database with Testcontainers

The EF Core **in-memory provider** isn't a relational database: no SQL, no constraints, no transactions, and queries that would fail on SQL Server can pass. **Testcontainers** starts a real database in Docker for the tests:

```csharp
// dotnet add package Testcontainers.MsSql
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

Apply your migrations when the fixture starts (`await context.Database.MigrateAsync()`), and this tests your real SQL, migrations and [stored procedures](/notes/dotnet-api/calling-stored-procedures). SQLite in-memory is a lighter middle ground when Docker isn't available, but it's still a different database engine.

## Good practice

- Test **behaviour** (status code, response body, what was saved), not private details.
- Keep tests **independent**: each creates the data it needs, so they pass in any order.
- Check the **unhappy paths**: 400 for bad input, 401/403 for auth, 404 for missing data, 409 for conflicts.
- Run tests in **CI** on every pull request ([Deployment & DevOps](/notes/dotnet-api/deployment-and-devops)).
- Measure coverage with `dotnet test --collect:"XPlat Code Coverage"`, but don't chase 100%.

## Quick recap

- xUnit `[Fact]` and `[Theory]` + `[InlineData]`; Arrange–Act–Assert; NSubstitute for stubs and mocks.
- Static Minimal API handlers returning `TypedResults` can be unit tested directly: `Assert.IsType<NotFound>(result.Result)`.
- `WebApplicationFactory<Program>` runs the whole API in memory; check status codes, `Location` headers, JSON and Problem Details.
- `WithWebHostBuilder` + `ConfigureTestServices` to swap services; `UseSetting` for configuration.
- A test authentication handler for signed-in requests; test 401, 403 and the allowed case.
- Testcontainers for a real database; the EF in-memory provider doesn't behave like one.
