# Design Patterns

> **Remember:** Patterns are **named solutions to common problems**. The "Gang of Four" grouped them into **Creational**, **Structural** and **Behavioural**.

## Creational — how objects get made

| Pattern | Idea | Example |
|---|---|---|
| **Singleton** | Exactly one instance | Config, logger (prefer DI singleton lifetime over static singletons) |
| **Factory Method** | Subclasses/method decide which class to create | `IPaymentFactory.Create("card")` |
| **Abstract Factory** | Create *families* of related objects | UI kit for Windows vs Mac |
| **Builder** | Build complex objects step by step | `new StringBuilder()`, `WebApplication.CreateBuilder()` |
| **Prototype** | Clone an existing object | `structuredClone`, record `with` |

```csharp
// Builder
var email = new EmailBuilder()
    .To("a@b.com")
    .Subject("Hi")
    .Body("...")
    .Build();
```

## Structural — how objects fit together

| Pattern | Idea | Example |
|---|---|---|
| **Adapter** | Make an incompatible interface fit the one you need | Wrap a 3rd-party SDK behind your `IStorage` |
| **Decorator** | Wrap an object to add behaviour without changing it | Add caching/logging around a repository |
| **Facade** | Simple interface over a complex subsystem | `OrderFacade.PlaceOrder()` hides 5 services |
| **Proxy** | Stand-in controlling access | Lazy loading, EF Core proxies, auth checks |
| **Composite** | Treat a group like a single item | File system folders/files, UI trees |

```csharp
// Decorator: add caching without touching the real repository
public class CachedProductRepo(IProductRepo inner, IMemoryCache cache) : IProductRepo
{
    public Task<Product?> Get(int id) =>
        cache.GetOrCreateAsync(id, _ => inner.Get(id));
}
```

## Behavioural — how objects communicate

| Pattern | Idea | Example |
|---|---|---|
| **Strategy** | Swap algorithms behind one interface | Shipping cost calculators, sort comparers |
| **Observer** | Subscribers are notified of changes | C# events, DOM events, Vue reactivity, RxJS |
| **Command** | Wrap a request as an object | Undo/redo, job queues, CQRS commands |
| **Mediator** | Objects talk via a central hub instead of directly | MediatR, chat room |
| **Template Method** | Base class defines the steps; subclasses fill some in | `abstract class Report { Generate() { Header(); Body(); Footer(); } }` |
| **Chain of Responsibility** | Pass a request along handlers until one handles it | ASP.NET Core middleware |
| **State** | Object changes behaviour when its state changes | Order: Pending → Paid → Shipped |
| **Iterator** | Walk a collection without exposing internals | `IEnumerable`, JS iterators |

```ts
// Strategy
interface ShippingStrategy { cost(weightKg: number): number }
const standard: ShippingStrategy = { cost: w => 5 + w * 0.5 }
const express: ShippingStrategy = { cost: w => 15 + w * 1.2 }
function checkout(s: ShippingStrategy, w: number) { return s.cost(w) }
```

## Enterprise / application patterns

| Pattern | Idea |
|---|---|
| **Repository** | Collection-like interface over data access (`GetById`, `Add`) |
| **Unit of Work** | Track changes and commit them in one transaction (`DbContext.SaveChanges`) |
| **Dependency Injection** | Supply dependencies from outside |
| **CQRS** | Separate models for **commands** (writes) and **queries** (reads) |
| **Event Sourcing** | Store a log of events; current state is derived by replaying them |
| **Specification** | Encapsulate business rules/queries as reusable objects |
| **Options / Result** | Return success/failure objects instead of throwing for expected errors |

> **Note:** EF Core's `DbContext` already *is* a Unit of Work and `DbSet` *is* a repository. Adding another repository layer on top is a team choice, not a requirement.

## Anti-patterns

- **Service Locator** — classes ask a global container for dependencies (hides dependencies; prefer constructor injection).
- **Anemic domain model** — entities with only data and all logic in services (fine for simple CRUD, painful for rich domains).
- **Golden hammer** — using one favourite tool for everything.
- **Big ball of mud** — no recognisable structure.

## Quick recap

- Creational (Singleton, Factory, Builder), Structural (Adapter, Decorator, Facade, Proxy), Behavioural (Strategy, Observer, Command, Mediator).
- Middleware = Chain of Responsibility; events = Observer; DbContext = Unit of Work.
- CQRS separates reads from writes.
