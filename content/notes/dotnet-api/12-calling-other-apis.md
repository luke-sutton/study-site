# Calling Other APIs

> **Remember:** Call other services through a **typed client**: a class that receives an `HttpClient`, registered with **`AddHttpClient<T>`** (never `new HttpClient()` per call). Add **`AddStandardResilienceHandler()`** for retries, timeouts and a circuit breaker; use the JSON helpers (`GetFromJsonAsync`, `PostAsJsonAsync`); check status codes; and pass the **`CancellationToken`** on. Inject the client like any service: a parameter (Minimal API) or the constructor (controller).

## Cheat sheet

| I want to… | Do this |
|---|---|
| Call another API | A typed client class `WeatherClient(HttpClient http)` + `builder.Services.AddHttpClient<WeatherClient>(…)` |
| Set its base URL and headers | `c.BaseAddress = new Uri(…)`, `c.DefaultRequestHeaders…` in `AddHttpClient` |
| Read the URL from configuration | `c.BaseAddress = new Uri(builder.Configuration["Weather:BaseUrl"]!)` |
| Retries, timeouts, circuit breaker | `.AddStandardResilienceHandler()` (package `Microsoft.Extensions.Http.Resilience`) |
| GET JSON | `await http.GetFromJsonAsync<Forecast>("forecast/leeds", ct)` |
| POST JSON | `var res = await http.PostAsJsonAsync("orders", dto, ct); res.EnsureSuccessStatusCode();` |
| Handle a 404 from the other API | Check `res.StatusCode` before reading the body |
| Add an API key or token to every call | A `DelegatingHandler` + `.AddHttpMessageHandler<ApiKeyHandler>()` |
| Use it in a Minimal API endpoint | A parameter: `(WeatherClient weather) => …` |
| Use it in a controller | The constructor: `WeatherController(WeatherClient weather)` |
| Generate a client from an OpenAPI document | Kiota or NSwag |
| Fake it in tests | Register a fake behind an interface, or a fake `HttpMessageHandler` |

## Add a typed client

A **typed client** is a class that receives a configured `HttpClient` and exposes methods named after what the other API does:

```csharp
// Infrastructure/Weather/WeatherClient.cs
using System.Net.Http.Json;

public record Forecast(string City, int TemperatureC);

public class WeatherClient(HttpClient http)
{
    public Task<Forecast?> GetAsync(string city, CancellationToken ct) =>
        http.GetFromJsonAsync<Forecast>($"forecast/{Uri.EscapeDataString(city)}", ct);
}
```

```bash
dotnet add package Microsoft.Extensions.Http.Resilience
```

```csharp
// Program.cs
builder.Services.AddHttpClient<WeatherClient>(c =>
{
    c.BaseAddress = new Uri(builder.Configuration["Weather:BaseUrl"]!);   // e.g. https://api.weather.example/
    c.DefaultRequestHeaders.UserAgent.ParseAdd("shop-api");
})
.AddStandardResilienceHandler();   // retries, timeouts and a circuit breaker
```

> **Gotcha:** End the `BaseAddress` with `/` and don't start the relative path with `/`. `https://api.example/v2` + `/forecast` gives `https://api.example/forecast`: the `v2` is lost.

## Use it in an endpoint

**Minimal API:** ask for the client as a parameter:

```csharp
app.MapGet("/weather/{city}", async Task<Results<Ok<Forecast>, NotFound>> (string city, WeatherClient weather, CancellationToken ct) =>
    await weather.GetAsync(city, ct) is { } forecast ? TypedResults.Ok(forecast) : TypedResults.NotFound());
```

**Controller:** ask for it in the constructor:

```csharp
[ApiController]
[Route("weather")]
public class WeatherController(WeatherClient weather) : ControllerBase
{
    [HttpGet("{city}")]
    public async Task<ActionResult<Forecast>> Get(string city, CancellationToken ct) =>
        await weather.GetAsync(city, ct) is { } forecast ? forecast : NotFound();
}
```

Pass the request's `CancellationToken` on: if your caller gives up, so does your outgoing call.

## Send data and check the response

`GetFromJsonAsync` **throws** `HttpRequestException` for any non-success status. When you need to react to particular codes, send the request yourself and check:

```csharp
public async Task<OrderResult> PlaceAsync(NewOrder order, CancellationToken ct)
{
    using var res = await http.PostAsJsonAsync("orders", order, ct);

    if (res.StatusCode == HttpStatusCode.Conflict)
        return OrderResult.AlreadyPlaced;

    res.EnsureSuccessStatusCode();                    // throws for any other 4xx/5xx
    var created = await res.Content.ReadFromJsonAsync<CreatedOrder>(ct);
    return OrderResult.Placed(created!.Id);
}
```

The JSON helpers use the **web defaults** (camelCase, case-insensitive), as in [Requests & Responses](/notes/dotnet-api/requests-and-responses#serialise-json-yourself).

## Add an API key or token to every call

A **`DelegatingHandler`** sits between your client and the network, so it can add headers to every request:

```csharp
// Infrastructure/Weather/ApiKeyHandler.cs
public class ApiKeyHandler(IOptions<WeatherOptions> options) : DelegatingHandler
{
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
    {
        request.Headers.Add("X-Api-Key", options.Value.ApiKey);   // the key comes from configuration (a secret)
        return base.SendAsync(request, ct);
    }
}

// Program.cs
builder.Services.AddTransient<ApiKeyHandler>();
builder.Services.AddHttpClient<WeatherClient>(…)
    .AddHttpMessageHandler<ApiKeyHandler>()
    .AddStandardResilienceHandler();
```

The same pattern adds a bearer token from a token service, a correlation id, or logging.

## Make calls survive failures

Other services **do** fail: slow responses, brief outages, rate limits. `AddStandardResilienceHandler()` adds, in order:

| Strategy | Does |
|---|---|
| Rate limiter | Caps how many calls you make at once |
| Total timeout | Gives up on the whole call (with retries) after 30 s |
| **Retry** | Tries again after a short, growing delay (3 times by default) on 5xx, 408, 429 and network errors |
| **Circuit breaker** | After many failures, stops calling for a while and fails fast, giving the service time to recover |
| Attempt timeout | Gives up on each single try after 10 s |

Change the settings when the defaults don't fit:

```csharp
using Microsoft.Extensions.Http.Resilience;

.AddStandardResilienceHandler(o =>
{
    o.Retry.MaxRetryAttempts = 5;
    o.AttemptTimeout.Timeout = TimeSpan.FromSeconds(3);
});
```

> **Warning:** The standard handler retries **every** method, and retrying a `POST` that charges a card can charge it twice. Call `o.Retry.DisableForUnsafeHttpMethods()` for clients like that, or send an `Idempotency-Key` header the other service understands.

## Use a named client for quick calls

When you don't want a class, register a **named client** and create it from `IHttpClientFactory`:

```csharp
builder.Services.AddHttpClient("github", c =>
{
    c.BaseAddress = new Uri("https://api.github.com/");
    c.DefaultRequestHeaders.UserAgent.ParseAdd("shop-api");
});

// Minimal API: IHttpClientFactory as a parameter (controller: in the constructor)
app.MapGet("/repos/{owner}", async (string owner, IHttpClientFactory factory, CancellationToken ct) =>
{
    var http = factory.CreateClient("github");
    return await http.GetStringAsync($"users/{owner}/repos", ct);
});
```

Typed clients are usually clearer: the methods name what the other API does, and tests can fake the class.

## Generate a client from an OpenAPI document

If the other API publishes an OpenAPI document, generate the client instead of writing it: **Kiota** (`dotnet tool install --global Microsoft.OpenApi.Kiota`) or **NSwag** create typed classes for every endpoint and model. Regenerate when the API changes.

## How it works

### Why not `new HttpClient()`?

`HttpClient` holds network connections open to reuse them. Creating one per call leaves connections behind until the operating system runs out of sockets under load. Keeping one static client for ever has the opposite problem: it never notices DNS changes. **`IHttpClientFactory`** (behind `AddHttpClient`) pools and recycles the underlying handlers, so you get fresh `HttpClient` objects cheaply without either problem.

### Where typed clients live

A typed client is registered as **transient**. Inject it into scoped services, endpoints and controllers; don't capture it in a singleton, or it keeps one handler for ever (for singletons, inject `IHttpClientFactory` and create a client per use).

### Other kinds of service call

| | REST + `HttpClient` | gRPC | GraphQL |
|---|---|---|---|
| Format | JSON | Protobuf (binary) | JSON |
| Contract | OpenAPI (optional) | `.proto` file (required) | Schema |
| Best for | Public APIs and most internal ones | Fast internal service-to-service calls | Clients that need flexible queries |

**gRPC** calls methods on another service using compact binary **Protocol Buffers** over HTTP/2; .NET generates the client and server from a `.proto` file. Browsers can't call it directly, so public APIs stay REST. **GraphQL** (in .NET, the **Hot Chocolate** library) offers one endpoint where the client asks for exactly the fields it wants; it's harder to cache and to protect from expensive queries.

## Quick recap

- Typed client class + `AddHttpClient<T>` with a base URL from configuration; never `new HttpClient()` per call.
- `AddStandardResilienceHandler()` for retries, timeouts and a circuit breaker; don't blindly retry unsafe `POST`s.
- `GetFromJsonAsync` throws on failure; `PostAsJsonAsync` + check `StatusCode` / `EnsureSuccessStatusCode()`.
- `DelegatingHandler` + `AddHttpMessageHandler` for keys and tokens on every call.
- Inject the client as a parameter (Minimal API) or in the constructor (controller); pass the `CancellationToken` on.
- gRPC for fast internal calls; GraphQL for flexible client queries.
