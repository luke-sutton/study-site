# Scalability

> **Remember:** Scale **up** (a bigger machine) until you can't, then **out** (more machines) behind a load balancer, which needs **stateless** app servers. Cache at every layer, then scale the database with indexes, read replicas and finally partitioning or sharding. **Measure first** to find the real bottleneck.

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

### Choosing a shard key

A good shard key spreads both the data **and the traffic** evenly. A bad one creates a **hot spot**: one shard does most of the work while the others sit idle.

| Shard key | What happens |
|---|---|
| Signup date or created time | All new rows (and most reads of recent data) go to the newest shard: a hot spot |
| Country | A few big countries overload their shards |
| Customer ID (or a hash of it) | Customers spread evenly, and one customer's data stays together |

Also pick a key that most queries include, so each query can go to a single shard instead of asking all of them.

## A typical scaling path

1. Measure: find the slow endpoint or query.
2. Fix the obvious: indexes, N+1 queries, missing caching headers.
3. Scale up the database and app servers.
4. Make app servers stateless and add more behind a load balancer.
5. Add a cache (Redis) and a CDN.
6. Add read replicas; move slow work to background queues.
7. Only then: partitioning, sharding or splitting services.

## Quick recap

- Vertical scaling is simple but limited; horizontal needs stateless apps.
- Load balancers spread traffic and remove unhealthy instances.
- Cache-aside with TTLs; invalidation and stampedes are the hard parts.
- Indexes first, then replicas, then partitioning and sharding.
- A shard key must spread writes evenly: sharding by date sends every new row to one hot shard.
