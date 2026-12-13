# APIs & Real-time

> **Remember:** A good API is **predictable**: resource URLs, the right **status codes**, **Problem Details** errors, **paging** with a capped page size, and an **OpenAPI** document. Call other APIs with a **typed `HttpClient`** from `IHttpClientFactory` plus a **resilience handler**. For live updates, use **Server-Sent Events** (server → client) or **SignalR** (both ways); for fast internal service calls, consider **gRPC**.

## REST API design checklist

| Concern | Recommendation |
|---|---|
| URLs | Plural nouns: `/api/orders`, `/api/orders/42/lines`; no verbs |
| Methods | GET read, POST create, PUT replace, PATCH partial update, DELETE remove |
| Status codes | 200, 201 + `Location`, 204, 400, 401, 403, 404, 409, 422, 429, 500 |
| Errors | **Problem Details** JSON (`type`, `title`, `status`, `detail`) everywhere |
| Filtering and sorting | Query string: `?status=paid&sort=-createdAt` |
| Paging | `?page=2&pageSize=20`, or a cursor `?after=abc123` for big tables |
| Versioning | `/api/v1/…` for breaking changes ([API Versioning](/notes/dotnet-api/api-versioning)) |
| Idempotency | GET, PUT and DELETE can be repeated safely; give POSTs that mustn't run twice (payments) an `Idempotency-Key` header |
| Documentation | An OpenAPI document and a page to try it |
| Caching | `ETag` / `Cache-Control`, output caching ([Caching](/notes/dotnet-api/caching)) |

### Paging

Never return a whole table: one day it has a million rows. Return a page, with enough information for the client to ask for the next one:

```csharp
public record PagedResult<T>(IReadOnlyList<T> Items, int Page, int PageSize, int TotalCount);

app.MapGet("/api/products", async (ShopDb db, int page = 1, int pageSize = 20) =>
{
    page = Math.Max(page, 1);
    pageSize = Math.Clamp(pageSize, 1, 100);                 // never trust the client's page size

    var query = db.Products.AsNoTracking().OrderBy(p => p.Id);   // paging needs a stable order
    var items = await query
        .Skip((page - 1) * pageSize)
        .Take(pageSize)
        .Select(p => new ProductDto(p.Id, p.Name, p.Price))
        .ToListAsync();

    return TypedResults.Ok(new PagedResult<ProductDto>(items, page, pageSize, await query.CountAsync()));
});
```

```text
GET /api/products?page=2&pageSize=2  →  {"items":[{"id":3,…},{"id":4,…}],"page":2,"pageSize":2,"totalCount":5}
```

**Cursor (keyset) paging** asks for "the 20 after ID 4180" (`WHERE Id > @lastId ORDER BY Id`) instead of "skip 40 000 rows". It stays fast on huge tables and doesn't skip or repeat rows when new ones are added, but clients can't jump to page 37.

## Documenting the API

The OpenAPI document (`/openapi/v1.json`, from [Getting Started](/notes/dotnet-api/getting-started)) describes every endpoint, parameter and response. It's read by tools rather than people; add a page to browse and try it, such as **Scalar**:

```csharp
// dotnet add package Scalar.AspNetCore
builder.Services.AddOpenApi();

var app = builder.Build();
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();               // /openapi/v1.json
    app.MapScalarApiReference();    // /scalar: browse and send requests
}
```

The front end can also **generate a typed client** from the document (for example with `openapi-typescript`), so the TypeScript types always match the API.

## Calling other APIs

Your API often calls others: a payment provider, a weather service, another team's service. Register a **typed client**: a class that receives a configured `HttpClient`:

```csharp
builder.Services.AddHttpClient<WeatherClient>(c =>
{
    c.BaseAddress = new Uri("https://api.weather.example/");
    c.DefaultRequestHeaders.UserAgent.ParseAdd("shop-api");
})
.AddStandardResilienceHandler();   // dotnet add package Microsoft.Extensions.Http.Resilience

public class WeatherClient(HttpClient http)
{
    public Task<Forecast?> GetAsync(string city, CancellationToken ct) =>
        http.GetFromJsonAsync<Forecast>($"forecast/{Uri.EscapeDataString(city)}", ct);
}

public record Forecast(string City, int TemperatureC);

app.MapGet("/weather/{city}", async (string city, WeatherClient weather, CancellationToken ct) =>
    await weather.GetAsync(city, ct) is { } forecast ? Results.Ok(forecast) : Results.NotFound());
```

- `IHttpClientFactory` (behind `AddHttpClient`) reuses network connections properly; `new HttpClient()` per call can run out of sockets under load.
- `AddStandardResilienceHandler()` adds **retries** with back-off, **timeouts** and a **circuit breaker** (stop calling a service that keeps failing, for a while), because other services do fail.
- Pass the `CancellationToken` along, so if the caller gives up, so does your outgoing call.
- `GetFromJsonAsync` uses the web JSON defaults from [Serialisation & Deserialisation](/notes/dotnet-api/serialisation-and-deserialisation), and throws `HttpRequestException` for a non-success status code.

## Real-time: pushing updates to clients

HTTP is request → response: the server can't speak until it's asked. For live data (order status, chat, a dashboard) there are three common approaches:

| Technique | Direction | Use for |
|---|---|---|
| **Polling** | Client asks every few seconds | Simple, infrequent updates; easy to cache |
| **Server-Sent Events (SSE)** | Server → client over one long HTTP response | Notifications, live feeds, progress |
| **WebSockets / SignalR** | Both ways, over one connection | Chat, collaboration, games, live dashboards |

### Server-Sent Events

.NET 10 can return a stream of events straight from an endpoint. Each item is sent to the client as soon as it's yielded:

```csharp
using System.Runtime.CompilerServices;   // for [EnumeratorCancellation]

app.MapGet("/orders/{id:int}/status", (int id, CancellationToken ct) =>
    TypedResults.ServerSentEvents(StatusUpdates(id, ct), eventType: "status"));

static async IAsyncEnumerable<string> StatusUpdates(int orderId, [EnumeratorCancellation] CancellationToken ct)
{
    foreach (var status in new[] { "Paid", "Packed", "Shipped" })
    {
        await Task.Delay(TimeSpan.FromSeconds(2), ct);   // in real code, wait for a real change
        yield return status;
    }
}
```

```text
Content-Type: text/event-stream

event: status
data: Paid

event: status
data: Packed
…
```

In the browser, `new EventSource('/orders/42/status')` receives them and reconnects automatically if the connection drops (see [APIs & Real-time](/notes/vue/apis-and-real-time) in Vue).

### SignalR

**SignalR** keeps a connection open between server and client (WebSockets, falling back to SSE or long polling automatically) and lets each side call methods on the other. It's built in to ASP.NET Core.

```csharp
public class OrderHub : Hub
{
    // Clients call this to follow one order
    public Task Follow(int orderId) => Groups.AddToGroupAsync(Context.ConnectionId, $"order-{orderId}");
}

builder.Services.AddSignalR();
app.MapHub<OrderHub>("/hubs/orders");

// Anywhere else in the app (an endpoint, a background service), push to the group
app.MapPost("/orders/{id:int}/ship", async (int id, IHubContext<OrderHub> hub) =>
{
    // … mark the order as shipped …
    await hub.Clients.Group($"order-{id}").SendAsync("StatusChanged", id, "Shipped");
    return Results.NoContent();
});
```

The browser uses the `@microsoft/signalr` package to connect and listen:

```js
import * as signalR from '@microsoft/signalr'

const connection = new signalR.HubConnectionBuilder()
  .withUrl('/hubs/orders')
  .withAutomaticReconnect()
  .build()

connection.on('StatusChanged', (orderId, status) => console.log(orderId, status))
await connection.start()
await connection.invoke('Follow', 42)
```

- `Clients.All`, `Clients.Group(name)`, `Clients.User(userId)` and `Clients.Caller` choose who receives a message.
- Hubs can use `[Authorize]` like controllers. Browsers can't set headers on WebSockets, so the token is sent as an `access_token` query string value; tell `AddJwtBearer` to read it for hub paths.
- With **several servers**, a client connected to server A won't get a message sent from server B. Add a **backplane** (Redis) or use **Azure SignalR Service** to pass messages between them.

## gRPC and GraphQL

**gRPC** calls methods on another service using compact binary **Protocol Buffers** over HTTP/2. You describe the service in a `.proto` file and .NET generates the client and server code:

```protobuf
service Stock {
  rpc Check (StockRequest) returns (StockReply);
}
message StockRequest { int32 product_id = 1; }
message StockReply { int32 quantity = 1; }
```

It's fast and strongly typed, which suits **internal** service-to-service calls. Browsers can't call it directly (they need gRPC-Web or JSON transcoding), so public APIs stay REST.

**GraphQL** offers one endpoint where the client asks for exactly the fields it wants. In .NET the popular library is **Hot Chocolate**. It suits many different clients needing different shapes of data, but it's harder to cache and to protect from expensive queries than REST.

| | REST | gRPC | GraphQL | SignalR |
|---|---|---|---|---|
| Format | JSON | Protobuf (binary) | JSON | JSON or MessagePack |
| Best for | Public APIs, CRUD | Internal microservices | Flexible client queries | Real-time push |
| Browsers | Yes | Needs gRPC-Web | Yes | Yes |

## Quick recap

- Resource URLs, correct status codes, Problem Details, paging with a capped page size and a stable order, versioning, OpenAPI.
- `MapOpenApi()` plus a UI such as Scalar for trying the API; generate front-end clients from the document.
- Typed `HttpClient`s via `AddHttpClient<T>`, with `AddStandardResilienceHandler()` and cancellation tokens.
- Real-time: polling (simple), SSE with `TypedResults.ServerSentEvents` (server → client), SignalR hubs (both ways; a backplane when scaled out).
- gRPC for fast internal calls; GraphQL when clients need flexible queries.
