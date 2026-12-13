# Getting Started with Deployment & DevOps

> **Remember:** **Deployment** is getting your code from your machine to somewhere users can reach it. **DevOps** is the set of habits and tools that make that fast and safe: **automated builds and tests (CI)**, **automated releases (CD)**, **configuration kept out of code**, and **monitoring** so you know when something breaks.

## From your laptop to users

"It works on my machine" isn't the end of the job. To put an app in front of users, you need to:

1. **Build** it: turn source code into something runnable (bundled JavaScript, a compiled .NET app, a container image).
2. **Configure** it: give it the right settings and secrets for where it's running.
3. **Host** it: run it on a server or service that's always on and reachable.
4. **Release** it safely: ideally automatically, with a way back if it goes wrong.
5. **Watch** it: logs, metrics and alerts tell you when users hit problems.

## Environments

Most teams run the same code in several **environments**, each with its own configuration:

| Environment | Who uses it | Purpose |
|---|---|---|
| **Development** (local) | you | writing and trying code; fake or local data |
| **Test / CI** | automated pipelines | running the test suite on every change |
| **Staging** | the team, testers | a copy of production for final checks before release |
| **Production** | real users | the live app; real data; changes made carefully |

The code is the **same** everywhere; only the configuration changes (database address, API keys, debug mode). See [Builds & Configuration](/notes/devops/builds-and-configuration).

## What "DevOps" means

DevOps started as the idea that the people who **develop** software and the people who **operate** it should work together, rather than "throwing code over the wall". In practice it means:

- **Automate** everything repeatable: builds, tests, deployments, infrastructure.
- **Release small changes often**, because small changes are easier to check and to undo.
- **Measure** what happens in production, and learn from failures without blame.
- **You build it, you run it**: developers care about how their code behaves live.

## Key terms

| Term | Means |
|---|---|
| **Build artefact** | the output of a build that gets deployed: a `dist/` folder, a `.dll`, a container image |
| **CI** (continuous integration) | every push is automatically built and tested |
| **CD** (continuous delivery / deployment) | every passing change is ready to release (delivery) or released automatically (deployment) |
| **Pipeline** | the automated sequence of steps: install, test, build, deploy |
| **Container** | an app packaged with everything it needs to run, so it runs the same everywhere |
| **Infrastructure as code** | servers, databases and networks described in files and created by tools |
| **Rollback** | going back to the previous working version |

## What's in this topic

| Page | What you'll learn |
|---|---|
| [Builds & Configuration](/notes/devops/builds-and-configuration) | Build artefacts, environment variables and secrets |
| [Hosting Options](/notes/devops/hosting-options) | Static hosting, platforms, containers, serverless, servers; domains and HTTPS; scaling and infrastructure as code |
| [Docker & Containers](/notes/devops/docker-and-containers) | Images, containers, Dockerfiles, registries, health checks and Compose |
| [CI/CD Pipelines](/notes/devops/ci-cd-pipelines) | Automating tests and deployments with GitHub Actions: triggers, jobs, artifacts and matrices |
| [Monitoring & Rollbacks](/notes/devops/monitoring-and-rollbacks) | Logs, metrics, alerts, health checks and safe releases |
| [Backups & Disaster Recovery](/notes/devops/backups-and-disaster-recovery) | RPO and RTO, backup types, testing restores and recovery plans |

Framework-specific details are in [Vue deployment](/notes/vue/deployment-and-devops) and [.NET deployment](/notes/dotnet-api/deployment-and-devops).

## Quick recap

- Deploying = build, configure, host, release, watch.
- Same code in every environment; different configuration.
- DevOps = automation, small frequent releases, measuring production, shared ownership.
