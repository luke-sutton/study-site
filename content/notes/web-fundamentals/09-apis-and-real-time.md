# APIs & Real-Time Communication

> **Remember:** An **API** lets programs talk to each other. Most web APIs are **REST**: resources at URLs, HTTP methods for actions and JSON bodies. Use **WebSockets** or **Server-Sent Events** when the server needs to push updates.

## What a web API is

A web API is a set of URLs that return **data** (usually JSON) instead of pages. The front end calls it with `fetch`:

```js
const res = await fetch('/api/products?category=pens')
if (!res.ok) throw new Error(`HTTP ${res.status}`)
const products = await res.json()
```

## JSON

**JSON** (JavaScript Object Notation) is the usual format for API data:

```json
{ "id": 5, "name": "Blue pen", "price": 1.5, "tags": ["office"], "discontinued": null }
```

Strings in double quotes, numbers, `true`/`false`, `null`, arrays and objects. No comments, dates or functions: dates are sent as ISO strings like `"2025-03-14T09:30:00Z"`.

## REST conventions

| Action | Method + URL | Success status |
|---|---|---|
| List products | `GET /api/products` | 200 |
| Get one | `GET /api/products/5` | 200 (404 if missing) |
| Create | `POST /api/products` | 201 + `Location` |
| Replace | `PUT /api/products/5` | 200 or 204 |
| Update part | `PATCH /api/products/5` | 200 or 204 |
| Delete | `DELETE /api/products/5` | 204 |

- Use **plural nouns** for resources and let the **method** be the verb (`POST /orders`, not `/createOrder`).
- Nest for ownership: `/api/customers/7/orders`.
- Return useful errors, e.g. a `400` with a body describing which fields are invalid.

## Other styles

| Style | Idea |
|---|---|
| **REST** | Resources at URLs + HTTP methods. Simple, cacheable |
| **GraphQL** | One endpoint; client asks for exactly the fields it needs |
| **gRPC** | Binary (Protocol Buffers) over HTTP/2; fast service-to-service |
| **WebSockets** | Persistent two-way connection for real-time (chat, live updates) |
| **Server-Sent Events** | One-way server → client stream over HTTP |
| **Long polling** | Client holds a request open until there's news |

## Choosing a real-time option

| Need | Use |
|---|---|
| Server pushes updates, client rarely sends | **Server-Sent Events** (simple, auto-reconnect) |
| Both sides send often (chat, games, collaboration) | **WebSockets** (or SignalR in .NET) |
| Occasional updates, simplest possible | Polling every few seconds |

## Quick recap

- Web APIs return data (JSON) at URLs; call them with `fetch` and check `res.ok`.
- REST: plural nouns, methods as verbs, correct status codes.
- GraphQL lets clients pick fields; gRPC is fast for services.
- WebSockets for two-way real time; SSE for server-to-client streams.
