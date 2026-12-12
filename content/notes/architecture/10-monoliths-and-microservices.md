# Monoliths & Microservices

> **Remember:** A **monolith** is one deployable app; **microservices** are many small services deployed independently, each with its own data. Start with a **modular monolith**: microservices' costs arrive on day one, their benefits only at scale. When services must talk, choose between **synchronous** calls and **asynchronous** messaging.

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

## The modular monolith

One app, but with strong internal boundaries:

```text
src/
  Bookings/      (its own folder, public interface, tables)
  Owners/
  Billing/
  Shared/
```

- Modules talk only through each other's **public interfaces**, never by reaching into tables.
- Each module could become a service later if it genuinely needs to scale or deploy on its own.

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

- Monolith: simple to build, test and deploy. Microservices: independent deploys and scaling, high operational cost.
- A modular monolith is the usual best start.
- Sync (REST, gRPC) is simple but couples availability; async messaging decouples but is eventually consistent.
- API gateway, circuit breaker, retries, saga, outbox and strangler fig solve distributed problems.
