---
level: 4
time: 8+ weekends
stack: .NET, Vue, Docker, message queue, Redis, PostgreSQL, GitHub Actions, OpenTelemetry
summary: A production-style job board built as a few services communicating through events, with Docker, CI/CD and observability.
---
# Event-driven Job Board Platform

> **Remember:** This project is about **operating** software, not just writing it. Split only where there's a real boundary, communicate with **events**, make every handler **idempotent**, and make the system **observable** — logs, metrics and traces — before something goes wrong.

## Overview

A job board where companies post jobs and candidates apply. Behind the scenes it's split into a few services that communicate through a message broker. Everything runs locally with **Docker Compose** and deploys through a **CI/CD pipeline**.

```text
                ┌──────────────┐
  Vue SPA ────▶ │ API Gateway  │ (YARP: routing, auth, rate limiting)
                └──────┬───────┘
          ┌────────────┼──────────────┐
          ▼            ▼              ▼
     Jobs service  Applications   Search service
     (Postgres)    service        (Postgres full-text / Elasticsearch)
          │         (Postgres)         ▲
          └── JobPublished ──▶ [ Message broker ] ──▶ Notifications service (emails)
                    ApplicationSubmitted ──┘
```

**User stories**

- As a company, I can post a job; it becomes searchable within seconds.
- As a candidate, I can search jobs, apply with a CV, and track my applications.
- As a company, I'm notified when someone applies.
- As an operator, I can see request rates, errors and traces across services, and deploy safely.

## What you'll learn

- Service boundaries and communication — [Application Architecture](/notes/architecture/application-architecture)
- Reliability patterns: outbox, retries, idempotency — [Scalability & Distributed Systems](/notes/architecture/scalability-and-distributed-systems)
- Docker, CI/CD and observability — [Deployment & DevOps](/notes/dotnet/deployment-and-devops)
- Testing across services — [Testing](/notes/dotnet/testing)
- Git workflows for a team — [Remotes & Collaboration](/notes/git/remotes-and-collaboration)

## Core features

- [ ] 3–4 services, each with **its own database**
- [ ] API gateway (YARP) with JWT validation and rate limiting
- [ ] Events over a broker (RabbitMQ or Azure Service Bus; MassTransit is a helpful library)
- [ ] **Transactional outbox** for publishing events reliably
- [ ] Idempotent consumers (processed-message table)
- [ ] Search read model updated from events (eventual consistency)
- [ ] Docker Compose for the whole system; health checks
- [ ] CI/CD: build, test and publish images per service on every push; deploy from `main`
- [ ] OpenTelemetry tracing + metrics + structured logs, viewable in a dashboard (e.g. .NET Aspire dashboard, Jaeger/Grafana)

## Step-by-step plan

### Step 1 — Start as a modular monolith

Build the features in **one** app with clear modules (Jobs, Applications, Search, Notifications) and module boundaries enforced by folders/projects. Prove the domain works before adding networks.

### Step 2 — Define events as contracts

```csharp
public record JobPublished(Guid JobId, string Title, string Company, string Location, DateTimeOffset PublishedAt);
public record ApplicationSubmitted(Guid ApplicationId, Guid JobId, string CandidateEmail, DateTimeOffset SubmittedAt);
```

Events describe **facts that happened** (past tense). Version them carefully — other services depend on them.

### Step 3 — Split out services

Extract Search and Notifications first — they only **consume** events. Each service gets its own database and its own Dockerfile.

### Step 4 — Reliable publishing with an outbox

In the same database transaction that saves a job, insert the event into an `Outbox` table. A background worker publishes outbox rows to the broker and marks them sent. This avoids "saved but never published" and "published but not saved".

### Step 5 — Idempotent consumers

Brokers deliver **at least once**. Record each processed message ID and skip duplicates; design handlers so running twice has no extra effect.

### Step 6 — Gateway, auth and the front end

YARP routes `/api/jobs/**` and `/api/applications/**` to services; validate JWTs at the gateway and again in services for sensitive operations. The Vue SPA only talks to the gateway.

### Step 7 — Observability

Add OpenTelemetry to every service (ASP.NET Core, HttpClient, broker instrumentation) so one trace follows a request through the gateway, service, broker and consumer. Add `/health` endpoints and dashboards for error rate and latency.

### Step 8 — CI/CD and environments

GitHub Actions per service: build → test (with Testcontainers) → build image → push to a registry → deploy to a staging environment → manual approval → production. Use feature flags for risky changes.

## Tips & gotchas

> **Warning:** Microservices make everything harder — debugging, testing, data consistency, deployment. The goal here is to **learn** those trade-offs; in a real job, start with a modular monolith unless you have a strong reason not to.

> **Tip:** Draw the architecture and write down **which service owns which data** before writing code. Services never read each other's databases.

- Expect eventual consistency: a new job may take a second to appear in search — design the UI for it.
- Use correlation IDs in every log line.
- Keep a `docker compose up` command that starts everything — new contributors (and future you) will thank you.

## Stretch goals

- Run it on Kubernetes (or Azure Container Apps) with autoscaling.
- Saga for a multi-step flow (e.g. application → screening → interview scheduling).
- Chaos testing: stop a service and verify the rest degrades gracefully.
- Load testing with k6 and capacity planning.

## Show it off

- Write an **architecture decision record** (ADR) for each big choice and include a diagram in the README.
- Talking points: why the boundaries, outbox and idempotency, eventual consistency, tracing a request across services, your CI/CD pipeline.
