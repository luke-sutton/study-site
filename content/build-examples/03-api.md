---
id: api
label: API only
type: backend
summary: An ASP.NET Core API with no UI of its own, used by the company's other apps and secured with access tokens.
---

# RoomBook as an API only

**RoomBook** lets staff at a small office (about 40 people, 6 meeting rooms) book a meeting room for a time slot. Two bookings can't overlap in the same room.

In this version, RoomBook is **the booking service behind other apps**: the staff intranet, a Teams bot and the small screens beside each room door. It has no pages of its own, because other teams build the clients. Your users are **developers**, and your product is the API and its documentation.

- **Sign-in:** people sign in to the client apps through the company's identity provider (such as Microsoft Entra ID). The clients send an **access token** (a JWT) with each request, and the API checks it. The room screens have no user, so they use their own app identity with read-only access.
- **Stack:** ASP.NET Core 10 Minimal API, EF Core, PostgreSQL, OpenAPI

```text
roombook-api/
  src/Api/
    Features/Bookings/   BookingEndpoints.cs, BookingService.cs, Dtos.cs
    Features/Rooms/      RoomEndpoints.cs
    Data/                AppDbContext.cs, Migrations/
    RoomBook.Api.http    sample requests
    Program.cs
  tests/Api.Tests/
  openapi/v1.json        the published contract, checked in
  README.md
```

## 1. Plan the app

- **Consumers and stories:** "As the intranet team, I can list the rooms that are free for a time slot." "As a room screen, I can read today's bookings for my room." "As a member of staff (through a client app), I can book and cancel my own bookings."
- **Contract first:** agree the endpoints, request and response shapes, and error types with the client teams as an **OpenAPI** document **before** writing code.
- **Non-functional requirements:** 95% of requests answered within 300 ms; 99.9% availability (the screens depend on it); rate limits per client; six months' notice before removing anything.

## 2. Set up the repository and conventions

Everything in the checklist applies. The extra habit for an API is to **check in the OpenAPI document** (`openapi/v1.json`). Any change to the contract then shows up in the pull request diff, where reviewers can spot breaking changes.

## 3. Create the app (front end and/or back end)

```bash
dotnet new sln -n RoomBook
dotnet new webapi -n RoomBook.Api -o src/Api
dotnet new xunit -n RoomBook.Api.Tests -o tests/Api.Tests
dotnet sln add src/Api tests/Api.Tests
docker run --name roombook-db -e POSTGRES_PASSWORD=dev -p 5432:5432 -d postgres:18
```

The template includes a `.http` file, so you can send requests straight from your IDE. Organise the code by feature (`Features/Bookings`, `Features/Rooms`).

**Walking skeleton:** `GET /api/v1/rooms` returns the rooms from PostgreSQL, and the OpenAPI document is served at `/openapi/v1.json`.

## 4. Automate builds and tests from day one

CI restores, builds, checks formatting (`dotnet format --verify-no-changes`) and runs the tests. It also generates the OpenAPI document and **compares it with the checked-in copy**, failing on a breaking change (tools such as `oasdiff` do this). The artefact is a container image, tagged with the commit.

## 5. Configuration, environments and secrets

The token settings go in `appsettings.json`. A tenant id and an audience aren't secrets; they're public identifiers:

```json
{
  "Authentication": {
    "Schemes": {
      "Bearer": {
        "Authority": "https://login.microsoftonline.com/<tenant-id>/v2.0",
        "ValidAudiences": ["api://roombook"]
      }
    }
  }
}
```

The connection string **is** a secret: User Secrets locally, and the host's secret settings (`ConnectionStrings__RoomBook`) in production. Staging gets its own app registration and database, so client teams can test against it safely. Booking rules are bound to a typed `BookingOptions` class with `ValidateOnStart()`.

## 6. Design the database

The tables are the same as in any version of RoomBook:

```sql
CREATE TABLE rooms (
  id         int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       text    NOT NULL UNIQUE,
  capacity   int     NOT NULL CHECK (capacity > 0),
  is_active  boolean NOT NULL DEFAULT true
);

CREATE TABLE bookings (
  id          int GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  room_id     int         NOT NULL REFERENCES rooms (id),
  user_id     text        NOT NULL,              -- the signed-in user who booked
  title       text        NOT NULL CHECK (length(title) BETWEEN 1 AND 100),
  starts_at   timestamptz NOT NULL,
  ends_at     timestamptz NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at)
);

CREATE INDEX ix_bookings_room_starts ON bookings (room_id, starts_at);
CREATE INDEX ix_bookings_user ON bookings (user_id);
```

There's **no users table**: `user_id` is the user's id from the access token. Add the exclusion constraint against overlapping bookings too:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE bookings ADD CONSTRAINT no_double_booking
  EXCLUDE USING gist (room_id WITH =, tstzrange(starts_at, ends_at) WITH &&);
```

Manage the schema with EF Core migrations, connect with a least-privilege database user, and seed sample rooms in development.

## 7. Build the API or server side

For an API-only app, this stage **is** the product. Put a version in the URL from day one, because you can't update other teams' apps when you change something:

```csharp
var v1 = app.MapGroup("/api/v1").RequireRateLimiting("per-client");

v1.MapGet("/rooms/{id:int}/bookings", async (int id, DateOnly day, AppDbContext db) =>
{
    var from = new DateTimeOffset(day.ToDateTime(TimeOnly.MinValue), TimeSpan.Zero);
    return await db.Bookings.AsNoTracking()
        .Where(b => b.RoomId == id && b.StartsAt < from.AddDays(1) && b.EndsAt > from)
        .OrderBy(b => b.StartsAt)
        .Select(b => new BookingDto(b.Id, b.RoomId, b.Room!.Name, b.Title, b.StartsAt, b.EndsAt))
        .ToListAsync();
}).RequireAuthorization("bookings.read");
```

- **Resources:** `GET /rooms`, `GET /rooms/{id}/bookings?day=`, `GET /rooms/free?from=&to=`, `POST /bookings`, `DELETE /bookings/{id}`.
- **Status codes:** 201 with a `Location` header for a new booking, 404 for an unknown room, 409 for a clash, 422 for a broken business rule.
- **Documentation:** give every endpoint a summary, a description and examples (`.WithSummary(...)`, `.WithDescription(...)`).
- **Changes:** adding a field is safe. Removing or renaming one needs `/api/v2`, while `v1` keeps working for six months with `Deprecation` and `Sunset` response headers.
- **Retries:** clients retry when a network call times out. Accept an `Idempotency-Key` header on `POST /bookings` and return the original result for a repeated key, so one retry can't create two bookings.

## 8. Validate every input

Use the same DTO rules as any ASP.NET Core API. `builder.Services.AddValidation()` returns 400 with `ValidationProblemDetails`. For an API, also **document** every error in OpenAPI (`.ProducesValidationProblem()`, `.ProducesProblem(409)`), and give each business-rule problem a stable `type` URI, such as `https://roombook.example/problems/room-already-booked`. Client code can switch on the `type`, while the wording of the message can change freely.

## 9. Handle errors consistently

Every error, including 401, 403, 404 and 429, comes back as Problem Details with a `traceId`:

```csharp
builder.Services.AddProblemDetails();
app.UseExceptionHandler();                    // unhandled errors → ProblemDetails, no stack traces
app.UseStatusCodePages();
```

Client mistakes are always 4xx, never 500. A client team reporting a problem can quote the `traceId`, and you'll find the request in the logs.

## 10. Add authentication and authorisation

The API **validates access tokens**; it never sees passwords. Each client app is registered with the identity provider and given **app roles**: `Bookings.Read` for the room screens, and `Bookings.Write` for apps that book on behalf of signed-in staff:

```csharp
builder.Services.AddAuthentication().AddJwtBearer();   // Authority and audience come from appsettings.json

builder.Services.AddAuthorizationBuilder()
    .AddPolicy("bookings.read", p => p.RequireRole("Bookings.Read", "Bookings.Write"))
    .AddPolicy("bookings.write", p => p.RequireRole("Bookings.Write"));
```

Write endpoints also check **ownership**: a user can cancel only their own booking, and anyone else's looks like a 404. Integration tests swap in a test authentication scheme, so they can act as different users and roles.

## 11. Build the front end

**Skip this stage:** an API-only app has no front end. Other teams build the clients.

Your "user interface" is the **documentation**. Serve interactive docs (such as Scalar or Swagger UI) in development and staging, and publish a getting-started guide: how to get a token, a first request, the error types and the rate limits. Enable CORS only if a browser app calls the API directly, and allow only that app's exact origin.

## 12. Logging, monitoring and health checks

- Log the **calling client's id** with every request, so you can tell which app is misbehaving.
- Record metrics per endpoint **and per client** with OpenTelemetry: request rate, errors and latency (95th percentile).
- Expose `/health/live` (the process is running) and `/health/ready` (the database is reachable) for the host.
- Accept the W3C `traceparent` header, so a client's traces join up with yours.
- Alert on 5xx rate, latency over 300 ms and failing readiness checks.

## 13. Fill in the tests

Unit-test the rules (for example the overlap rule, with back-to-back, overlapping and nested cases). Most of the value is in **integration tests** through HTTP: `WebApplicationFactory`, Testcontainers PostgreSQL and test tokens for each role. Check every documented status code. Add a **contract test** that fails if the generated OpenAPI document differs from `openapi/v1.json`, and a small load test for the screens, which poll every minute.

## 14. Harden security

Work through the **OWASP API Security Top 10**. The top two risks are about authorisation: checking ownership of **every object** (one user's booking ids must not work for another user) and checking roles on **every function** (a screen's read-only identity must not be able to book). Add **rate limiting per client**:

```csharp
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy("per-client", ctx => RateLimitPartition.GetFixedWindowLimiter(
        ctx.User.FindFirstValue("azp") ?? ctx.Connection.RemoteIpAddress?.ToString() ?? "unknown",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 120, Window = TimeSpan.FromMinutes(1) }));
});
```

Also: HTTPS only, request size limits, no CORS unless it's needed, and interactive docs turned off in production.

## 15. Performance and scale

Token-based authentication is already **stateless**, so running several copies is easy. The room screens all ask the same question every minute, so cache the response briefly: output caching (`.CacheOutput()`) for 30 seconds, plus an `ETag` so unchanged data costs almost nothing. Paginate every list, and check the `(room_id, starts_at)` index is used with `EXPLAIN ANALYZE`.

## 16. Background work, files and email

Clients such as the Teams bot want to know when bookings change, so offer **webhooks**:

- Save an event row (an **outbox**) in the same transaction as the booking.
- A `BackgroundService` sends each event to the subscribed URLs, retrying with back-off, and signs each request with an HMAC header so receivers can trust it.
- Email isn't the API's job here: the clients notify their own users.

## 17. Privacy and data protection

- Only registered clients can call the API, so you always know who receives personal data.
- Give each client only what it needs. The room screens get "Booked 09:00–10:00" **without** the title or the person's name.
- Store the user's id and display name from the token, nothing more. A retention job deletes old bookings.
- Deletion and access requests are handled by user id. Agree data processing terms with any external client.

## 18. Containerise and deploy

The .NET SDK can build a container image without a Dockerfile: `dotnet publish src/Api -c Release -t:PublishContainer`. Describe the hosting (container app, PostgreSQL, secrets) as **infrastructure as code**. Deploy to staging on every merge, run the migration bundle (`dotnet ef migrations bundle`) as a pipeline step, then promote the same image to production.

## 19. Backups and disaster recovery

Other apps fail when this one is down, so agree a shorter RTO (for example 1 hour). Use point-in-time restore on the database, keep an off-site immutable copy, test restores into staging, and include in the runbook how to tell the client teams what's happening.

## 20. Release safely and operate

Roll out new versions as a **canary** (10% of traffic first), watching error rates per client. Publish a changelog for API consumers with every release, keep a status page, and announce deprecations well ahead of their `Sunset` date.

## 21. Document and maintain

The OpenAPI document is the contract, and the getting-started guide is the front door. Keep both current with every change. Record decisions (URL versioning, the idempotency rules) as ADRs, keep dependencies updated in small steps, and remove an old version only after its sunset date has passed **and** your logs show no one still calls it.
