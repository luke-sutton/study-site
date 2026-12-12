# Interview Questions

> **Remember:** Architecture answers are about **trade-offs**. State the options, when each fits, and what it costs. "It depends — here's on what" is a strong answer when you follow it with specifics.

### Explain SOLID.
**S**ingle responsibility (one reason to change), **O**pen/closed (extend without modifying), **L**iskov substitution (subtypes work anywhere their base does), **I**nterface segregation (small, focused interfaces), **D**ependency inversion (depend on abstractions). → [Principles](/notes/architecture/principles)

### What is dependency injection and why use it?
Supplying a class's dependencies from outside (usually via the constructor) instead of creating them inside. It reduces coupling and makes testing with mocks easy.

### Coupling vs cohesion?
Coupling is how much modules depend on each other (aim low); cohesion is how related things inside a module are (aim high).

### Name some design patterns you've used.
Strategy (swappable algorithms), Decorator (add behaviour by wrapping, e.g. caching), Adapter (wrap a third-party API), Observer (events), Factory, Repository and Unit of Work. Give a real example for each you mention. → [Design Patterns](/notes/architecture/design-patterns)

### Monolith vs microservices?
A monolith is simpler to build, test and deploy. Microservices allow independent deployment and scaling per team but add network failures, distributed data and operational complexity. A **modular monolith** is often the best start. → [Application Architecture](/notes/architecture/application-architecture)

### What is Clean / Onion architecture?
Layers with dependencies pointing **inwards** to the domain. The domain has no framework or database dependencies; infrastructure implements interfaces defined by the inner layers.

### What is CQRS?
Separating **commands** (writes) from **queries** (reads), often with different models — useful when reads and writes have very different needs.

### How do services communicate?
Synchronously (REST, gRPC) — simple but coupled to availability — or asynchronously via message queues/events — decoupled and resilient but eventually consistent.

### How do you scale a web application?
Make the app **stateless**, scale out behind a **load balancer**, add **caching** (CDN, Redis), use **read replicas**, then partition/shard data. Measure first to find the real bottleneck. → [Scalability & Distributed Systems](/notes/architecture/scalability-and-distributed-systems)

### What is the CAP theorem?
During a network partition, a distributed store must choose between **consistency** (always the latest data, or an error) and **availability** (always respond, maybe stale).

### How do you make distributed calls resilient?
Timeouts on every call, retries with exponential backoff and jitter, circuit breakers, idempotency keys, and graceful degradation.

### What is a saga?
A way to run a business transaction across services as a series of local transactions with **compensating actions** if a step fails.

### How would you design a URL shortener? (system design warm-up)
Clarify scale and requirements → API (`POST /urls`, `GET /:code`) → generate short codes (base62 of an ID or a hash) → store code → URL in a key-value store → cache hot codes → redirect with 301/302 → discuss analytics, expiry and rate limiting.

### How do you plan a new application?
Agree the problem, users and roles; write user stories with acceptance criteria; capture non-functional requirements (security, privacy, performance, availability, recovery); sketch the data; choose a simple shape such as a modular monolith; pick an MVP; build a walking skeleton through every layer and deploy it early; record big decisions in ADRs. → [Planning an Application](/notes/architecture/planning-an-application)

## Quick recap

- SOLID, DI, coupling/cohesion, patterns with real examples.
- Monolith vs microservices; clean architecture; CQRS; sync vs async communication.
- Scaling steps; CAP; resilience patterns; sagas; structure system design answers.
