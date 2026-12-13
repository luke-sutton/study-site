# Distributed Systems

> **Remember:** In a distributed system **the network is unreliable** and **you can't have everything**. During a network partition you choose consistency or availability (CAP). Design for failure with timeouts, retries, idempotency and circuit breakers, and make the system observable with logs, metrics and traces.

## CAP theorem

During a **network partition**, a distributed data store must choose between:

- **Consistency** — every read sees the latest write (or errors).
- **Availability** — every request gets a response (maybe stale).

(**P**artition tolerance isn't optional in real networks.) So systems are roughly **CP** or **AP**.

**PACELC** extends this: *else* (no partition), choose between **latency** and **consistency**.

## Consistency models

- **Strong consistency** — reads always see the latest write.
- **Eventual consistency** — replicas converge over time; reads may be stale briefly.
- **ACID** (relational transactions) vs **BASE** (Basically Available, Soft state, Eventually consistent — many NoSQL systems).

## SQL vs NoSQL

| Type | Examples | Good for |
|---|---|---|
| Relational | SQL Server, PostgreSQL | Structured data, joins, transactions |
| Document | MongoDB, Cosmos DB | Flexible JSON documents |
| Key-value | Redis, DynamoDB | Caching, sessions, simple lookups |
| Wide-column | Cassandra | Huge write volumes, time series |
| Graph | Neo4j | Relationships (social networks, recommendations) |

## Reliability

- **Idempotency** — safe retries. Use **idempotency keys** for payments/orders.
- **Timeouts** on every network call.
- **Retries with exponential backoff + jitter**.
- **Circuit breakers** and **bulkheads** (isolate resources so one failure doesn't sink everything).
- **Graceful degradation** — show cached/partial content when a dependency is down.
- **Rate limiting** — token bucket / sliding window.

### Availability across a chain of services

When a request has to pass through several services **synchronously**, it only succeeds if **all** of them are up, so their availabilities **multiply**. Three services at 99.9% each give 0.999 × 0.999 × 0.999 ≈ **99.7%**: roughly three times the downtime of any one of them (about 26 hours a year instead of 9). The longer the chain, the worse it gets.

To keep availability up, keep synchronous chains short, use messages for work that can happen later (see [Communication between services](/notes/architecture/monoliths-and-microservices#communication-between-services)), and degrade gracefully when a non-essential service is down.

## Observability

The three pillars:

1. **Logs** — what happened (structured, with correlation IDs).
2. **Metrics** — numbers over time (requests/sec, error rate, latency p95/p99).
3. **Traces** — a request's path across services (OpenTelemetry).

SLI (indicator) → SLO (objective, e.g. 99.9% success) → SLA (contract with penalties).

## Deployment

- **CI/CD** — build, test and deploy automatically.
- **Blue-green** — two environments; switch traffic all at once.
- **Canary** — send a small % of traffic to the new version first.
- **Rolling** — replace instances gradually.
- **Feature flags** — deploy code dark, enable it later.
- **Containers** (Docker) package the app; **orchestrators** (Kubernetes) run and scale them.
- **12-factor app** — config in env vars, stateless processes, logs as streams, etc.

## Quick recap

- CAP: during a partition choose consistency or availability; PACELC adds latency vs consistency.
- Strong vs eventual consistency; ACID vs BASE.
- Pick SQL or NoSQL by data shape and access pattern.
- Timeouts, retries with backoff and jitter, circuit breakers, idempotency keys.
- Availability multiplies along a synchronous chain: 3 × 99.9% ≈ 99.7%.
- Logs, metrics, traces; SLIs → SLOs → SLAs.
- Blue-green, canary, rolling deploys and feature flags.
