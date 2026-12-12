# Scalability & Distributed Systems

> **Remember:** In a distributed system, **the network is unreliable** and **you can't have everything** — every design is a set of trade-offs.

## Scaling

| | Vertical (scale up) | Horizontal (scale out) |
|---|---|---|
| How | Bigger machine (CPU, RAM) | More machines |
| Limits | Hardware ceiling, single point of failure | Practically unlimited |
| Requirement | None | App should be **stateless** (keep state in DB/cache) |

## Load balancing

Spreads requests across servers. Algorithms: **round robin**, **least connections**, **IP hash** (sticky), **weighted**.

Health checks remove unhealthy instances. Layer 4 (TCP) vs Layer 7 (HTTP — can route by path/header).

## Caching layers

```text
Browser cache → CDN → Reverse proxy → App cache (in-memory / Redis) → Database
```

| Strategy | How |
|---|---|
| **Cache-aside** (lazy loading) | App checks cache → on miss, load from DB and store. Most common |
| **Write-through** | Write to cache and DB together |
| **Write-behind** | Write to cache, flush to DB later (fast, risk of loss) |

**Invalidation** is the hard part: use TTLs, explicit eviction on writes, or versioned keys.

**Cache stampede**: many requests miss at once and hammer the DB — fix with locking/single-flight or staggered TTLs.

## Databases at scale

- **Read replicas** — copies for read traffic; writes go to the primary. Replicas may lag (eventual consistency).
- **Partitioning** — split a big table (e.g. by date) within one database.
- **Sharding** — split data across multiple databases by a **shard key** (e.g. customer ID).
- **Indexes** and **query tuning** usually come first — they're cheap.
- **Connection pooling** — reuse DB connections.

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

- Scale out with stateless apps + load balancers.
- Cache-aside with TTLs; watch for stampedes.
- Read replicas, then partitioning/sharding.
- CAP: during partitions choose consistency or availability.
- Timeouts, retries with backoff, circuit breakers, idempotency.
- Logs, metrics, traces.
