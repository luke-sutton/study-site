# Real-time Updates

> **Remember:** HTTP is request → response, so the server can't speak until it's asked. For live data, use **polling** (simplest), **Server-Sent Events** (server → client over one long response: `TypedResults.ServerSentEvents`) or **SignalR** (both ways: a **hub**, `AddSignalR()` and `MapHub<T>()`, pushing with `IHubContext<T>`). With several servers, SignalR needs a **backplane** such as Redis or Azure SignalR Service.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Push a stream of updates to the browser | Return `TypedResults.ServerSentEvents(asyncEnumerable)` (Minimal API or controller) |
| Two-way messages (chat, collaboration) | A SignalR `Hub` + `builder.Services.AddSignalR()` + `app.MapHub<OrderHub>("/hubs/orders")` |
| Push from an endpoint or background job | Inject `IHubContext<OrderHub>`, then `Clients.Group(…).SendAsync(…)` |
| Send to one user / a group / everyone | `Clients.User(id)` / `Clients.Group(name)` / `Clients.All` |
| Let a client follow one item | A hub method that calls `Groups.AddToGroupAsync(Context.ConnectionId, "order-42")` |
| Only signed-in users | `[Authorize]` on the hub; read the token from `access_token` for hub paths |
| Run on several servers | `.AddStackExchangeRedis(…)` backplane or Azure SignalR Service |
| Connect from Vue | `new EventSource(url)` (SSE) or `@microsoft/signalr` (SignalR) |

## Choose a technique

| Technique | Direction | Use for |
|---|---|---|
| **Polling** | Client asks every few seconds | Simple, infrequent updates; easy to cache |
| **Server-Sent Events (SSE)** | Server → client over one long HTTP response | Notifications, live feeds, progress |
| **WebSockets / SignalR** | Both ways, over one connection | Chat, collaboration, games, live dashboards |

Start with polling if a few seconds' delay is fine. It needs no new code on the server.

## Stream updates with Server-Sent Events

From .NET 10, an endpoint can return a stream of events. Each item is sent as soon as it's yielded:

```csharp
// Features/Orders/OrderStatusStream.cs
using System.Runtime.CompilerServices;   // for [EnumeratorCancellation]

public static class OrderStatusStream
{
    public static async IAsyncEnumerable<string> For(int orderId, [EnumeratorCancellation] CancellationToken ct)
    {
        foreach (var status in new[] { "Paid", "Packed", "Shipped" })
        {
            await Task.Delay(TimeSpan.FromSeconds(2), ct);   // in real code, wait for a real change
            yield return status;
        }
    }
}
```

**Minimal API:**

```csharp
app.MapGet("/orders/{id:int}/status", (int id, CancellationToken ct) =>
    TypedResults.ServerSentEvents(OrderStatusStream.For(id, ct), eventType: "status"));
```

**Controller:** an action can return the same result (any `IResult` works from a controller):

```csharp
[HttpGet("{id:int}/status")]
public IResult Status(int id, CancellationToken ct) =>
    TypedResults.ServerSentEvents(OrderStatusStream.For(id, ct), eventType: "status");
```

```text
Content-Type: text/event-stream

event: status
data: Paid

event: status
data: Packed
…
```

In the browser, `new EventSource('/orders/42/status')` receives them and reconnects automatically if the connection drops (see [Calling APIs](/notes/vue/calling-apis#get-live-updates-from-the-server) in Vue). The `CancellationToken` fires when the browser closes the connection, which stops the loop.

## Add a SignalR hub

**SignalR** keeps a connection open between server and client (WebSockets, falling back to SSE or long polling automatically) and lets each side call methods on the other. It's built in to ASP.NET Core, and works the same in Minimal API and controller projects:

```csharp
// Features/Orders/OrderHub.cs
using Microsoft.AspNetCore.SignalR;

public class OrderHub : Hub
{
    // Clients call this to follow one order
    public Task Follow(int orderId) => Groups.AddToGroupAsync(Context.ConnectionId, $"order-{orderId}");
}
```

```csharp
// Program.cs
builder.Services.AddSignalR();
// …
app.MapHub<OrderHub>("/hubs/orders");
```

## Push a message from anywhere in the app

Inject **`IHubContext<T>`** wherever the change happens: an endpoint, a controller, a service or a background job.

**Minimal API:**

```csharp
app.MapPost("/orders/{id:int}/ship", async (int id, IHubContext<OrderHub> hub) =>
{
    // … mark the order as shipped …
    await hub.Clients.Group($"order-{id}").SendAsync("StatusChanged", id, "Shipped");
    return TypedResults.NoContent();
});
```

**Controller:**

```csharp
[ApiController]
[Route("orders")]
public class OrderShippingController(IHubContext<OrderHub> hub) : ControllerBase
{
    [HttpPost("{id:int}/ship")]
    public async Task<IActionResult> Ship(int id)
    {
        // … mark the order as shipped …
        await hub.Clients.Group($"order-{id}").SendAsync("StatusChanged", id, "Shipped");
        return NoContent();
    }
}
```

| Send to | Call |
|---|---|
| Everyone | `Clients.All` |
| One group | `Clients.Group("order-42")` |
| Every connection of one signed-in user | `Clients.User(userId)` |
| The caller (inside a hub method) | `Clients.Caller` |
| Everyone except the caller | `Clients.Others` |

## Connect from the browser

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

`connection.on` listens for messages the server sends; `connection.invoke` calls a hub method.

## Only let signed-in users connect

Put `[Authorize]` on the hub (or on single methods), like a controller. Browsers can't set headers on WebSocket connections, so the JWT is sent as an `access_token` query-string value; tell the bearer handler to read it for hub paths:

```csharp
[Authorize]
public class OrderHub : Hub { … }

builder.Services.AddAuthentication().AddJwtBearer(o =>
{
    o.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            var token = context.Request.Query["access_token"];
            if (!string.IsNullOrEmpty(token) && context.HttpContext.Request.Path.StartsWithSegments("/hubs"))
                context.Token = token;
            return Task.CompletedTask;
        },
    };
});
```

With cookie sign-in, the browser sends the cookie automatically and none of this is needed. See [Sign-in & Security](/notes/dotnet-api/sign-in-and-security).

## Run SignalR on several servers

A client connected to server A won't receive a message sent from server B. Connect the servers with a **backplane**:

```csharp
// dotnet add package Microsoft.AspNetCore.SignalR.StackExchangeRedis
builder.Services.AddSignalR().AddStackExchangeRedis(builder.Configuration.GetConnectionString("Redis")!);
```

Or use **Azure SignalR Service**, which holds the connections for you. Load balancers also need **sticky sessions** unless you only use WebSockets or the Azure service.

## How it works

### Why HTTP alone can't push

In plain HTTP, the client sends a request and the server sends one response. To tell the browser something later, either the browser keeps asking (**polling**), the server keeps one response open and writes to it bit by bit (**SSE**), or both sides upgrade to a **WebSocket**, a two-way connection that stays open. SignalR picks the best transport the browser and server both support, and adds reconnects, groups and method calls on top.

### SSE or SignalR?

| | Server-Sent Events | SignalR |
|---|---|---|
| Direction | Server → client | Both ways |
| Built on | One long HTTP response | WebSockets (falls back to SSE or long polling) |
| Client code | Built-in `EventSource` | `@microsoft/signalr` package |
| Reconnects | Automatic | `withAutomaticReconnect()` |
| Groups, users | You build them | Built in |
| Several servers | Each stream is on one server: fine | Needs a backplane |

## Quick recap

- Polling first if a delay is fine; SSE for server → client; SignalR for two-way.
- SSE: return `TypedResults.ServerSentEvents(IAsyncEnumerable<T>)` from an endpoint or a controller action; `EventSource` in the browser.
- SignalR: a `Hub`, `AddSignalR()`, `MapHub<T>()`; push with `IHubContext<T>` from an endpoint or controller; `Clients.All/Group/User/Caller`.
- `[Authorize]` on hubs; JWTs arrive as `access_token` for WebSockets.
- Several servers: a Redis backplane or Azure SignalR Service.
