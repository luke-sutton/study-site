# Testing

> **Remember:** Test **business logic** with fast **unit tests**, test the **HTTP pipeline + database** with **integration tests** using `WebApplicationFactory`, and test critical **user journeys** in MVC apps with a few **end-to-end** browser tests (Playwright).

## The testing pyramid for .NET

| Level | Tests | Tools | Speed |
|---|---|---|---|
| Unit | One class/method in isolation, dependencies faked | xUnit / NUnit / MSTest + Moq / NSubstitute | Milliseconds |
| Integration | Real HTTP pipeline, routing, DI, serialisation, database | `WebApplicationFactory` + Testcontainers | Seconds |
| End-to-end | A real browser clicking through the app | Playwright | Slowest |

## Setting up a test project

```bash
dotnet new xunit -n Shop.Tests
dotnet add Shop.Tests reference Shop.Api
dotnet add Shop.Tests package NSubstitute
dotnet add Shop.Tests package Microsoft.AspNetCore.Mvc.Testing
dotnet test
```

## Unit tests with xUnit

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

    [Theory]                                      // same test, several inputs
    [InlineData(0, 0)]
    [InlineData(100, 100)]
    [InlineData(250, 225)]
    public void Discounts_orders_over_200(decimal total, decimal expected)
        => Assert.Equal(expected, new PriceCalculator().Calculate(total, isMember: false));
}
```

**Arrange → Act → Assert**, one behaviour per test, names that describe the behaviour.

## Faking dependencies

```csharp
[Fact]
public async Task PlaceOrder_sends_confirmation_email()
{
    var repo = Substitute.For<IOrderRepository>();
    var email = Substitute.For<IEmailSender>();
    repo.AddAsync(Arg.Any<Order>()).Returns(new Order { Id = 42 });

    var service = new OrderService(repo, email);
    await service.PlaceOrderAsync(new OrderRequest(customerId: 7));

    await email.Received(1).SendAsync(Arg.Is<string>(s => s.Contains("42")));
}
```

| Double | Purpose |
|---|---|
| **Stub** | Returns canned answers |
| **Mock** | Verifies it was called correctly |
| **Fake** | A working lightweight implementation (in-memory repository) |

Constructor injection is what makes this easy — another reason to use DI.

## Unit testing endpoints

```csharp
// Minimal API handler written as a static method
[Fact]
public async Task GetById_returns_NotFound_for_missing_todo()
{
    await using var db = CreateInMemoryDb();
    var result = await TodoEndpoints.GetById(99, db);
    Assert.IsType<NotFound>(result.Result);          // TypedResults make this simple
}

// Controller action
[Fact]
public async Task Details_returns_view_with_product()
{
    var service = Substitute.For<IProductService>();
    service.GetAsync(1).Returns(new Product { Id = 1, Name = "Pen" });
    var controller = new ProductsController(service);

    var result = await controller.Details(1);

    var view = Assert.IsType<ViewResult>(result);
    Assert.Equal("Pen", Assert.IsType<Product>(view.Model).Name);
}
```

## Integration tests with WebApplicationFactory

Spins up the **whole app in memory** and gives you an `HttpClient`:

```csharp
public class TodoApiTests(WebApplicationFactory<Program> factory)
    : IClassFixture<WebApplicationFactory<Program>>
{
    [Fact]
    public async Task Post_then_get_returns_the_new_todo()
    {
        var client = factory.CreateClient();

        var created = await client.PostAsJsonAsync("/api/todos", new { Title = "Write tests" });
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);

        var todo = await client.GetFromJsonAsync<Todo>(created.Headers.Location);
        Assert.Equal("Write tests", todo!.Title);
    }
}
```

In .NET 10 the `Program` class generated from top-level statements is already `public`, so the test project can reference `Program` directly. (Older versions needed `public partial class Program { }` at the end of `Program.cs`, which you'll still see in many projects.)

### Swapping services for tests

```csharp
var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(b =>
    b.ConfigureTestServices(services =>
    {
        services.RemoveAll<IEmailSender>();
        services.AddSingleton<IEmailSender, FakeEmailSender>();
    }));
```

### A real database with Testcontainers

```csharp
public class DbFixture : IAsyncLifetime
{
    public MsSqlContainer Sql { get; } = new MsSqlBuilder().Build();   // Docker SQL Server
    public Task InitializeAsync() => Sql.StartAsync();
    public Task DisposeAsync() => Sql.DisposeAsync().AsTask();
}
```

Point the app's connection string at `Sql.GetConnectionString()`. This tests your real SQL, migrations and stored procedures — the EF **in-memory provider** doesn't behave like a relational database.

## Testing authenticated endpoints

Register a fake authentication handler in `ConfigureTestServices` that signs in a test user with the claims you need, or generate a test JWT.

## End-to-end tests for MVC apps

```csharp
[Fact]
public async Task User_can_sign_up()
{
    using var playwright = await Playwright.CreateAsync();
    await using var browser = await playwright.Chromium.LaunchAsync();
    var page = await browser.NewPageAsync();

    await page.GotoAsync("https://localhost:5001/Account/Register");
    await page.GetByLabel("Email").FillAsync("ann@example.com");
    await page.GetByLabel("Password").FillAsync("S3cure!pass");
    await page.GetByRole(AriaRole.Button, new() { Name = "Register" }).ClickAsync();

    await Expect(page.GetByText("Welcome")).ToBeVisibleAsync();
}
```

Keep E2E tests few and focused on critical journeys — they're the slowest and most brittle.

## Good practice

- Test **behaviour**, not implementation details.
- Each test independent — no shared state or ordering.
- Run tests in **CI** on every pull request (see [Deployment & DevOps](/notes/dotnet/deployment-and-devops)).
- Measure coverage (`dotnet test --collect:"XPlat Code Coverage"`), but don't chase 100%.

## Quick recap

- xUnit `[Fact]` / `[Theory]`; Arrange–Act–Assert.
- NSubstitute / Moq to fake dependencies injected via constructors.
- `WebApplicationFactory<Program>` for integration tests; `ConfigureTestServices` to swap services.
- Testcontainers for a real database; Playwright for a few E2E journeys.
