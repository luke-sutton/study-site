# APIs & Real-time

> **Remember:** Design REST APIs around **resources**, with consistent **status codes**, **pagination**, **versioning** and **ProblemDetails** errors. Call other APIs with **`IHttpClientFactory`** plus resilience. For live updates use **SignalR**; for fast service-to-service calls consider **gRPC**.

## REST API design checklist

| Concern | Recommendation |
|---|---|
| URLs | Plural nouns: `/api/orders`, `/api/orders/42/items` — no verbs |
| Methods | GET read, POST create, PUT replace, PATCH partial update, DELETE remove |
| Status codes | 200, 201 + `Location`, 204, 400, 401, 403, 404, 409, 422, 429, 500 |
| Errors | **ProblemDetails** JSON (`type`, `title`, `status`, `detail`) |
| Filtering / sorting | Query string: `?status=paid&sort=-createdAt` |
| Pagination | `?page=2&pageSize=20` or cursor-based `?after=abc123` |
| Versioning | `/api/v1/...`, header or query string (`Asp.Versioning` package) |
| Idempotency | GET/PUT/DELETE are idempotent; use an `Idempotency-Key` header for POSTs like payments |
| Documentation | OpenAPI (`AddOpenApi()` / `MapOpenApi()`) + Swagger UI or Scalar |
| Caching | `ETag` / `Cache-Control`, output caching |

### Pagination

```csharp
public record PagedResult<T>(IReadOnlyList<T> Items, int Page, int PageSize, int TotalCount);

app.MapGet("/api/products", async (int page, int pageSize, AppDbContext db) =>
{
    pageSize = Math.Clamp(pageSize, 1, 100);                 // never trust the client
    var query = db.Products.AsNoTracking().OrderBy(p => p.Id);
    var items = await query.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync();
    return TypedResults.Ok(new PagedResult<Product>(items, page, pageSize, await query.CountAsync()));
});
```

**Cursor (keyset) pagination** — `WHERE Id > @lastSeenId ORDER BY Id` — stays fast on huge tables where large `OFFSET`s get slow.

### Versioning

```csharp
builder.Services.AddApiVersioning(o =>
{
    o.DefaultApiVersion = new ApiVersion(1);
    o.ReportApiVersions = true;
});
var v1 = app.NewVersionedApi().MapGroup("/api/v{version:apiVersion}").HasApiVersion(1);
```

Only bump the version for **breaking** changes; adding optional fields isn't breaking.

## Calling other APIs

```csharp
builder.Services.AddHttpClient<GitHubClient>(c =>
{
    c.BaseAddress = new Uri("https://api.github.com/");
    c.DefaultRequestHeaders.UserAgent.ParseAdd("my-app");
})
.AddStandardResilienceHandler();        // retries with backoff, timeouts, circuit breaker

public class GitHubClient(HttpClient http)
{
    public Task<Repo?> GetRepoAsync(string owner, string name, CancellationToken ct) =>
        http.GetFromJsonAsync<Repo>($"repos/{owner}/{name}", ct);
}
```

- Use **typed clients** via `IHttpClientFactory` — `new HttpClient()` per call can exhaust sockets.
- Always pass a `CancellationToken` and set timeouts.

## Real-time with SignalR

SignalR pushes messages from server to clients (and back) over **WebSockets**, falling back to Server-Sent Events or long polling automatically.

```csharp
// Hub
public class ChatHub : Hub
{
    public async Task SendMessage(string user, string message)
        => await Clients.All.SendAsync("ReceiveMessage", user, message);

    public Task JoinRoom(string room) => Groups.AddToGroupAsync(Context.ConnectionId, room);
}

// Program.cs
builder.Services.AddSignalR();
app.MapHub<ChatHub>("/hubs/chat");

// Push from anywhere else in the app (e.g. after an order is shipped)
public class OrderService(IHubContext<ChatHub> hub)
{
    public Task NotifyAsync(string room, string text)
        => hub.Clients.Group(room).SendAsync("ReceiveMessage", "system", text);
}
```

The browser (or Vue) client connects to the hub and listens for messages:

```js
// Browser / Vue client
import * as signalR from '@microsoft/signalr'
const connection = new signalR.HubConnectionBuilder().withUrl('/hubs/chat').withAutomaticReconnect().build()
connection.on('ReceiveMessage', (user, message) => console.log(user, message))
await connection.start()
await connection.invoke('SendMessage', 'Ann', 'Hello!')
```

When running several servers, add a **backplane** (Redis or Azure SignalR Service) so messages reach clients connected to any server.

| Technique | Direction | Use for |
|---|---|---|
| Polling | Client asks repeatedly | Simple, infrequent updates |
| Server-Sent Events | Server → client | Notifications, live feeds |
| WebSockets / SignalR | Both ways | Chat, collaboration, dashboards, games |

## gRPC

High-performance RPC using **Protocol Buffers** over HTTP/2 — great for internal service-to-service calls:

```protobuf
service Greeter {
  rpc SayHello (HelloRequest) returns (HelloReply);
}
message HelloRequest { string name = 1; }
message HelloReply { string message = 1; }
```

```csharp
builder.Services.AddGrpc();
app.MapGrpcService<GreeterService>();
```

Browsers can't call gRPC directly (use gRPC-Web or JSON transcoding).

## GraphQL

A single endpoint where the **client chooses which fields** it needs. In .NET, the popular library is **Hot Chocolate**. Good when many clients need different shapes of data; more complex to cache and secure than REST.

## REST vs gRPC vs GraphQL vs SignalR

| | REST | gRPC | GraphQL | SignalR |
|---|---|---|---|---|
| Format | JSON | Protobuf (binary) | JSON | JSON / MessagePack |
| Best for | Public APIs, CRUD | Internal microservices | Flexible client queries | Real-time push |
| Browser support | ✅ | Needs gRPC-Web | ✅ | ✅ |

## Quick recap

- Resource URLs, correct status codes, ProblemDetails, pagination, versioning, OpenAPI.
- Typed `HttpClient`s with resilience handlers and cancellation tokens.
- SignalR hubs for real-time (with a backplane when scaled out).
- gRPC for fast internal calls; GraphQL when clients need flexible queries.
