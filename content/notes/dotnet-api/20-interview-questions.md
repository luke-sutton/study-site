# Interview Questions

> **Remember:** .NET API interviews cover the **request pipeline** and **middleware order**, **DI lifetimes**, **Minimal APIs vs controllers**, **status codes and Problem Details**, **validation** and **JSON**, **EF Core** performance, **authentication with JWTs**, **versioning**, **caching**, **background work**, **testing** with `WebApplicationFactory` and **deployment**. Answer with the idea, a short example and the trade-off.

## Basics and the pipeline

### What happens when a request reaches an ASP.NET Core API?
Kestrel receives it and it passes through the **middleware pipeline** in the order it was added (exception handling, HTTPS, CORS, authentication, authorisation…). Routing picks an endpoint, parameters are bound from the route, query, body and DI, your code runs, and the result is serialised (usually to JSON) and flows back out through the middleware. → [Getting Started](/notes/dotnet-api/getting-started)

### What is middleware, and why does its order matter?
Components that each handle the request, optionally call `next`, and can act on the response on the way back. They run in the order added, so the exception handler goes **first** (it only catches errors from later middleware) and `UseAuthentication()` must come **before** `UseAuthorization()`. A middleware that doesn't call `next` short-circuits the request. → [Middleware](/notes/dotnet-api/middleware)

### Explain the three DI lifetimes.
**Transient**: a new instance every time it's asked for. **Scoped**: one per HTTP request, shared within it (e.g. `DbContext`). **Singleton**: one for the life of the app, so it must be thread-safe.

### What is a captive dependency?
A shorter-lived service (scoped or transient) injected into a singleton, so it lives far too long: a singleton holding a `DbContext` keeps one request's context for ever. ASP.NET Core throws for scoped-into-singleton in Development. Inject `IServiceScopeFactory` and create a scope instead.

### How do you return consistent errors from an API?
`AddProblemDetails()` plus `UseExceptionHandler()` turn unhandled exceptions into a 500 **Problem Details** response (RFC 9457) with a trace ID and no stack trace; `UseStatusCodePages()` gives empty 4xx responses the same shape; an `IExceptionHandler` maps your own exception types to status codes.

## Building endpoints

### Minimal APIs or controllers?
Both are fully supported and fast. **Minimal APIs** map lambdas or static methods (`MapGet`, `MapGroup`), with less ceremony and endpoint filters for cross-cutting logic: good for new APIs and small services. **Controllers** group actions into `[ApiController]` classes with attribute routing and action filters, which many existing codebases use. Pick one style per project. → [Endpoints & Routing](/notes/dotnet-api/endpoints-and-routing)

### How does a Minimal API decide where a parameter comes from?
A route value if the name matches (`{id}`), a registered service from DI, special types like `HttpContext` and `CancellationToken`, other simple types from the query string, and complex types from the JSON body. Attributes such as `[FromHeader]` override the guess. Non-nullable parameters without defaults are required (missing → 400).

### What are `TypedResults` and why use them?
Factory methods returning specific types (`Ok<T>`, `NotFound`, `Created<T>`) instead of a general `IResult`. OpenAPI can document them, and unit tests can assert on them. `Results<Ok<Product>, NotFound>` declares every possible outcome.

### What does `[ApiController]` do?
Automatic 400 responses with `ValidationProblemDetails` for invalid models, binding inference (complex types from the body), Problem Details bodies for error results like `NotFound()`, and it requires attribute routing. → [Endpoints & Routing](/notes/dotnet-api/endpoints-and-routing)

### Which status codes should CRUD endpoints return?
GET 200 (404 if missing); POST **201** with a `Location` header; PUT/PATCH 200 or 204; DELETE 204. 400 for invalid input, 401 not authenticated, 403 not allowed, 409 conflict, 422 business rule broken, 429 rate limited.

### What does a route constraint like `{id:int}` do?
It decides whether the route **matches**. `/products/abc` doesn't match `{id:int}`, so it returns 404, not a 400. Constraints separate routes; validation checks values.

### Why use DTOs?
To control the API contract: they prevent **over-posting** (a caller setting `IsAdmin`), hide internal or sensitive fields, avoid reference cycles in JSON, and let the database change without breaking clients.

## Configuration, logging, validation and JSON

### How does configuration work?
Sources are layered: `appsettings.json`, `appsettings.{Environment}.json`, User Secrets (Development only), environment variables, then command-line arguments; **later sources win**. Bind sections to classes with the options pattern and add `ValidateOnStart()` so a missing setting stops the app straight away. → [Configuration & Environments](/notes/dotnet-api/configuration-and-environments)

### How do you set `ConnectionStrings:Shop` from an environment variable?
`ConnectionStrings__Shop`: a double underscore for each level. The app reads environment variables at start-up, so restart it after a change.

### `IOptions` vs `IOptionsSnapshot` vs `IOptionsMonitor`?
`IOptions<T>` is read once (singleton). `IOptionsSnapshot<T>` is re-read per request (scoped, so not usable in singletons). `IOptionsMonitor<T>` is a singleton that always has the latest value and can notify you of changes.

### What is structured logging?
Logging with **message templates** (`"Order {OrderId} placed", id`) so the values are stored as searchable fields, not baked into a string. Don't use `$"…"` interpolation in log calls, and never log secrets or unnecessary personal data. → [Errors & Logging](/notes/dotnet-api/errors-and-logging)

### How do you validate input?
DTOs with data annotations (or FluentValidation). `[ApiController]` and, from .NET 10, `AddValidation()` for Minimal APIs return 400 with `ValidationProblemDetails` before your code runs. Business rules that need the database (duplicate email, stock) belong in services and return 404, 409 or 422. Browser checks are never enough. → [Input Validation](/notes/dotnet-api/input-validation)

### Why might a deserialised object have empty properties?
Usually a naming mismatch: plain `JsonSerializer` is **case-sensitive** and expects PascalCase, while web JSON is camelCase. Use `JsonSerializerDefaults.Web` (ASP.NET Core does for requests). Properties missing from the JSON silently keep their defaults unless marked `[JsonRequired]` or `required`. → [Requests & Responses](/notes/dotnet-api/requests-and-responses)

## Data access

### What is the N+1 problem in EF Core?
Loading a list with one query, then running one more query per item for related data (often by lazy loading). Fix it with `Include`, a `Select` projection, or `AsSplitQuery()` for several collections. → [Database with EF Core](/notes/dotnet-api/database-with-ef-core)

### When would you use `AsNoTracking`?
For read-only queries: the context doesn't keep snapshots of the entities, which saves time and memory. Changes made to those entities aren't saved.

### Why is `DbContext` registered as scoped?
It isn't thread-safe and it tracks every entity it loads, so one per request is right. A singleton would share it between concurrent requests and grow for ever.

### How do you stop two users overwriting each other's changes?
**Optimistic concurrency**: a `[Timestamp]` row version (or other concurrency token). EF Core includes the original value in the `UPDATE`'s `WHERE`; if another request changed the row, `SaveChanges` throws `DbUpdateConcurrencyException`, which the API turns into a 409.

### How do you call a stored procedure?
EF Core: `db.Database.SqlQuery<T>($"EXEC dbo.GetOrders @Id = {id}")` or `FromSql` for rows, `ExecuteSqlAsync` for commands; interpolated values become parameters. Dapper: `QueryAsync<T>("dbo.GetOrders", new { Id = id }, commandType: CommandType.StoredProcedure)`. Output parameters use `ParameterDirection.Output`. → [Stored Procedures](/notes/dotnet-api/stored-procedures)

### EF Core or Dapper?
EF Core is a full ORM (LINQ, change tracking, migrations), ideal for most CRUD. Dapper is a micro-ORM: you write the SQL and it maps the results, which is simple and fast for read-heavy queries and procedures. Many apps use both.

## Security

### Authentication vs authorisation? 401 vs 403?
Authentication establishes **who** is calling; authorisation decides **what** they may do. **401** means not authenticated (no token or an invalid one); **403** means authenticated but not allowed. → [Sign-in & Security](/notes/dotnet-api/sign-in-and-security)

### How does JWT bearer authentication work?
The client sends `Authorization: Bearer <token>`. The API checks the signature (with the issuer's public key), issuer, audience and expiry, then trusts the claims without a database lookup. The payload is Base64URL-encoded, not encrypted, so it must not contain secrets. Keep access tokens short-lived.

### How do you protect endpoints?
`RequireAuthorization()` (or `[Authorize]`) for any signed-in caller; roles (`RequireRole("Admin")`) and named **policies** (`RequireClaim("permission", "orders:write")`) for more; `AllowAnonymous()` to opt out. A fallback policy secures every endpoint by default. Ownership ("is this **their** order?") must be checked in code.

### What is CORS?
A browser rule that stops JavaScript on one origin reading responses from another unless the server sends `Access-Control-Allow-Origin` (after a preflight `OPTIONS` request for most API calls). Configure exact origins. It doesn't protect against `curl` or other servers, so it's not authentication.

### What is broken access control (IDOR)?
A caller acting on resources that aren't theirs, e.g. changing `/orders/42` to `/orders/43`. Filter queries by the current user's ID and return 404 for other people's data.

## Versioning, caching and background work

### How would you version an API?
Only for **breaking** changes (removing, renaming or retyping fields, new required inputs, changed meaning). URL segments (`/api/v2/…`) are clearest; the `Asp.Versioning` packages handle routing and report supported and deprecated versions. Share business logic between versions, announce a retirement date and measure who still uses the old one. → [API Versioning](/notes/dotnet-api/api-versioning)

### Which cache would you use?
`IMemoryCache` for one server, a distributed cache (Redis) for several, `HybridCache` for both with stampede protection and tags, output caching for whole responses, and `Cache-Control` headers for browsers and CDNs. Always set an expiry and remove entries when the data changes. → [Caching & Performance](/notes/dotnet-api/caching-and-performance)

### What is a cache stampede?
A popular entry expires and many requests miss at once, all hitting the database together. `HybridCache` lets one request rebuild the entry while the others wait for it.

### How do you run work in the background?
A `BackgroundService` that loops until the stopping token is cancelled, creates a DI scope per unit of work and catches exceptions inside the loop (an unhandled one stops the app). Endpoints can hand work over through a `Channel<T>` and return 202, but in-memory queues are lost on restart; use an outbox table, a message queue or Hangfire for work that must happen. → [Background Jobs, Files & Email](/notes/dotnet-api/background-jobs-files-and-email)

### How do you accept file uploads safely?
Limit the size, allow-list extensions and check the file's first bytes, generate the stored name, check the caller may attach it, and store it in private object storage with its details in the database. → [Background Jobs, Files & Email](/notes/dotnet-api/background-jobs-files-and-email#accept-a-file-upload)

### How should an API call other APIs?
A typed client from `IHttpClientFactory` (`AddHttpClient<T>`) with a resilience handler (retries, timeouts, circuit breaker), passing the `CancellationToken` along. `new HttpClient()` per call can exhaust sockets. → [Calling Other APIs](/notes/dotnet-api/calling-other-apis)

### How would you push live updates to clients?
Server-Sent Events (`TypedResults.ServerSentEvents`) for server → client streams; **SignalR** hubs for two-way messaging, with a Redis or Azure SignalR backplane when there are several servers; polling when updates are rare.

## Testing and deployment

### How do you test an API?
Unit test services and handlers with xUnit and fakes (NSubstitute or Moq). Integration test endpoints with `WebApplicationFactory<Program>`, checking status codes, headers and JSON; swap services in `ConfigureTestServices`, sign in with a test authentication handler, and use Testcontainers for a real database. → [Testing](/notes/dotnet-api/testing)

### Why not use the EF Core in-memory provider for integration tests?
It isn't a relational database: no SQL, constraints or transactions, and queries that fail on SQL Server can pass. Use a real database in a container (or at least SQLite).

### How would you deploy an ASP.NET Core API?
CI restores, builds, tests and publishes on every push; CD deploys the same build to Azure App Service or a container platform. Configuration and secrets come from environment variables or a vault, migrations run as a deliberate pipeline step, and health checks, logs, metrics and traces watch it. → [Build & Deploy](/notes/dotnet-api/build-and-deploy)

### What does a multi-stage Dockerfile do?
Builds with the large SDK image, then copies only the published output into the small ASP.NET runtime image: smaller, faster to deploy and with less to attack.

### What's the difference between liveness and readiness checks?
**Liveness**: is the process running? (cheap, no dependencies; failure → restart.) **Readiness**: can it serve requests now, e.g. reach the database? (failure → stop sending it traffic.)

## Quick recap

- Pipeline and middleware order; DI lifetimes and captive dependencies; Problem Details errors.
- Minimal APIs vs controllers; parameter binding; `TypedResults`; correct status codes; DTOs.
- Layered configuration and `__` environment variables; structured logging; validation (400/409/422); web JSON defaults.
- EF Core: N+1, `AsNoTracking`, scoped `DbContext`, optimistic concurrency; stored procedures with parameters.
- JWT bearer auth, 401 vs 403, policies, ownership checks, CORS.
- Versioning only for breaking changes; caching choices and invalidation; background services with scopes.
- `WebApplicationFactory` integration tests; CI/CD, Docker, health checks and observability.
