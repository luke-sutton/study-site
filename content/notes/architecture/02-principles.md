# Design Principles (SOLID & friends)

> **Remember:** Good design makes code **easy to change**. Most principles boil down to: keep things focused, depend on abstractions, and don't couple what doesn't need coupling.

## SOLID

### S — Single Responsibility Principle
A class should have **one reason to change**.

```csharp
// ❌ Does validation, persistence AND emailing
class UserService { void Register(...) { Validate(); Save(); SendEmail(); } }

// ✅ Each concern has its own class; UserService coordinates
class UserService(IUserValidator v, IUserRepository repo, IEmailSender email) { ... }
```

### O — Open/Closed Principle
Open for **extension**, closed for **modification**. Add new behaviour by adding code, not editing working code.

```csharp
interface IDiscount { decimal Apply(decimal price); }
class BlackFriday : IDiscount { ... }
class Student : IDiscount { ... }      // new discount = new class, no switch statement edits
```

### L — Liskov Substitution Principle
A subclass must be usable **anywhere its base class is** without breaking things.

Classic violation: `Square : Rectangle`. Setting a square's width also changes its height, surprising code that expects a rectangle.

### I — Interface Segregation Principle
Many small, focused interfaces beat one big one. Clients shouldn't depend on methods they don't use.

```csharp
// ❌ IWorker { Work(); Eat(); }   — robots don't eat
// ✅ IWorkable { Work(); }  IFeedable { Eat(); }
```

### D — Dependency Inversion Principle
High-level code should depend on **abstractions**, not concrete low-level details.

```csharp
// ❌ OrderService news up SqlOrderRepository
// ✅ OrderService depends on IOrderRepository; DI supplies the SQL version
```

> **Note:** **Dependency Inversion** is the principle. **Dependency Injection** is a technique for achieving it. **Inversion of Control** is the broader idea that a framework calls your code / supplies your dependencies.

## Other principles

| Principle | Meaning |
|---|---|
| **DRY** — Don't Repeat Yourself | Each piece of knowledge has one source of truth. (But don't force-merge code that's only *coincidentally* similar.) |
| **KISS** — Keep It Simple | The simplest working solution is usually best |
| **YAGNI** — You Aren't Gonna Need It | Don't build features for imagined futures |
| **Separation of Concerns** | Split code by responsibility (UI, logic, data) |
| **Composition over inheritance** | Build behaviour by combining objects rather than deep class hierarchies |
| **Law of Demeter** | Talk to friends, not strangers: avoid `a.GetB().GetC().DoThing()` |
| **Fail fast** | Detect and report problems as early as possible |
| **Principle of least astonishment** | Code should behave how people expect |

## Coupling and cohesion

- **Coupling** — how much modules depend on each other. Aim **low**.
- **Cohesion** — how related the things inside a module are. Aim **high**.

> **Tip:** "Low coupling, high cohesion" is the one-sentence summary of good modular design.

## Code smells

| Smell | Hint |
|---|---|
| God class | One class does everything |
| Long method | Hard to read/test — extract methods |
| Feature envy | A method uses another class's data more than its own |
| Shotgun surgery | One change needs edits in many places |
| Primitive obsession | Using `string` for emails, money, IDs — make value objects |
| Long parameter list | Group into an object |
| Magic numbers | Use named constants |

## Testing pyramid

```text
        /\        E2E / UI tests — few, slow, brittle
       /  \
      /----\      Integration tests — some
     /      \
    /--------\    Unit tests — many, fast, isolated
```

- **TDD**: write a failing test (**red**) → make it pass (**green**) → **refactor**.
- **Test doubles**: *stub* returns canned data, *mock* verifies interactions, *fake* is a working lightweight implementation (in-memory repo), *spy* records calls.

## Quick recap

- SOLID: Single responsibility, Open/closed, Liskov, Interface segregation, Dependency inversion.
- DRY, KISS, YAGNI, composition over inheritance.
- Low coupling, high cohesion.
- Lots of unit tests, fewer integration tests, few E2E tests.
