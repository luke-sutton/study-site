# Application Architecture Styles

> **Remember:** Architecture is about **where dependencies point**. In Clean/Onion/Hexagonal architecture, everything points **inwards** towards the business logic.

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

## Monolith vs microservices

| | Monolith | Microservices |
|---|---|---|
| Deploy | One unit | Many independent services |
| Data | One shared database | **Database per service** |
| Scaling | Scale the whole app | Scale services independently |
| Complexity | Low operational complexity | High: networking, observability, distributed data |
| Team fit | Small/medium teams | Many teams owning separate services |
| Failure | One bug can take down everything | Partial failures — need resilience patterns |

A **modular monolith** — one deployable with strong internal module boundaries — is often the best starting point. You can split modules out later.

> **Tip:** "Don't start with microservices." Their costs are paid on day one; their benefits only appear at scale.

## Communication between services

| Style | Examples | Trade-off |
|---|---|---|
| **Synchronous** | REST, gRPC | Simple, but caller waits and is coupled to availability |
| **Asynchronous** messaging | RabbitMQ, Azure Service Bus, Kafka | Decoupled and resilient, but eventually consistent and harder to debug |

- **Queue** (point-to-point): each message processed by one consumer.
- **Pub/sub** (topics): each subscriber gets a copy.
- **Event-driven architecture**: services publish events; others react.

## Microservice patterns

| Pattern | Purpose |
|---|---|
| **API Gateway** | Single entry point: routing, auth, rate limiting (e.g. YARP) |
| **Backend for Frontend (BFF)** | A gateway tailored to each client (web, mobile) |
| **Service discovery** | Find service instances dynamically |
| **Circuit breaker** | Stop calling a failing service for a while (e.g. Polly) |
| **Retry with backoff** | Retry transient failures with increasing delays |
| **Saga** | Manage a business transaction across services with compensating actions |
| **Outbox** | Save the event in the same DB transaction as the data, then publish reliably |
| **Strangler fig** | Gradually replace a legacy system piece by piece |

## Quick recap

- Layered is simple; Clean/Onion/Hexagonal keeps the domain at the centre.
- Vertical slices organise by feature.
- DDD: bounded contexts, entities vs value objects, aggregates.
- Start with a (modular) monolith; microservices bring operational cost.
- Circuit breaker, retries, saga, outbox for distributed reliability.
