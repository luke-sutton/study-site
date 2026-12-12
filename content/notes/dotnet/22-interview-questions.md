# Interview Questions

> **Remember:** .NET interviews cover the **request pipeline**, **DI lifetimes**, **Minimal APIs vs controllers vs MVC**, **configuration and logging**, **validation**, **JSON**, **versioning**, **EF Core performance**, **data access** (including stored procedures), **caching**, **background work**, **security**, **testing** and **deployment**.

## APIs

### What happens when a request hits an ASP.NET Core app?
Kestrel receives it, it flows through the **middleware pipeline** in registration order (exception handling, HTTPS, routing, auth…), routing picks an endpoint, model binding fills parameters, your code runs, and the response flows back out through the middleware. → [Getting Started (.NET)](/notes/dotnet/getting-started)

### What is middleware?
Components that each handle a request, optionally call `next()`, and can act on the response on the way back. Order matters — e.g. `UseAuthentication` before `UseAuthorization`. → [DI & Middleware](/notes/dotnet/dependency-injection-and-middleware)

### Explain the DI lifetimes.
**Transient**: new instance every time. **Scoped**: one per HTTP request (e.g. `DbContext`). **Singleton**: one for the app's lifetime (must be thread-safe).

### What is a captive dependency?
Injecting a shorter-lived service (scoped/transient) into a singleton, so it lives far too long — e.g. a singleton holding a `DbContext`. Create a scope with `IServiceScopeFactory` instead.

### Controllers vs Minimal APIs?
Controllers use classes and attributes with built-in filters and model validation — good for large APIs. Minimal APIs map lambdas directly (`MapGet`) with less ceremony — good for small services.

### What does `[ApiController]` do?
Automatic 400 responses for invalid models, binding source inference (complex types from the body), and ProblemDetails error responses. → [Routing, Binding & Validation](/notes/dotnet/controller-apis)

### Why use DTOs?
To control the API contract, avoid over-posting, hide sensitive fields and decouple the API from the database schema.

### What are the correct status codes for CRUD?
GET 200 (404 if missing), POST **201** with a `Location` header, PUT/PATCH 200 or 204, DELETE 204. 400 for invalid input, 401 not authenticated, 403 not allowed, 409 conflict.

### What is the N+1 problem in EF Core?
Loading a list, then triggering one more query per item for related data. Fix with `Include`, projections (`Select`), or split queries. → [EF Core](/notes/dotnet/entity-framework-core)

### When would you use `AsNoTracking`?
For read-only queries — skipping change tracking saves memory and time.

### Authentication vs authorization?
Authentication establishes **who** the user is (cookies, JWT); authorization decides **what** they can do (roles, policies, claims). → [Auth, Security & Testing](/notes/dotnet/security-and-authentication)

### How does JWT authentication work?
The client sends a signed token in the `Authorization: Bearer` header. The API validates the signature, issuer, audience and expiry, then trusts the claims. The payload is readable, not encrypted.

### What is CORS?
A browser rule blocking cross-origin requests unless the server allows them with `Access-Control-Allow-*` headers. It doesn't protect against non-browser clients.

### How do you handle errors globally?
Use `UseExceptionHandler` with an `IExceptionHandler` that logs and returns a **ProblemDetails** response, hiding stack traces in production.

### How do you test an API?
Unit test services with mocks; integration test endpoints with `WebApplicationFactory`, ideally against a real database (Testcontainers).

## MVC apps

### Explain the MVC pattern.
The **Controller** handles the request and coordinates; the **Model** holds data and rules; the **View** renders HTML. This separates concerns and makes each part testable. → [The MVC Pattern & Controllers](/notes/dotnet/mvc-apps)

### How does routing pick an action?
Conventional routes like `{controller=Home}/{action=Index}/{id?}` or attribute routes map the URL to a controller class and method.

### `ViewData` vs `ViewBag` vs `TempData` vs a model?
The **model** is strongly typed and preferred. `ViewData` is a dictionary and `ViewBag` a dynamic wrapper over it — both last one request. `TempData` survives **one redirect** — used for flash messages.

### What is the Post/Redirect/Get pattern?
After a successful POST, redirect to a GET page so refreshing doesn't resubmit the form.

### What's the difference between a partial view and a view component?
A partial view is reusable markup using the parent's data. A **view component** has its own logic and dependencies — for self-contained widgets like a cart summary. → [Razor Views](/notes/dotnet/razor-views)

### What are Tag Helpers?
Server-side helpers that look like HTML attributes (`asp-for`, `asp-action`). They generate correct names, ids, validation attributes and anti-forgery tokens.

### How does validation work?
Data annotations (`[Required]`, `[StringLength]`) populate `ModelState`; check `ModelState.IsValid` and redisplay the view with errors. Client-side validation is a convenience; server-side is mandatory. → [Model Binding, Validation & Security](/notes/dotnet/forms-and-validation)

### What is over-posting and how do you prevent it?
Attackers add extra form fields that bind to sensitive properties (like `IsAdmin`). Bind to **view models** with only editable fields, or use `[Bind]`.

### How does MVC protect against CSRF?
Forms include an anti-forgery token; `[ValidateAntiForgeryToken]` (or a global filter) rejects POSTs without a valid token. `SameSite` cookies add another layer.

### How does Razor prevent XSS?
`@value` output is **HTML-encoded** automatically. Only `@Html.Raw` bypasses it — avoid it with user input.

### What is an open redirect and how do you avoid it?
Redirecting to a user-supplied URL can send users to phishing sites. Use `LocalRedirect` or check `Url.IsLocalUrl`.

### MVC vs Razor Pages?
Razor Pages are page-focused (`.cshtml` + `PageModel` with `OnGet`/`OnPost`); MVC routes through controllers and suits apps where many views share controller logic.

## Data access

### How do you call a stored procedure from .NET?
With EF Core: `db.Database.SqlQuery<T>($"EXEC dbo.GetOrders @Id = {id}")` or `FromSql` for rows, `ExecuteSqlAsync` for commands. With Dapper: `conn.QueryAsync<T>("dbo.GetOrders", new { Id = id }, commandType: CommandType.StoredProcedure)`. With ADO.NET: `SqlCommand` with `CommandType.StoredProcedure`. Always pass parameters. → [Calling Stored Procedures](/notes/dotnet/calling-stored-procedures)

### How do you read an OUTPUT parameter?
Add a parameter with `Direction = ParameterDirection.Output` (`SqlParameter` or Dapper's `DynamicParameters`), execute, then read its value.

### EF Core vs Dapper?
EF Core is a full ORM — change tracking, LINQ, migrations — ideal for most CRUD. Dapper is a micro-ORM: you write the SQL and it maps results — faster and simpler for read-heavy queries and stored procedures. Many apps use both.

## Building APIs

### Minimal APIs vs controller APIs?
Minimal APIs map lambdas or static methods with `MapGet`/`MapGroup` — less ceremony, endpoint filters for cross-cutting logic. Controllers group actions in `[ApiController]` classes with attribute routing and action filters. Both are first-class; pick one style per app. → [Minimal APIs](/notes/dotnet/minimal-apis)

### What are `TypedResults` and why use them?
Strongly typed results (`Ok<T>`, `NotFound`) that make responses visible to OpenAPI and easy to assert in unit tests. `Results<Ok<T>, NotFound>` documents multiple outcomes.

### How would you add real-time updates?
**SignalR**: create a `Hub`, `MapHub`, and push messages with `Clients.All/Group(...).SendAsync`. When scaled out, add a Redis or Azure SignalR backplane. → [APIs & Real-time](/notes/dotnet/apis-and-real-time)

### How do you paginate an API?
`Skip((page - 1) * pageSize).Take(pageSize)` with a capped page size and a total count — or cursor/keyset pagination for large tables.

### How should you call external APIs?
Typed clients via `IHttpClientFactory` (`AddHttpClient<T>`) with a resilience handler (retries, timeouts, circuit breaker) and cancellation tokens.

## Configuration, validation & JSON

### How does configuration work in ASP.NET Core?
Settings are layered from `appsettings.json`, `appsettings.{Environment}.json`, User Secrets (development), environment variables and command-line arguments; **later sources win**. Bind sections to classes with the options pattern and add `ValidateOnStart()` so missing settings fail fast. → [Configuration & Environment Variables](/notes/dotnet/configuration-and-environment-variables)

### How do you set a nested setting with an environment variable?
Use a double underscore for each level: `ConnectionStrings__Default` sets `ConnectionStrings:Default`. The app reads environment variables at start-up, so restart it after a change.

### `IOptions` vs `IOptionsSnapshot` vs `IOptionsMonitor`?
`IOptions<T>` is read once (singleton). `IOptionsSnapshot<T>` is re-read per request (scoped). `IOptionsMonitor<T>` is a singleton that always has the latest value and can notify you of changes.

### What is structured logging?
Logging with **message templates** (`"Order {OrderId} placed"`) so the values are stored as searchable fields, not baked into a string. Avoid `$"…"` interpolation in log calls. → [Logging](/notes/dotnet/logging)

### How do you validate input in an API?
DTOs with data annotations or FluentValidation. `[ApiController]` (and `AddValidation()` for Minimal APIs in .NET 10) returns 400 with `ValidationProblemDetails` automatically. Business rules (duplicates, stock) are checked in services and return 404/409/422. Client-side validation is never enough on its own. → [Input Validation](/notes/dotnet/input-validation)

### Why does my deserialised object have empty properties?
Usually a naming mismatch: plain `JsonSerializer` is **case-sensitive** and expects PascalCase, while web JSON is camelCase. Use `JsonSerializerDefaults.Web`. Missing properties are also silently left at their defaults unless marked `[JsonRequired]`. → [Serialisation & Deserialisation](/notes/dotnet/serialisation-and-deserialisation)

### How would you version an API?
Only for breaking changes. Use URL segments (`/api/v2/…`) or a header with the `Asp.Versioning` package, share the business logic between versions, mark old versions deprecated, publish a retirement date and measure who still uses them. → [API Versioning](/notes/dotnet/api-versioning)

## Caching & background work

### Which cache would you use?
`IMemoryCache` for a single server, a distributed cache such as Redis when there are several, `HybridCache` for both plus stampede protection and tags, and output caching for whole responses. Always set an expiry and clear entries when the data changes. → [Caching](/notes/dotnet/caching)

### What is a cache stampede?
When a popular entry expires and many requests miss at once, they all hit the database together. `HybridCache` lets one request rebuild the entry while the others wait.

### How do you run work in the background?
A `BackgroundService` that loops until the stopping token is cancelled, creating a DI scope for each unit of work and catching exceptions inside the loop. Use a durable queue, an outbox table or Hangfire when work must survive a restart. → [Background Services](/notes/dotnet/background-services)

### Why can't a background service inject `DbContext` directly?
Hosted services are singletons and `DbContext` is scoped, so it would live for the whole app (a captive dependency). Inject `IServiceScopeFactory` and create a scope per job.

### How do you handle file uploads safely?
Limit the size, allow-list extensions and check the file's real content, generate the stored name, check the user may attach it, and store it in private object storage with details in the database, served through a checked endpoint or a short-lived signed URL. → [Files & Email](/notes/dotnet/files-and-email)

## Testing & deployment

### How do you test an ASP.NET Core app?
Unit test services with xUnit and fakes (NSubstitute/Moq); integration test the HTTP pipeline with `WebApplicationFactory<Program>`, swapping services in `ConfigureTestServices` and using Testcontainers for a real database; a few Playwright E2E tests for MVC journeys. → [Testing](/notes/dotnet/testing)

### How would you deploy an ASP.NET Core app?
CI (GitHub Actions) restores, builds, tests and publishes; CD deploys to Azure App Service or a container platform. Config and secrets come from environment variables or Key Vault; EF migrations run as a deliberate step; health checks and OpenTelemetry monitor it. → [Deployment & DevOps](/notes/dotnet/deployment-and-devops)

### What does a multi-stage Dockerfile do for .NET?
Builds with the large SDK image, then copies only the published output into the small ASP.NET runtime image — smaller, more secure images.

## Quick recap

- Pipeline, middleware order, DI lifetimes, captive dependencies.
- Minimal APIs vs controllers vs MVC; TypedResults; correct status codes.
- EF Core (N+1, `AsNoTracking`) vs Dapper; stored procedures with parameters and OUTPUT values.
- Layered configuration and environment variables; structured logging; validation and JSON defaults; versioning.
- Caching choices and invalidation; background services with scopes.
- AuthN vs AuthZ, CSRF/XSS defences; testing layers; CI/CD, Docker, observability.
