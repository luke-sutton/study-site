# Application Architecture

> **Remember:** Application architecture decides **how an app is split up and which way dependencies point**. Layered architecture is simple; in Clean/Onion/Hexagonal architecture everything points **inwards** towards the business logic; vertical slices organise by feature. DDD gives you the vocabulary for modelling the business.

## Layered (N-tier) architecture

```text
Presentation (UI / API controllers)
        ↓
Business Logic (services)
        ↓
Data Access (repositories, EF Core)
        ↓
Database
```

Simple and familiar. Risk: business logic ends up depending on the database layer.

## Clean / Onion / Hexagonal architecture

```text
        ┌───────────────────────────────┐
        │  Infrastructure & UI          │  EF Core, email, APIs, controllers
        │   ┌───────────────────────┐   │
        │   │  Application          │   │  use cases, interfaces (ports)
        │   │   ┌───────────────┐   │   │
        │   │   │   Domain      │   │   │  entities, value objects, rules
        │   │   └───────────────┘   │   │
        │   └───────────────────────┘   │
        └───────────────────────────────┘
        Dependencies point INWARDS only
```

- **Domain** has no dependencies on frameworks or databases.
- **Application** defines interfaces (e.g. `IOrderRepository`); **Infrastructure** implements them.
- **Hexagonal** calls these **ports** (interfaces) and **adapters** (implementations).

Benefits: testable business logic, swap databases/UI with less pain. Cost: more projects and indirection.

## Vertical slice architecture

Organise by **feature** instead of technical layer:

```text
Features/
  Orders/
    PlaceOrder.cs       (request, validator, handler, endpoint together)
    GetOrder.cs
  Products/
    ...
```

Each slice owns everything it needs. Changes to one feature touch one folder.

## Domain-Driven Design (DDD) — key terms

| Term | Meaning |
|---|---|
| **Ubiquitous language** | Shared vocabulary between devs and domain experts, used in code |
| **Bounded context** | A boundary where a model and its terms have one meaning ("Customer" in Sales vs Support) |
| **Entity** | Has an identity that persists over time (`Order #42`) |
| **Value object** | Defined only by its values, immutable (`Money`, `Address`) |
| **Aggregate** | A cluster of objects treated as one unit for changes; accessed via its **aggregate root** |
| **Domain event** | Something meaningful that happened (`OrderPlaced`) |
| **Repository** | Loads/saves aggregates |

## Which to choose?

| Situation | Good fit |
|---|---|
| Small app, CRUD screens, small team | Layered, or a few vertical slices |
| Rich business rules that must be tested in isolation | Clean / Hexagonal |
| Many independent features changing at different speeds | Vertical slices |
| Complex domain with experts to learn from | DDD concepts on top of any of the above |

## Quick recap

- Layered: UI → logic → data; simple but logic can end up depending on the database.
- Clean/Onion/Hexagonal: domain in the middle, interfaces (ports) implemented by infrastructure (adapters).
- Vertical slices: one folder per feature.
- DDD: ubiquitous language, bounded contexts, entities vs value objects, aggregates.
