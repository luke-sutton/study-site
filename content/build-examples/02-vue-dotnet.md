---
id: vue-dotnet
label: Vue + .NET API
type: fullstack
summary: A Vue front end calling an ASP.NET Core API, with PostgreSQL, sign-in and roles.
---

# RoomBook as a Vue app with a .NET API

**RoomBook** lets staff at a small office (about 40 people, 6 meeting rooms) book a meeting room for a time slot. Admins add and retire rooms. Two bookings can't overlap in the same room.

This is the full version. Staff sign in from their own laptops and phones. A **Vue** single-page app calls an **ASP.NET Core API**, which stores everything in **PostgreSQL**. In production, the API also serves the built Vue files, so both share one address. That keeps sign-in cookies simple and means no CORS set-up.

- **Stack:** Vue 3 + TypeScript (Router, Pinia, Vitest), ASP.NET Core 10 Minimal API, EF Core, PostgreSQL, ASP.NET Core Identity
- **Roles:** Staff (book and cancel their own bookings) and Admin (manage rooms, cancel any booking)

```text
roombook/
  src/
    Api/
      Features/Bookings/   BookingEndpoints.cs, BookingService.cs, Dtos.cs
      Features/Rooms/      RoomEndpoints.cs
      Data/                AppDbContext.cs, Migrations/
      Program.cs
    web/                   Vue app (src/api/client.ts, views/, components/, stores/)
  tests/
    Api.Tests/             unit and integration tests
  .github/workflows/ci.yml
  README.md
```

## 1. Plan the app

- **User stories:** "As staff, I can see which rooms are free today." "I can book a free room for up to 4 hours." "I can see and cancel **my** bookings." "As an admin, I can add, rename and retire rooms."
- **An acceptance criterion:** *Given Oak is booked 09:00–10:00, when someone books Oak 09:30–10:30, the API returns 409 and the form says "The room is already booked at that time".*
- **Non-functional requirements:** about 40 users; available 99.5% of office hours; lose at most 15 minutes of bookings (RPO) and be back within 4 hours (RTO); WCAG 2.2 AA; UK GDPR.
- **Decision (ADR-001):** SPA + API, deployed as **one** app so the front end and API share an origin.

## 2. Set up the repository and conventions

Everything in the checklist applies. Add an `.editorconfig` for C#, use `dotnet format` and ESLint/Prettier for the Vue code, protect `main` so every change needs a pull request with passing checks, and make sure `.gitignore` covers `bin/`, `obj/`, `node_modules/` and `.env*` before the first commit.

## 3. Create the app (front end and/or back end)

```bash
dotnet new sln -n RoomBook
dotnet new webapi -n RoomBook.Api -o src/Api
dotnet new xunit -n RoomBook.Api.Tests -o tests/Api.Tests
dotnet sln add src/Api tests/Api.Tests
npm create vue@latest src/web      # TypeScript, Router, Pinia, Vitest, ESLint, Prettier
docker run --name roombook-db -e POSTGRES_PASSWORD=dev -p 5432:5432 -d postgres:18
```

Organise the API by **feature** (`Features/Bookings`, `Features/Rooms`), with services registered for dependency injection. In development, Vite forwards `/api` calls to the API, so the browser sees one origin, just like in production:

```ts
// src/web/vite.config.ts (inside defineConfig)
server: { proxy: { '/api': 'http://localhost:5080' } }
```

**Walking skeleton:** `GET /api/rooms` reads the rooms from PostgreSQL, and the Vue Today page lists them.

## 4. Automate builds and tests from day one

One workflow, two jobs, run on every pull request:

```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]
jobs:
  api:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-dotnet@v4
        with:
          dotnet-version: 10.0.x
      - run: dotnet build --configuration Release
      - run: dotnet format --verify-no-changes
      - run: dotnet test --configuration Release --no-build
  web:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: src/web
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 24
          cache: npm
          cache-dependency-path: src/web/package-lock.json
      - run: npm ci
      - run: npm run lint
      - run: npm run type-check
      - run: npm run test:unit -- --run
      - run: npm run build
```

## 5. Configuration, environments and secrets

The booking rules live in `appsettings.json` under `"Booking"` (`MaxHours`, `OpensAt`, `ClosesAt`) and are bound to a typed, validated class. A bad value stops the app at start-up instead of failing on the first booking:

```csharp
builder.Services.AddOptions<BookingOptions>()
    .BindConfiguration("Booking")
    .ValidateDataAnnotations()
    .ValidateOnStart();                       // a bad setting stops the app starting
```

The connection string is a **secret**. Locally it goes in User Secrets, and in production in the host's secret settings, as the environment variable `ConnectionStrings__RoomBook`:

```bash
dotnet user-secrets set "ConnectionStrings:RoomBook" "Host=localhost;Database=roombook;Username=roombook_app;Password=dev"
```

The Vue app has nothing secret in it. It only knows the relative path `/api`.

## 6. Design the database

EF Core migrations create the tables from your entities. This is roughly the SQL they produce, with every rule enforced by the database:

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

As a final safety net against double bookings, add an **exclusion constraint** in a migration (`migrationBuilder.Sql(...)`). It rejects any two bookings in the same room whose times overlap, even if two requests arrive at the same moment:

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE bookings ADD CONSTRAINT no_double_booking
  EXCLUDE USING gist (room_id WITH =, tstzrange(starts_at, ends_at) WITH &&);
```

- **Seed and reset:** a development-only seeder adds sample rooms. `dotnet ef database drop -f && dotnet ef database update` rebuilds the database from scratch.
- **Least privilege:** the app connects as `roombook_app`, which can read and write rows but can't change tables. Migrations run as the owner.
- **Personal data:** users' emails (in the Identity tables) and booking titles, which may contain names.

## 7. Build the API or server side

Endpoints stay thin. The service applies the business rules and returns an outcome, and the endpoint turns that outcome into the right status code:

```csharp
var bookings = app.MapGroup("/api/bookings").RequireAuthorization();   // signed-in users only

bookings.MapPost("/", async (CreateBookingRequest req, BookingService service, ClaimsPrincipal user) =>
{
    var result = await service.CreateAsync(req, user.FindFirstValue(ClaimTypes.NameIdentifier)!);
    return result.Outcome switch
    {
        BookingOutcome.Created => Results.Created($"/api/bookings/{result.Booking!.Id}", result.Booking),
        BookingOutcome.RoomNotFound => Results.Problem("That room doesn't exist.", statusCode: StatusCodes.Status404NotFound),
        BookingOutcome.Clash => Results.Problem(result.Problem, statusCode: StatusCodes.Status409Conflict),
        _ => Results.Problem(result.Problem, statusCode: StatusCodes.Status422UnprocessableEntity),
    };
});
```

Inside the service, the clash check is a single query:

```csharp
var clash = await db.Bookings.AnyAsync(b => b.RoomId == room.Id && b.StartsAt < ends && starts < b.EndsAt);
if (clash) return new(BookingOutcome.Clash, Problem: "The room is already booked at that time.");
```

- **DTOs:** the API accepts `CreateBookingRequest` and returns `BookingDto`, never the `Booking` entity, so `UserId` can't be set or leaked.
- **Lists:** `GET /api/bookings?roomId=1&from=2030-03-01&page=1` is paginated (50 per page) and filtered on the server.
- **OpenAPI:** `builder.Services.AddOpenApi()` and `app.MapOpenApi()`.
- **Versioning:** the only client is your own front end, deployed together with the API, so no version number is needed yet. Record that decision in an ADR.
- **Concurrency:** if two requests pass the clash check at the same moment, the exclusion constraint rejects the second one. Catch that `DbUpdateException` (PostgreSQL error `23P01`) and return 409 as well.

## 8. Validate every input

The DTO carries the shape rules, and .NET 10's `builder.Services.AddValidation()` returns **400** with `ValidationProblemDetails` when they fail:

```csharp
public record CreateBookingRequest(
    [Range(1, int.MaxValue)] int RoomId,
    [Required, StringLength(100)] string Title,
    DateTimeOffset StartsAt,
    DateTimeOffset EndsAt) : IValidatableObject
{
    public IEnumerable<ValidationResult> Validate(ValidationContext context)
    {
        if (EndsAt <= StartsAt)
            yield return new ValidationResult("The end must be after the start.", [nameof(EndsAt)]);
    }
}
```

The rules that need the database or the clock (in the future, at most 4 hours, room exists, no clash) live in the service and return 404, 409 or 422. The Vue form shows field errors next to their inputs and other problems at the top. The `errors` keys are the C# property names, such as `Title`:

```vue
<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api, ApiError } from '@/api/client'

const router = useRouter()
const form = reactive({ roomId: 0, title: '', startsAt: '', endsAt: '' })
const errors = ref<Record<string, string[]>>({}) // 400: messages per field
const problem = ref('') // 404 / 409 / 422: one message for the whole form

async function submit() {
  errors.value = {}
  problem.value = ''
  try {
    await api('/bookings', {
      method: 'POST',
      body: JSON.stringify({
        ...form,
        startsAt: new Date(form.startsAt).toISOString(), // local input → UTC
        endsAt: new Date(form.endsAt).toISOString(),
      }),
    })
    router.push('/my-bookings')
  } catch (e) {
    if (!(e instanceof ApiError)) throw e
    if (e.problem.errors) errors.value = e.problem.errors
    else problem.value = e.message
  }
}
</script>

<template>
  <form novalidate @submit.prevent="submit">
    <p v-if="problem" class="error" role="alert">{{ problem }}</p>

    <label for="title">Title</label>
    <input id="title" v-model="form.title" maxlength="100" aria-describedby="title-error" />
    <p v-if="errors.Title" id="title-error" class="error">{{ errors.Title[0] }}</p>

    <!-- room, start and end fields follow the same pattern -->
    <button type="submit">Book</button>
  </form>
</template>
```

## 9. Handle errors consistently

Three lines in `Program.cs` make every failure a Problem Details response with a `traceId` and no stack trace:

```csharp
builder.Services.AddProblemDetails();
app.UseExceptionHandler();                    // unhandled errors → ProblemDetails, no stack traces
app.UseStatusCodePages();
```

Expected failures (clash, not found) are **outcomes** from the service, not exceptions. In Vue, the API client turns any error response into an `ApiError` (see stage 11), `app.config.errorHandler` catches the rest, and every list view has loading, error and empty states.

## 10. Add authentication and authorisation

Use **ASP.NET Core Identity's API endpoints** with cookies. The Vue login page posts to `/api/account/login?useCookies=true`, and the browser keeps an `HttpOnly` cookie that JavaScript can't read:

```csharp
builder.Services.AddAuthorization();
builder.Services.AddIdentityApiEndpoints<IdentityUser>()
    .AddRoles<IdentityRole>()
    .AddEntityFrameworkStores<AppDbContext>();

app.MapGroup("/api/account").MapIdentityApi<IdentityUser>();
```

Every booking endpoint requires sign-in (`RequireAuthorization()` on the group), and room management requires the Admin role. The **ownership check** treats someone else's booking exactly like a missing one, so ids can't be probed:

```csharp
bookings.MapDelete("/{id:int}", async (int id, AppDbContext db, ClaimsPrincipal user) =>
{
    var booking = await db.Bookings.FindAsync(id);
    var isOwner = booking?.UserId == user.FindFirstValue(ClaimTypes.NameIdentifier);
    // Someone else's booking looks exactly like a missing one, so IDs can't be probed
    if (booking is null || (!isOwner && !user.IsInRole("Admin"))) return Results.NotFound();

    db.Bookings.Remove(booking);
    await db.SaveChangesAsync();
    return Results.NoContent();
});
```

Admins turn on two-factor sign-in through Identity's `/manage/2fa` endpoint. An integration test proves that user B gets **404** when deleting user A's booking.

## 11. Build the front end

All API calls go through one small module. It sends the cookie, sends people to the login page on 401, and turns Problem Details into an `ApiError`:

```ts
// src/api/client.ts: the one module that talks to the API
export interface ValidationProblem {
  title: string
  status: number
  detail?: string
  errors?: Record<string, string[]> // keys are the C# property names, e.g. "Title"
}

export class ApiError extends Error {
  constructor(public problem: ValidationProblem) {
    super(problem.detail ?? problem.title)
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init.headers },
    credentials: 'same-origin', // send the sign-in cookie
  })
  if (res.status === 401) {
    location.assign(`/login?returnTo=${encodeURIComponent(location.pathname)}`)
    throw new Error('Not signed in')
  }
  if (!res.ok) throw new ApiError(await res.json()) // ProblemDetails from the server
  return (res.status === 204 ? undefined : await res.json()) as T
}
```

- **Views:** Today (free rooms), Book, My bookings, and an admin-only Rooms page (lazy-loaded, with a route guard). The guard is for convenience; the API still checks the role.
- **State:** a Pinia store holds the signed-in user (from `/api/account/manage/info`).
- **Dates:** the API sends UTC; display it in the user's time zone with `Intl.DateTimeFormat`.

## 12. Logging, monitoring and health checks

Log with message templates, so every value is a searchable field:

```csharp
logger.LogInformation("Booking {BookingId} created for room {RoomId} by {UserId}", booking.Id, room.Id, userId);
```

Add a health check that also tests the database connection, and point the host's uptime monitor at it:

```csharp
builder.Services.AddHealthChecks().AddDbContextCheck<AppDbContext>();
app.MapHealthChecks("/health");
```

Problem Details responses already include the `traceId`, so a user's screenshot leads straight to the log line. Add front-end error tracking (such as Sentry) to the Vue app, and alert on the API's error rate and on `/health` failing.

## 13. Fill in the tests

Unit-test the overlap rule with a few clear cases:

```csharp
public class BookingRulesTests
{
    static DateTimeOffset At(int hour) => new(2030, 3, 1, hour, 0, 0, TimeSpan.Zero);

    [Theory]
    [InlineData(9, 10, 10, 11, false)]   // back to back: allowed
    [InlineData(9, 11, 10, 12, true)]    // partly overlapping
    [InlineData(9, 12, 10, 11, true)]    // one inside the other
    [InlineData(13, 14, 9, 10, false)]   // different times entirely
    public void Overlaps_spots_clashing_bookings(int aStart, int aEnd, int bStart, int bEnd, bool expected)
    {
        var result = BookingRules.Overlaps(At(aStart), At(aEnd), At(bStart), At(bEnd));

        Assert.Equal(expected, result);
    }
}
```

- **Integration tests** (`WebApplicationFactory` + Testcontainers PostgreSQL): a double booking returns 409; user B can't delete user A's booking; anonymous requests get 401.
- **Component tests** (Vitest + Vue Test Utils): the booking form shows server errors next to the right field.
- **End-to-end** (Playwright): sign in, book a room, see it under My bookings.

## 14. Harden security

- **CORS:** the front end and API share an origin, so don't add CORS at all.
- **Cookies:** `HttpOnly` and `Secure`, with `SameSite=Strict` so other sites can't send requests with them (CSRF).
- **Rate limiting** on the `/api/account` endpoints (login, register, forgot password).
- **Headers:** HSTS and a Content Security Policy on every response.
- **Injection and XSS:** EF Core parameterises queries, and Vue escapes `{{ }}`; never use `v-html` for booking titles.
- **Production:** OpenAPI only in development (`if (app.Environment.IsDevelopment()) app.MapOpenApi();`), plus `dotnet list package --vulnerable` and `npm audit` in CI.

## 15. Performance and scale

The `(room_id, starts_at)` index matches the busiest query ("bookings for this room this week"). List queries use `AsNoTracking()` and project straight to DTOs:

```csharp
var list = await db.Bookings.AsNoTracking()
    .Where(b => b.EndsAt > start && (roomId == null || b.RoomId == roomId))
    .OrderBy(b => b.StartsAt)
    .Skip((Math.Max(page, 1) - 1) * 50).Take(50)
    .Select(b => new BookingDto(b.Id, b.RoomId, b.Room!.Name, b.Title, b.StartsAt, b.EndsAt))
    .ToListAsync();
```

The room list rarely changes, so cache it and clear the cache when an admin edits a room. To run two copies of the app, store the Data Protection keys (which sign the cookies) in the database, so either copy can read any cookie.

## 16. Background work, files and email

- **Email:** send a confirmation after each booking and a reminder 15 minutes before. A `BackgroundService` checks for due reminders every minute. They're stored in the database, so a restart doesn't lose them.
- **Development:** send email to Mailpit (`docker run -p 8025:8025 -p 1025:1025 axllent/mailpit`) so no real emails go out.
- **Files:** none yet. If rooms get photos, store them in object storage, not the database.
- **Real-time (optional):** SignalR can update everyone's Today page when a room is booked.

## 17. Privacy and data protection

- **Personal data:** staff emails and names, plus booking titles (ask people not to put client names in them).
- **Retention:** a background job deletes bookings older than 12 months.
- **Rights:** a "Download my data" endpoint returns the user's bookings as JSON; deleting an account removes their future bookings and anonymises past ones.
- **Notice and cookies:** a privacy notice page explains all this. The only cookie is the sign-in cookie, which is strictly necessary, so there's no consent banner.

## 18. Containerise and deploy

One multi-stage Dockerfile builds the Vue app, puts it in the API's `wwwroot`, and publishes everything as one image:

```dockerfile
# 1. Build the Vue front end
FROM node:24-alpine AS web
WORKDIR /web
COPY src/web/package*.json ./
RUN npm ci
COPY src/web/ ./
RUN npm run build

# 2. Publish the API, with the front end in wwwroot
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS api
WORKDIR /src
COPY src/Api/*.csproj Api/
RUN dotnet restore Api
COPY src/Api/ Api/
COPY --from=web /web/dist Api/wwwroot/
RUN dotnet publish Api -c Release -o /app

# 3. Run on the small runtime image
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=api /app ./
USER app
ENTRYPOINT ["dotnet", "RoomBook.Api.dll"]
```

Add a `.dockerignore` for `bin/`, `obj/` and `node_modules/`. In `Program.cs`, `app.UseStaticFiles()` and `app.MapFallbackToFile("index.html")` serve the SPA and its routes. Deploy the image to a container host with managed PostgreSQL, and run migrations as a pipeline step (`dotnet ef migrations bundle`) before the new version takes traffic.

## 19. Backups and disaster recovery

Managed PostgreSQL with **point-in-time restore** meets the 15-minute RPO. Also send a nightly `pg_dump` to separate, immutable storage that the app's own credentials can't delete. Restore into staging every quarter, time it against the 4-hour RTO, and keep the steps in a runbook.

## 20. Release safely and operate

Every merge deploys to staging. Production deploys need an approval. Migrations must work with **both** the old and new code (add a column first, use it in the next release, remove the old one later), so rolling back to the previous image is always safe. Put new features such as live updates behind a feature flag, and send alerts to a channel that someone in the team watches during office hours.

## 21. Document and maintain

The README covers how to start the database, the API (`dotnet run --project src/Api`) and the front end (`npm run dev --prefix src/web`), how to run the tests and how to deploy. Keep the ADRs in `docs/adr/`. Renovate opens small NuGet and npm update pull requests, and the CI checks tell you if one is safe to merge. Remove feature flags once their feature is stable.
