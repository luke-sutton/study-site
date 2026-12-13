# Middleware

> **Remember:** **Middleware** is the chain every request passes through, in the order you add it in `Program.cs`: work **before** `next`, the rest of the pipeline, work **after**. Not calling `next` **short-circuits** the request. The exception handler goes **first**, `UseAuthentication()` before `UseAuthorization()`. **Filters** do the same job inside MVC, around controller actions only, and can see the action, its parameters and `ModelState`.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Run a few lines for every request | `app.Use(async (context, next) => { …; await next(context); … })` |
| Write proper middleware | A class with `InvokeAsync(HttpContext context)` + `app.UseMiddleware<T>()` |
| Add a security header to every page | Set `context.Response.Headers[…]` before `next` |
| Stop a request early | Write the response and **don't** call `next` |
| Only for some paths | `app.UseWhen(ctx => ctx.Request.Path.StartsWithSegments("/admin"), b => …)` |
| Run code around controller actions | An action filter (`IAsyncActionFilter`) |
| …for every action | `AddControllersWithViews(o => o.Filters.Add<LogActionTimeFilter>())` |
| …for one controller or action | `[ServiceFilter<LogActionTimeFilter>]` (+ register the filter), or a filter attribute |
| Get the order right | Exception handler → HSTS → HTTPS → routing → authentication → authorisation → static assets → routes |
| Use a scoped service in middleware | An extra `InvokeAsync` parameter, not the constructor |

## Run code for every request

**`app.Use`** adds a step. Code before `await next(context)` runs on the way in; code after runs on the way out:

```csharp
// Program.cs, after builder.Build()
app.Use(async (context, next) =>
{
    context.Response.Headers["X-Frame-Options"] = "DENY";   // before: add a security header
    await next(context);                                    // the rest of the pipeline
    // after: the response is on its way back
});
```

## Write a middleware class

A class is easier to test and can use DI:

```csharp
// Middleware/RequestTimingMiddleware.cs
using System.Diagnostics;

public class RequestTimingMiddleware(RequestDelegate next, ILogger<RequestTimingMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext context)
    {
        var timer = Stopwatch.StartNew();
        await next(context);                           // the rest of the pipeline
        logger.LogInformation("{Method} {Path} took {Ms} ms",
            context.Request.Method, context.Request.Path, timer.ElapsedMilliseconds);
    }
}

// Program.cs
app.UseMiddleware<RequestTimingMiddleware>();
```

Middleware is created **once** (like a singleton). To use a scoped service such as `AppDbContext`, add it as an extra `InvokeAsync` parameter:

```csharp
public async Task InvokeAsync(HttpContext context, AppDbContext db)   // resolved per request
```

## Put middleware in the right order

The order you add middleware is the order it runs. The MVC template's order, with where extra pieces go:

```csharp
var app = builder.Build();

if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Home/Error");  // 1. catches exceptions from everything after it
    app.UseHsts();
}
app.UseHttpsRedirection();                   // 2. http:// → https://
app.UseRouting();                            // 3. works out which controller action matches

app.UseAuthentication();                     // 4. who is the user? (reads the sign-in cookie)
app.UseAuthorization();                      // 5. are they allowed? ([Authorize])
app.UseMiddleware<RequestTimingMiddleware>();// your own middleware

app.MapStaticAssets();                       // CSS, JS and images from wwwroot/
app.MapControllerRoute(name: "default", pattern: "{controller=Home}/{action=Index}/{id?}")
    .WithStaticAssets();
app.Run();
```

> **Warning:** `UseAuthentication()` must come **before** `UseAuthorization()`, or the user isn't known yet when `[Authorize]` is checked. And the exception handler goes **first**: middleware only catches exceptions from what runs **after** it.

## Stop a request early

A middleware that writes the response and **doesn't** call `next` **short-circuits**: nothing after it runs.

```csharp
app.Use(async (context, next) =>
{
    if (app.Configuration.GetValue<bool>("MaintenanceMode"))
    {
        context.Response.StatusCode = StatusCodes.Status503ServiceUnavailable;
        await context.Response.WriteAsync("Back soon.");
        return;                                     // no next: the request stops here
    }
    await next(context);
});
```

That's also how the static files middleware returns `site.css` without ever reaching a controller.

## Run middleware only for some paths

```csharp
app.UseWhen(
    context => context.Request.Path.StartsWithSegments("/admin"),
    admin => admin.UseMiddleware<AuditMiddleware>());
```

`UseWhen` branches for matching requests, then rejoins the main pipeline.

## Run code around some actions

**Filters** run inside MVC, around a controller action. They know which controller and action is running, and can see the parameters, `ModelState` and the result. `[Authorize]` and `[ValidateAntiForgeryToken]` are built-in filters.

```csharp
// Filters/LogActionTimeFilter.cs
using System.Diagnostics;
using Microsoft.AspNetCore.Mvc.Filters;

public class LogActionTimeFilter(ILogger<LogActionTimeFilter> logger) : IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        var timer = Stopwatch.StartNew();
        await next();                                  // runs the action
        logger.LogInformation("{Action} took {Ms} ms",
            context.ActionDescriptor.DisplayName, timer.ElapsedMilliseconds);
    }
}
```

```csharp
// Program.cs: for every action
builder.Services.AddControllersWithViews(options => options.Filters.Add<LogActionTimeFilter>());

// Or for one controller or action
builder.Services.AddScoped<LogActionTimeFilter>();
[ServiceFilter<LogActionTimeFilter>]
public class ReportsController : Controller { … }
```

A simple filter can be an **attribute** you put on actions:

```csharp
// Filters/RequireAjaxAttribute.cs
public class RequireAjaxAttribute : ActionFilterAttribute
{
    public override void OnActionExecuting(ActionExecutingContext context)
    {
        if (context.HttpContext.Request.Headers.XRequestedWith != "XMLHttpRequest")
            context.Result = new BadRequestResult();   // setting Result stops the action running
    }
}

// [RequireAjax] public IActionResult Rows(int page) => …
```

## How it works

```text
Request ─▶ [Exception handler] ─▶ [HTTPS redirect] ─▶ [Routing] ─▶ [Authentication] ─▶ [Authorization] ─▶ [MVC: filters, controller, view]
Response ◀────────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

With two `Use` calls, the first is **outermost**:

```csharp
app.Use(async (context, next) => { Console.Write("A1 "); await next(context); Console.Write("A2 "); });
app.Use(async (context, next) => { Console.Write("B1 "); await next(context); Console.Write("B2 "); });

// One request prints: A1 B1 (controller runs) B2 A2
```

| Method | Does |
|---|---|
| `app.Use(...)` | Adds middleware that can call `next` (pass the request on) |
| `app.UseMiddleware<T>()` | Adds a middleware class |
| `app.Run(...)` | Adds **terminal** middleware: it never calls `next` |
| `app.UseWhen(condition, ...)` | Runs some middleware only for matching requests |

### The filter pipeline

```text
Authorization filters → Resource filters → Action filters → (action runs) → Exception filters → Result filters → (view renders)
```

| Use middleware for… | Use a filter for… |
|---|---|
| Everything, including static files and non-MVC requests | Only controller actions |
| Security headers, request logging, exception handling | Checks that need the action, its parameters or `ModelState` |

## Quick recap

- Middleware runs in the order added: before `next`, the rest of the pipeline, after `next`. Not calling `next` short-circuits.
- `app.Use` for a few lines; a class with `InvokeAsync` + `UseMiddleware<T>()` for more; scoped services as `InvokeAsync` parameters.
- Order: exception handler (+ HSTS) → HTTPS → routing → authentication → authorisation → static assets → routes.
- Filters wrap controller actions: `IAsyncActionFilter` or `ActionFilterAttribute`; register globally with `options.Filters.Add`, or per controller with `[ServiceFilter<T>]`.
