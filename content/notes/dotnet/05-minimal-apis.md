# Minimal APIs

> **Remember:** Minimal APIs map HTTP routes straight to **lambdas or methods** in `Program.cs` (or extension methods). Parameters are bound automatically from the route, query, body and **DI**. Use `MapGroup` to organise endpoints and `TypedResults` for clear, testable responses.

## The smallest API

```csharp
var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

app.MapGet("/", () => "Hello World!");

app.Run();
```

## CRUD example

```csharp
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddDbContext<TodoDb>(o => o.UseSqlServer(builder.Configuration.GetConnectionString("Default")));
builder.Services.AddOpenApi();

var app = builder.Build();
app.MapOpenApi();

var todos = app.MapGroup("/api/todos");          // shared prefix

todos.MapGet("/", async (TodoDb db) =>
    await db.Todos.AsNoTracking().ToListAsync());

todos.MapGet("/{id:int}", async Task<Results<Ok<Todo>, NotFound>> (int id, TodoDb db) =>
    await db.Todos.FindAsync(id) is { } todo
        ? TypedResults.Ok(todo)
        : TypedResults.NotFound());

todos.MapPost("/", async (CreateTodoDto dto, TodoDb db) =>
{
    var todo = new Todo { Title = dto.Title };
    db.Todos.Add(todo);
    await db.SaveChangesAsync();
    return TypedResults.Created($"/api/todos/{todo.Id}", todo);
});

todos.MapPut("/{id:int}", async (int id, UpdateTodoDto dto, TodoDb db) =>
{
    var todo = await db.Todos.FindAsync(id);
    if (todo is null) return Results.NotFound();
    todo.Title = dto.Title;
    todo.IsDone = dto.IsDone;
    await db.SaveChangesAsync();
    return Results.NoContent();
});

todos.MapDelete("/{id:int}", async (int id, TodoDb db) =>
    await db.Todos.Where(t => t.Id == id).ExecuteDeleteAsync() == 1
        ? Results.NoContent()
        : Results.NotFound());

app.Run();

public record CreateTodoDto(string Title);
public record UpdateTodoDto(string Title, bool IsDone);
```

## Parameter binding

Minimal APIs infer where each parameter comes from:

| Parameter | Bound from |
|---|---|
| Name matches a route segment (`{id}`) | Route |
| Simple type (`int`, `string`) not in the route | Query string (`?page=2`) |
| Complex type (a DTO) | JSON request body |
| Registered service (`TodoDb`, `ILogger<T>`) | Dependency injection |
| `HttpContext`, `HttpRequest`, `CancellationToken`, `ClaimsPrincipal` | Special types — provided automatically |

Be explicit when needed: `[FromRoute]`, `[FromQuery]`, `[FromHeader]`, `[FromBody]`, `[FromServices]`, `[FromForm]`, `[AsParameters]` (bind a whole object of parameters).

## Results and TypedResults

```csharp
Results.Ok(value)              // returns IResult
TypedResults.Ok(value)         // returns Ok<T> — the type is visible to OpenAPI and unit tests
TypedResults.Created(url, value)
TypedResults.NoContent()
TypedResults.NotFound()
TypedResults.BadRequest(error)
TypedResults.ValidationProblem(errors)
TypedResults.Problem("Something went wrong")
```

When one endpoint returns several result types, declare them with `Results<Ok<Todo>, NotFound>` so OpenAPI documents every response.

## Organising endpoints

Keep `Program.cs` small by moving endpoints into extension methods — one file per feature:

```csharp
// Features/Todos/TodoEndpoints.cs
public static class TodoEndpoints
{
    public static RouteGroupBuilder MapTodoEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/todos")
            .WithTags("Todos")
            .RequireAuthorization();

        group.MapGet("/", GetAll);
        group.MapGet("/{id:int}", GetById).WithName("GetTodo");
        return group;
    }

    static async Task<Ok<List<Todo>>> GetAll(TodoDb db) =>
        TypedResults.Ok(await db.Todos.ToListAsync());

    static async Task<Results<Ok<Todo>, NotFound>> GetById(int id, TodoDb db) =>
        await db.Todos.FindAsync(id) is { } t ? TypedResults.Ok(t) : TypedResults.NotFound();
}

// Program.cs
app.MapTodoEndpoints();
```

Named static methods (rather than big lambdas) are easier to read and **unit test**.

## Endpoint metadata and filters

```csharp
app.MapPost("/api/orders", CreateOrder)
   .WithName("CreateOrder")
   .WithSummary("Places a new order")
   .Produces<OrderDto>(StatusCodes.Status201Created)
   .RequireAuthorization("CanOrder")
   .RequireRateLimiting("fixed")
   .CacheOutput()
   .AddEndpointFilter<ValidationFilter<CreateOrderDto>>();   // runs before/after the handler
```

An **endpoint filter** is the minimal-API version of an MVC action filter:

```csharp
public class ValidationFilter<T>(IValidator<T> validator) : IEndpointFilter
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext ctx, EndpointFilterDelegate next)
    {
        var dto = ctx.Arguments.OfType<T>().First();
        var result = await validator.ValidateAsync(dto);
        return result.IsValid ? await next(ctx) : TypedResults.ValidationProblem(result.ToDictionary());
    }
}
```

## Minimal APIs vs controllers

| | Minimal APIs | Controller APIs |
|---|---|---|
| Code style | Lambdas / static methods | Classes + attributes |
| Ceremony | Low | More |
| Grouping | `MapGroup` + extension methods | One controller per resource |
| Cross-cutting logic | Endpoint filters, middleware | Action filters, middleware |
| Model validation | Built in from .NET 10; FluentValidation or filters before that | Automatic with `[ApiController]` |
| Performance | Slightly faster startup and requests | Very fast too |
| Good for | New APIs, microservices, vertical slices | Large existing codebases, teams used to MVC |

Both are fully supported — pick one style per app for consistency.

## Quick recap

- `app.MapGet/MapPost/MapPut/MapDelete` with lambdas or named methods.
- Parameters bind from route, query, body and DI automatically.
- `MapGroup` for prefixes and shared settings; extension methods per feature.
- `TypedResults` + `Results<A, B>` for documented, testable responses.
- Endpoint filters replace action filters.
