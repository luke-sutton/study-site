# Monitoring & Rollbacks

> **Remember:** Once an app is live, you need to know when it breaks **before** users tell you. Collect **logs**, **metrics** and **error reports**, set **alerts** on the things that matter, and expose a **health check**. Release in ways you can undo: keep the previous version ready to **roll back**, and use **feature flags**, **blue-green** or **canary** releases for risky changes.

## The three things to watch

| Signal | Answers | Examples |
|---|---|---|
| **Logs** | what happened, in detail? | "Payment failed for order 1234: card declined" |
| **Metrics** | how much, how fast, how often? | requests per second, error rate, response time, CPU, memory |
| **Traces** | where did the time go in one request? | API 40 ms → database 300 ms → payment API 1.2 s |

Together these are called **observability**. On top of them, an **error tracker** (Sentry, for example) groups crashes and shows the stack trace, the user's browser and what they did just before.

## Writing useful logs

Logs are only useful if you can search them when something breaks:

- **Use log levels**: `Debug` (detail for developers, usually off in production), `Information` (normal events: "order 1234 placed"), `Warning` (unexpected but handled), `Error` (something failed), `Critical` (the app can't carry on). Production usually records `Information` and above.
- **Log structured data**, such as JSON with named fields (`orderId`, `userId`, `durationMs`), so a log service can filter and count them.
- **Add a request or correlation ID** to every log line for one request, so you can follow it across services.
- **Never log secrets or personal data** (passwords, tokens, card numbers).
- **Send logs to one place** (a log service or your platform's log viewer), because containers and servers come and go.

## What to alert on

Alert on **symptoms users feel**, not on every small blip:

| Alert when… | Because |
|---|---|
| the error rate rises (e.g. over 1% of requests failing) | users are seeing failures |
| responses get slow (e.g. 95% of requests take over 1 second) | users are waiting |
| the health check fails | the app is down |
| a disk or database is nearly full | it's about to fail |

Too many alerts and people start ignoring them ("alert fatigue"). Each alert should need someone to **do** something.

## Health checks

A **health check** is a simple endpoint, such as `GET /health`, that returns `200 OK` when the app is working (and can reach its database). Hosting platforms and load balancers call it regularly: if it fails, they stop sending traffic to that copy of the app and restart it, and your monitoring raises an alert.

## Releasing safely

| Technique | How it works | Benefit |
|---|---|---|
| **Rollback** | redeploy the previous artefact (an earlier deploy on Netlify, the previous image tag for containers) | quick undo; possible because each release is a versioned artefact |
| **Blue-green deployment** | run the new version (green) next to the old (blue), then switch traffic over | instant switch, instant switch back |
| **Canary release** | send a small share of users (say 5%) to the new version first, and watch the metrics | problems affect few users |
| **Feature flags** | ship code switched off; turn it on (for some or all users) with a setting | release is separate from deploy; turn a feature off without redeploying |

> **Warning:** Database changes are the hardest part to roll back. Make them **backwards-compatible**: add the new column, deploy code that uses it, and only remove the old column in a later release, so the previous version of the app still works if you need to roll back.

## When something goes wrong

1. **Stop the harm first:** roll back, or turn off the feature flag. Investigate afterwards.
2. **Communicate:** tell the team (and users, via a status page) what's happening.
3. **Find the cause** using logs, metrics and the list of recent changes.
4. **Write a blameless post-mortem:** what happened, why, and what will stop it happening again (a test, an alert, a safer process). Focus on the system, not on who made the mistake.

## Quick recap

- Logs (what happened), metrics (how much, how fast), traces (where the time went), plus an error tracker.
- Logs: levels, structured fields, a request ID, no secrets, all in one place.
- Alert on what users feel: errors, slowness, downtime.
- Health check endpoints let platforms restart broken instances.
- Roll back, blue-green, canary and feature flags make releases safe; keep database changes backwards-compatible.
