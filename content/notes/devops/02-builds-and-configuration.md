# Builds & Configuration

> **Remember:** A **build** turns source code into a deployable **artefact**. Build **once**, then deploy the same artefact to every environment, changing only the **configuration**, which comes from **environment variables**. **Secrets** never go in code or git: use a `.env` file locally and your host's secret store everywhere else.

## What a build does

| Stack | Build command | Artefact |
|---|---|---|
| Vue / React / Vite | `npm run build` | a `dist/` folder of static HTML, CSS and JavaScript |
| Node.js API | often none (or `tsc` for TypeScript) | the source plus `node_modules`, often in a container |
| Python | none, or `pip wheel` / `uv build` for packages | the source plus installed dependencies, often in a container |
| .NET | `dotnet publish -c Release` | a folder of compiled `.dll` files (or a single executable) |
| Swift (server) | `swift build -c release` | a compiled executable |
| Any, containerised | `docker build` | a container image |

A production build usually **minifies** code (shorter names, no spaces), **bundles** many files into a few, removes debugging extras, and turns on optimisations. It's tuned for users, not for reading.

## Build once, deploy many times

```text
commit → build → artefact v1.4.2 → deploy to staging → checks pass → deploy the SAME artefact to production
```

If you rebuild for production, you're shipping something you never tested. Tag each artefact with a version or the commit hash so you always know exactly what's running.

## Configuration comes from the environment

Anything that **differs between environments** belongs in configuration, not code:

| Configuration | Example |
|---|---|
| addresses of other services | `DATABASE_URL`, `PAYMENTS_API_URL` |
| secrets | `STRIPE_SECRET_KEY`, `JWT_SIGNING_KEY` |
| feature switches | `ENABLE_NEW_CHECKOUT=true` |
| environment name / mode | `NODE_ENV=production`, `ASPNETCORE_ENVIRONMENT=Production` |
| tuning | `LOG_LEVEL=info`, `PORT=8080` |

The common approach (from the "Twelve-Factor App" guidelines) is to read these from **environment variables**, so the same artefact runs anywhere. See [Environment Variables & PATH](/notes/command-line/environment-variables-and-path) for how to read them in each language.

> **Gotcha:** In front-end builds, "environment variables" such as Vite's `VITE_API_URL` are baked into the JavaScript **at build time**, and anyone can read them in the browser. Never put a secret in front-end configuration.

## Secrets

| Where | How secrets are stored |
|---|---|
| Your machine | a `.env` file, listed in `.gitignore`; commit a `.env.example` with names only |
| CI | the CI provider's encrypted secrets (e.g. GitHub Actions **Secrets**) |
| Hosting | the platform's environment-variable settings, or a secret manager (AWS Secrets Manager, Azure Key Vault, Doppler) |

If a secret is ever committed or leaked, **rotate it** (create a new one and revoke the old one) straight away. Deleting the commit isn't enough: it's still in the history and in anyone's copy.

## Reproducible builds

A build should give the same result on any machine, today or in six months:

- **Commit the lock file** (`package-lock.json`, `poetry.lock`, `Package.resolved`) and install from it exactly (`npm ci` rather than `npm install` in CI).
- **Pin the runtime version** (`"engines"` in `package.json`, `.nvmrc`, `global.json` for .NET, the base image tag in a Dockerfile).
- **Build in CI**, not on someone's laptop, so the environment is clean and known.

## Quick recap

- Build once into an artefact; deploy the same artefact everywhere.
- Configuration (addresses, secrets, switches) comes from environment variables.
- Secrets live in `.env` locally (ignored by git) and in secret stores elsewhere; rotate any that leak.
- Front-end "env vars" are public; lock files and pinned versions make builds reproducible.
