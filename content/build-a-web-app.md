# Building a Complete Web App

> **Remember:** A production-ready app is much more than its features. It needs a plan, a repository with checks, a **walking skeleton** deployed from day one, configuration and secrets, a well-designed database, validation, error handling, authentication and authorisation, logging and monitoring, tests at every level, security hardening, performance work, privacy rules, backups, safe releases and documentation. Add them **in roughly this order**, and keep each one working as you go.

This page doesn't describe one particular app. It's the **order of work** for any serious web app (a booking system, an online shop, an internal business tool), with a checklist for each stage and links to the notes that explain how.

## The stages at a glance

| # | Stage | Why at this point |
|---|---|---|
| 1 | [Plan the app](#1-plan-the-app) | Cheapest place to fix a misunderstanding |
| 2 | [Set up the repository](#2-set-up-the-repository-and-conventions) | Every later change goes through it |
| 3 | [Create the app](#3-create-the-app-front-end-andor-back-end) | Choose the shape, then build a walking skeleton |
| 4 | [Automate builds and tests](#4-automate-builds-and-tests-from-day-one) | Catches breakage from the first commit |
| 5 | [Configuration and secrets](#5-configuration-environments-and-secrets) | Needed before anything talks to a database |
| 6 | [Design the database](#6-design-the-database) | Data is the hardest thing to change later |
| 7 | [Build the API or server side](#7-build-the-api-or-server-side) | The core features |
| 8 | [Validate every input](#8-validate-every-input) | Bad data is expensive once stored |
| 9 | [Handle errors consistently](#9-handle-errors-consistently) | Users and developers need clear failures |
| 10 | [Authentication and authorisation](#10-add-authentication-and-authorisation) | Before real data or real users arrive |
| 11 | [Build the front end](#11-build-the-front-end) | Now there's a secure API to call |
| 12 | [Logging, monitoring and health checks](#12-logging-monitoring-and-health-checks) | You can't fix what you can't see |
| 13 | [Fill in the tests](#13-fill-in-the-tests) | Confidence to change and release |
| 14 | [Harden security](#14-harden-security) | Close the gaps attackers look for first |
| 15 | [Performance and scale](#15-performance-and-scale) | Measure first, then optimise |
| 16 | [Background work, files and email](#16-background-work-files-and-email) | Most real apps need them |
| 17 | [Privacy and data protection](#17-privacy-and-data-protection) | A legal requirement for personal data |
| 18 | [Containerise and deploy](#18-containerise-and-deploy) | Repeatable environments |
| 19 | [Backups and disaster recovery](#19-backups-and-disaster-recovery) | Before real data is at stake |
| 20 | [Release safely and operate](#20-release-safely-and-operate) | Life after launch |
| 21 | [Document and maintain](#21-document-and-maintain) | So the next person can carry on |

> **Note:** The order is a guide, not a waterfall. Some things never stop: **tests**, **code reviews** and **security** start on day one and grow with every feature. You'll also revisit stages as you learn. What matters is that nothing on this list is left until "just before launch".

## 1. Plan the app

Before any code, agree what you're building, for whom, and how well it must work. A day of planning saves weeks of rework.

- [ ] Write down the problem, the users and their **roles**, and what's out of scope
- [ ] Write **user stories** with **acceptance criteria**
- [ ] List the **non-functional requirements**: security, privacy, performance, scale, availability, recovery (RPO/RTO), accessibility, compliance
- [ ] Sketch the main **data** (entities and relationships)
- [ ] Choose the **shape** (server-rendered, SPA + API, or API only) and the stack
- [ ] Choose the **MVP**: the smallest release that's useful
- [ ] Record big decisions as **ADRs**

**Read:** [Planning an Application](/notes/architecture/planning-an-application) · [Application Architecture](/notes/architecture/application-architecture) · [Design Principles](/notes/architecture/design-principles)

## 2. Set up the repository and conventions

Every later step goes through version control, so set it up properly once.

- [ ] Create the Git repository with a `.gitignore` (including `.env` and local settings files) **before** the first commit
- [ ] Add a **README**: what the app is, how to run it, how to test it
- [ ] Agree a **branching** strategy (short-lived feature branches and pull requests into `main`)
- [ ] Protect `main`: pull requests, at least one **review**, passing checks
- [ ] Add a **formatter** and **linter** with the team's rules, and an `.editorconfig`
- [ ] Turn on **secret scanning** and dependency alerts

**Read:** [Git: Getting Started](/notes/git/getting-started) · [Branching & Merging](/notes/git/branching-and-merging) · [Remotes & Collaboration](/notes/git/remotes-and-collaboration) · [Comments & Formatting](/notes/clean-code/comments-and-formatting) · [Code Reviews](/notes/code-reviews/getting-started)

## 3. Create the app (front end and/or back end)

Pick the shape that fits your requirements:

| Shape | You create | Good for |
|---|---|---|
| **Server-rendered** | An ASP.NET Core **MVC** or Razor Pages app | Forms-heavy business apps, admin tools, small teams |
| **SPA + API** | A **Vue** front end and an ASP.NET Core **API** | Rich, app-like interfaces; an API shared with mobile apps |
| **API only** | An ASP.NET Core **API** | Services for other systems or partners |

Then create the projects with the official templates, and organise the folders so tests and future modules have an obvious home:

```text
my-app/
  src/
    Api/            ASP.NET Core API (dotnet new webapi)
    web/            Vue front end (npm create vue@latest)
  tests/
    Api.Tests/      unit and integration tests
  .github/workflows/
  README.md
```

- [ ] Create the projects from templates; for Vue, choose **TypeScript**, Router, Pinia and Vitest
- [ ] Structure the back end in **layers or feature modules** (a modular monolith)
- [ ] Set up **dependency injection** for your services
- [ ] Build a **walking skeleton**: one page that calls one endpoint that reads one row from the database, all the way through
- [ ] Get the skeleton **running locally with one command** per project, and write that command in the README

**Read:** [Getting Started (.NET)](/notes/dotnet/getting-started) · [Dependency Injection & Middleware](/notes/dotnet/dependency-injection-and-middleware) · [Minimal APIs](/notes/dotnet/minimal-apis) · [Controller APIs](/notes/dotnet/controller-apis) · [MVC Apps](/notes/dotnet/mvc-apps) · [Getting Started (Vue)](/notes/vue/getting-started) · [Vue Router](/notes/vue/vue-router) · [Pinia](/notes/vue/pinia) · [TypeScript: Getting Started](/notes/typescript/getting-started) · [Running Programs & Package Managers](/notes/command-line/running-programs-and-package-managers)

## 4. Automate builds and tests from day one

A pipeline that runs on every pull request is cheap to add to a tiny app and painful to add to a big one.

- [ ] CI runs on every pull request: restore, **build**, **lint**, **type-check**, **test**
- [ ] The first tests exist (even one per project), so the test setup is proven
- [ ] Dependency and secret scanning run in CI
- [ ] Builds produce a versioned **artifact** (a published app or a container image)

**Read:** [CI/CD Pipelines](/notes/devops/ci-cd-pipelines) · [Builds & Configuration](/notes/devops/builds-and-configuration) · [Testing: Getting Started](/notes/testing/getting-started)

## 5. Configuration, environments and secrets

Settings that differ between your laptop, staging and production must live outside the code from the start.

- [ ] Settings in `appsettings.json` / `.env`, overridden per environment and by **environment variables**
- [ ] **Typed options** validated at start-up, so a missing setting fails fast
- [ ] Secrets in **User Secrets** locally and a **vault** or the host's secret settings in production; never in Git
- [ ] Separate **development, staging and production** environments, each with its own database and keys
- [ ] Front-end variables are treated as **public**

**Read:** [Configuration & Environment Variables (.NET)](/notes/dotnet/configuration-and-environment-variables) · [Environment Variables & Configuration (Vue)](/notes/vue/environment-variables-and-configuration) · [Secrets & Configuration](/notes/security/secrets-and-configuration) · [Environment Variables & PATH](/notes/command-line/environment-variables-and-path)

## 6. Design the database

Code is easy to change; data with years of history isn't. Design it carefully.

- [ ] Tables for your entities, with **primary keys**, **foreign keys**, `NOT NULL`, **unique** and **check** constraints
- [ ] Normalise sensibly; choose the right **data types** (money as `decimal`, times in **UTC**)
- [ ] Manage the schema with **migrations** in source control, never manual changes
- [ ] **Seed data** for development and tests (fake, never copies of real customers), plus a **teardown/reset script** so anyone can rebuild the local database in one command
- [ ] **Indexes** for the queries you know you'll run
- [ ] The app connects with a **least-privilege** database user
- [ ] Mark which columns hold **personal data**

**Read:** [Getting Started (PostgreSQL)](/notes/postgres/getting-started) · [Create, Seed & Teardown Scripts](/notes/postgres/create-seed-and-teardown-scripts) · [Tables & Data Types (SQL Server)](/notes/mssql/tables-and-data-types) · [Keys, Relationships & Normalisation](/notes/mssql/keys-relationships-normalisation) · [Selecting & Filtering Rows](/notes/mssql/selecting-and-filtering) · [Indexes](/notes/mssql/indexes) · [Entity Framework Core](/notes/dotnet/entity-framework-core) · [Calling Stored Procedures](/notes/dotnet/calling-stored-procedures) · [Transactions & Concurrency](/notes/mssql/transactions-and-concurrency)

## 7. Build the API or server side

Now build the features, one user story at a time, through every layer.

- [ ] Endpoints follow **REST conventions** and correct **status codes**
- [ ] Requests and responses use **DTOs**, never database entities
- [ ] Business rules live in **services**, not in endpoints or the database
- [ ] List endpoints are **paginated**, filtered and sorted on the server
- [ ] JSON is consistent (camelCase, enums as strings, ISO 8601 dates)
- [ ] **OpenAPI** documentation is generated
- [ ] A **versioning** approach is decided before anyone outside the team depends on the API
- [ ] Concurrency is handled where two people can edit the same record

**Read:** [Minimal APIs](/notes/dotnet/minimal-apis) · [Controller APIs](/notes/dotnet/controller-apis) · [APIs & Real-time](/notes/dotnet/apis-and-real-time) · [Serialisation & Deserialisation](/notes/dotnet/serialisation-and-deserialisation) · [API Versioning](/notes/dotnet/api-versioning) · [HTTP Requests & Responses](/notes/web-fundamentals/http-requests-and-responses) · [Design Patterns](/notes/architecture/design-patterns) · [Enterprise Patterns](/notes/architecture/enterprise-patterns)

## 8. Validate every input

Every value from outside (body, route, query, headers, files) is checked on the server before it's used or stored.

- [ ] DTO rules: required fields, lengths, ranges, formats
- [ ] Cross-field and **business rules** (duplicates, stock, dates) in services, returning 400 / 409 / 422
- [ ] A consistent **`ValidationProblemDetails`** error format
- [ ] The front end repeats simple rules for fast feedback and **shows the server's errors** next to the right fields

**Read:** [Input Validation (.NET)](/notes/dotnet/input-validation) · [Forms & Validation (MVC)](/notes/dotnet/forms-and-validation) · [Form & Input Validation (Vue)](/notes/vue/form-and-input-validation) · [HTML Forms](/notes/html/forms) · [Form Controls & Validation](/notes/html/form-controls-and-validation)

## 9. Handle errors consistently

Decide once how failures look, so every part of the app behaves the same way.

- [ ] **Global exception handling** on the server, returning **Problem Details** with a trace ID
- [ ] **No stack traces or internals** in production responses
- [ ] Expected failures (not found, conflict) handled explicitly, not with exceptions everywhere
- [ ] Front end: a global error handler, friendly messages, and loading / error / empty states on every screen
- [ ] Calls to other services have **timeouts and retries**

**Read:** [Dependency Injection & Middleware (global error handling)](/notes/dotnet/dependency-injection-and-middleware) · [Logging & Error Handling (Vue)](/notes/vue/logging-and-error-handling) · [Error Handling (C#)](/notes/csharp/error-handling) · [Error Handling (TypeScript)](/notes/typescript/error-handling)

## 10. Add authentication and authorisation

Add this **before** real users or real data arrive, and before the front end grows around an open API.

- [ ] Use a proven system: ASP.NET Core **Identity** or an **OpenID Connect** provider (Entra ID, Auth0, Keycloak)
- [ ] Passwords hashed properly; **MFA** for staff and admins; rate-limited login
- [ ] Sessions in `HttpOnly`, `Secure`, `SameSite` cookies (or short-lived tokens kept out of `localStorage`)
- [ ] **Deny by default**: every endpoint requires login unless marked public
- [ ] **Roles or permissions** for features, and **ownership checks** for every record
- [ ] Tests proving one user can't reach another user's data

**Read:** [Passwords & Authentication](/notes/security/passwords-and-authentication) · [Authorisation & Access Control](/notes/security/authorisation-and-access-control) · [Security & Authentication (.NET)](/notes/dotnet/security-and-authentication) · [Security & Authentication (Vue)](/notes/vue/security-and-authentication)

## 11. Build the front end

With a secure, validated API in place, build the screens.

- [ ] **Components** organised by feature, with props down and events up
- [ ] **Routing** with lazy-loaded pages and route guards (for user experience; the API still enforces access)
- [ ] One **API client** module; server data via composables or a query library; **Pinia** for app state
- [ ] Every data-driven view handles **loading, error, empty and success**
- [ ] **Semantic HTML**, labelled forms, keyboard access and good colour contrast (**accessibility**)
- [ ] **Responsive** layouts that work on phones first
- [ ] Dates and numbers converted and formatted correctly

**Read:** [Components](/notes/vue/components) · [Reactivity](/notes/vue/reactivity) · [Vue Router](/notes/vue/vue-router) · [Pinia](/notes/vue/pinia) · [APIs & Real-time (Vue)](/notes/vue/apis-and-real-time) · [Serialisation & Deserialisation (Vue)](/notes/vue/serialisation-and-deserialisation) · [Page Layout & Semantic Elements](/notes/html/page-layout-and-semantic-elements) · [ARIA](/notes/html/aria) · [Flexbox](/notes/css/flexbox) · [Grid](/notes/css/grid) · [Responsive Design](/notes/css/responsive-design) · [Units & Sizing](/notes/css/units-and-sizing)

## 12. Logging, monitoring and health checks

Make the app **observable** before it goes live, so you can answer "what happened?" in minutes.

- [ ] **Structured logging** with sensible levels, configured per environment
- [ ] A **trace / correlation ID** on every request, shown in error responses
- [ ] **Security events** logged (logins, failures, access denied, admin actions); no secrets or unneeded personal data
- [ ] **Health check** endpoints for the app and its dependencies
- [ ] Front-end **error tracking** (such as Sentry) with source maps
- [ ] **Metrics, traces** and **alerts** on error rate, latency and failing health checks

**Read:** [Logging (.NET)](/notes/dotnet/logging) · [Logging & Error Handling (Vue)](/notes/vue/logging-and-error-handling) · [Monitoring & Rollbacks](/notes/devops/monitoring-and-rollbacks) · [Deployment & DevOps (.NET)](/notes/dotnet/deployment-and-devops) · [Logging, Monitoring & Incident Response](/notes/security/logging-monitoring-and-incident-response)

## 13. Fill in the tests

Tests have been growing since stage 4. Now make sure every level of the pyramid is covered.

- [ ] **Unit tests** for business rules and edge cases
- [ ] **Integration tests** for the API against a real database (for example with Testcontainers)
- [ ] **Component tests** for important front-end behaviour
- [ ] A few **end-to-end tests** for the critical journeys (sign up, the main purchase or booking)
- [ ] Tests for the **unhappy paths**: validation, permissions, failures
- [ ] Every bug fix comes with a test that would have caught it

**Read:** [Writing Unit Tests](/notes/testing/writing-unit-tests) · [Mocks, Stubs & Fakes](/notes/testing/mocks-stubs-and-fakes) · [Integration & End-to-End Tests](/notes/testing/integration-and-end-to-end-tests) · [Coverage & What to Test](/notes/testing/coverage-and-what-to-test) · [Testing (.NET)](/notes/dotnet/testing) · [Testing (Vue)](/notes/vue/testing)

## 14. Harden security

Security has been part of every stage. Now go through the common weaknesses deliberately.

- [ ] Review the app against the **OWASP Top 10**
- [ ] **HTTPS** everywhere, **HSTS**, and **security headers** including a Content Security Policy
- [ ] **CORS** limited to your own front ends
- [ ] **Rate limiting** on login, sign-up, password reset and expensive endpoints
- [ ] No string-built SQL, shell commands or file paths; no unsafe raw HTML
- [ ] **Dependency audit** clean, lock files committed, CI actions pinned
- [ ] Production config: debug off, API docs and admin tools not public

**Read:** [The OWASP Top 10](/notes/security/owasp-top-10) · [HTTPS & Security Headers](/notes/security/https-and-security-headers) · [Injection Attacks](/notes/security/injection-attacks) · [XSS & CSRF](/notes/security/xss-and-csrf) · [Dependencies & Supply Chain](/notes/security/dependencies-and-supply-chain) · [Web Security](/notes/web-fundamentals/web-security)

## 15. Performance and scale

**Measure** before optimising: find the slow pages and queries, then fix those.

- [ ] Database queries checked for **N+1** problems and missing **indexes**
- [ ] Read-only queries use `AsNoTracking`; lists are paginated
- [ ] **Caching** for data that's read often and can be slightly stale, with clear invalidation
- [ ] Front end: code-split routes, optimised images, cached static assets, good **Core Web Vitals**
- [ ] The app is **stateless**, so you can run more than one copy behind a load balancer
- [ ] A load test for the busiest journeys if the requirements call for it

**Read:** [Caching (.NET)](/notes/dotnet/caching) · [Caching Data (Vue)](/notes/vue/caching-data) · [Entity Framework Core](/notes/dotnet/entity-framework-core) · [Query Performance (PostgreSQL)](/notes/postgres/query-performance) · [Scalability](/notes/architecture/scalability) · [Big O](/notes/algorithms/big-o)

## 16. Background work, files and email

Most real apps send email, accept uploads and do work that shouldn't make the user wait.

- [ ] Slow or scheduled work runs in **background services**, with retries; important work survives restarts
- [ ] **Email** sent through an interface from a queue, with templates, SPF/DKIM/DMARC and a fake SMTP server in development
- [ ] **File uploads** checked (size, type, content), renamed, and stored in **object storage** with access checks
- [ ] Calls to **other APIs** use typed `HttpClient`s with timeouts and retries
- [ ] **Real-time** updates (SignalR, Server-Sent Events) if the app needs them

**Read:** [Background Services](/notes/dotnet/background-services) · [Files & Email](/notes/dotnet/files-and-email) · [APIs & Real-time (.NET)](/notes/dotnet/apis-and-real-time)

## 17. Privacy and data protection

If the app stores anything about people, the law has a say in how.

- [ ] Only the **personal data you need**, with a reason for each
- [ ] A **privacy notice**, and **consent** where it's needed (including non-essential cookies)
- [ ] Features or processes for **access, correction, export and deletion** requests
- [ ] **Retention rules**, enforced by a scheduled clean-up job
- [ ] An **audit trail** for sensitive data and admin actions
- [ ] Personal data **masked** in logs and support screens; **fake data** outside production
- [ ] Agreements with every third party that processes personal data

**Read:** [Privacy & Data Protection](/notes/security/privacy-and-data-protection)

## 18. Containerise and deploy

Deployments should be boring: automated, repeatable and the same in every environment.

- [ ] A **Dockerfile** (multi-stage) for the API; the front end built to static files
- [ ] **Infrastructure as code** for the hosting resources
- [ ] **Continuous deployment** to staging on every merge, and to production with an approval step
- [ ] **Database migrations** applied as a deliberate step in the pipeline
- [ ] Same build promoted through environments; configuration supplied per environment
- [ ] SPA fallback and caching headers set on the host

**Read:** [Docker & Containers](/notes/devops/docker-and-containers) · [Hosting Options](/notes/devops/hosting-options) · [CI/CD Pipelines](/notes/devops/ci-cd-pipelines) · [Deployment & DevOps (.NET)](/notes/dotnet/deployment-and-devops) · [Deployment & DevOps (Vue)](/notes/vue/deployment-and-devops)

## 19. Backups and disaster recovery

Do this **before** real data goes in, not after the first accident.

- [ ] Agreed **RPO** and **RTO**
- [ ] Automated database backups with **point-in-time restore**, and a suitable retention period
- [ ] Uploaded files protected with versioning, soft delete or replication
- [ ] At least one **off-site, immutable, encrypted** copy, with separate access
- [ ] A **restore test** done and timed, and a written **runbook**
- [ ] Alerts if a backup fails

**Read:** [Backups & Disaster Recovery](/notes/devops/backups-and-disaster-recovery)

## 20. Release safely and operate

Launch is the start, not the end.

- [ ] **Feature flags** to switch off risky features without a deploy
- [ ] **Blue-green** or **canary** releases, and a tested **rollback**
- [ ] An **on-call** rota or clear owner, and alerts that reach a person
- [ ] An **incident response** plan, and blameless reviews afterwards
- [ ] Release notes or a changelog for users and support staff

**Read:** [Monitoring & Rollbacks](/notes/devops/monitoring-and-rollbacks) · [Deployment & DevOps: Getting Started](/notes/devops/getting-started) · [Logging, Monitoring & Incident Response](/notes/security/logging-monitoring-and-incident-response)

## 21. Document and maintain

The app will outlive its first team. Keep it easy to understand and safe to change.

- [ ] README kept current: setup, tests, deployment, environment variables
- [ ] **ADRs** for significant decisions; API documentation published
- [ ] **Dependencies updated** in small, regular steps (Dependabot or Renovate)
- [ ] Code reviews keep the code **maintainable**; technical debt tracked and paid down
- [ ] Old feature flags, dead code and unused endpoints removed

**Read:** [What Makes Code Maintainable](/notes/code-reviews/what-makes-code-maintainable) · [Evaluating Architecture](/notes/code-reviews/evaluating-architecture) · [Refactoring Step by Step](/notes/clean-code/refactoring-step-by-step) · [Dependencies & Supply Chain](/notes/security/dependencies-and-supply-chain)

## A production-ready checklist

Before calling an app "done", you should be able to say **yes** to all of these:

| Area | Ready when… |
|---|---|
| **Requirements** | Stories have acceptance criteria; non-functional requirements are written down |
| **Code** | Reviewed, formatted, linted, typed; no secrets in the repository |
| **Data** | Migrations in source control; constraints and indexes in place; least-privilege access |
| **Input** | Validated on the server; clear validation errors |
| **Errors** | Handled globally; no internals leaked; friendly messages in the UI |
| **Access** | Login with MFA for staff; permissions and ownership checked on every request |
| **Security** | OWASP Top 10 reviewed; HTTPS, headers, rate limits; dependencies audited |
| **Privacy** | Minimal personal data; retention automated; rights requests possible; audit trail |
| **Quality** | Unit, integration and end-to-end tests run on every pull request |
| **Visibility** | Structured logs, error tracking, health checks, metrics and alerts |
| **Performance** | Slow queries fixed; caching where it helps; pages fast on phones |
| **Delivery** | Automated build and deploy; migrations in the pipeline; rollback tested |
| **Recovery** | Backups automatic, off-site and restore-tested; runbook written |
| **Users** | Accessible, responsive, with loading, empty and error states everywhere |
| **Team** | README, ADRs and runbooks current; someone owns the app in production |

## Quick recap

- Plan first, then set up the repository, create the app and deploy a walking skeleton through CI.
- Configuration, database design, API, validation and error handling come before the screens grow.
- Add authentication and authorisation before real users or data; then build the front end.
- Make it observable, fill in the tests, harden security, then measure and improve performance.
- Background work, files, email and privacy rules are part of almost every real app.
- Deploy automatically, back up and test restores, release safely, and keep it documented and up to date.
