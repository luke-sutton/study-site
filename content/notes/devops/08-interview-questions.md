# Interview Questions

> **Remember:** Show you think about the **whole journey**: reproducible builds, configuration and secrets kept out of code, automated tests and deployments, and knowing how to spot and undo a bad release.

## Basics

### What does DevOps mean?
A culture and set of practices where development and operations work together: automate builds, tests and releases; ship small changes often; monitor production; and learn from failures. → [Getting Started](/notes/devops/getting-started)

### What are development, staging and production environments?
Development is your machine; staging is a production-like copy for final checks; production is what real users use. The code is the same; the configuration differs.

### What's the difference between continuous integration, delivery and deployment?
**CI:** every push is automatically built and tested. **Continuous delivery:** every passing change is ready to release at the press of a button. **Continuous deployment:** every passing change is released automatically. → [CI/CD Pipelines](/notes/devops/ci-cd-pipelines)

### What would you put in a CI pipeline?
Install from the lock file, lint and format checks, unit and integration tests, a build, security checks on dependencies, then deploy (from `main`, after tests pass) and a quick smoke test.

## Configuration

### How should an app get its configuration?
From environment variables (or a configuration service), so the **same build** runs in every environment. Things like database URLs, API keys and feature switches never get hard-coded. → [Builds & Configuration](/notes/devops/builds-and-configuration)

### How do you handle secrets?
Never in code or git. Use an ignored `.env` file locally, the CI provider's encrypted secrets, and the host's secret store or a secret manager in production. If one leaks, rotate it immediately.

### Why "build once, deploy many times"?
So production runs the exact artefact that was tested in staging. Rebuilding for each environment risks shipping something different from what you tested.

## Containers and hosting

### What's the difference between an image and a container?
An **image** is a read-only package of an app and its environment, built from a Dockerfile. A **container** is a running instance of an image. → [Docker & Containers](/notes/devops/docker-and-containers)

### Why use containers?
The app runs the same everywhere because it carries its runtime and dependencies with it. They start fast, are lighter than VMs, and the same image moves from CI to production.

### Why copy `package.json` and install before copying the rest of the code in a Dockerfile?
Docker caches each layer. If only your code changed, the install layer is reused, so rebuilds are much faster.

### How would you host a Vue front end with a .NET API and a PostgreSQL database?
Static hosting (Netlify, Vercel) for the front end with an `index.html` fallback; a PaaS or container platform for the API; a managed PostgreSQL service; configuration and secrets in the platforms' settings; and a CI pipeline deploying each part. → [Hosting Options](/notes/devops/hosting-options)

## Production

### How do you know your app is healthy in production?
Logs, metrics (error rate, response times, resource use), traces, an error tracker, a `/health` endpoint, and alerts on symptoms users would feel. → [Monitoring & Rollbacks](/notes/devops/monitoring-and-rollbacks)

### A release breaks production. What do you do?
Stop the harm first: roll back to the previous artefact or switch off the feature flag. Communicate, find the cause with logs and metrics, then hold a blameless post-mortem and add a test or alert so it can't happen again.

### What are blue-green and canary deployments?
**Blue-green:** run the new version alongside the old and switch all traffic at once (and back if needed). **Canary:** send a small share of traffic to the new version first and watch the metrics before rolling it out fully.

### What is a feature flag?
A setting that turns a feature on or off without redeploying, so you can ship code early, release it gradually, and switch it off instantly if it causes problems.

### What are RPO and RTO, and how do they shape backups?
**RPO** is how much data you can afford to lose; **RTO** is how long you can be down. A nightly backup can't meet a 15-minute RPO, so you'd need point-in-time restore. Whatever the plan, test restores regularly and time them against the RTO. → [Backups & Disaster Recovery](/notes/devops/backups-and-disaster-recovery)

## Quick recap

- CI tests every change; CD makes releasing routine.
- Configuration from the environment; secrets in secret stores; build once.
- Images vs containers; layer caching; managed hosting.
- Monitor what users feel; roll back first, investigate second.
