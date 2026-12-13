# Building a Complete Web App

> **Remember:** A production-ready app is much more than its features. It needs a plan, a project in Git with automated checks, a **walking skeleton** from day one, configuration and secrets, validation, error handling, sign-in if it has users, logging, tests at every level, security, performance, privacy rules, safe releases and documentation (plus a well-designed database and backups if it stores data). Add them **in roughly this order**, and keep each one working as you go.

This page doesn't describe one particular app. It's the **order of work** for any serious web app (a portfolio site, a booking system, an online shop, an internal business tool), with a checklist for each stage and links to the notes that explain how.

The steps apply whatever language or framework you use. The linked notes show them in practice.

- **Checklist:** choose **Personal project** to hide the items marked *Later*. They matter once real users and real data arrive, but a learning or portfolio project can skip them for now. Choose **Production app** to see everything.
- **Type of app:** choose **Full-stack** (a front end and a back end), **Frontend** (runs in the browser, with no server of its own) or **Backend** (an API with no user interface).
- **What does it need?** answer a couple of quick questions (does it call an API, have its own database, store personal data?). The stages, checklists and reading links then only show what your app needs.

> **Note:** The order is a guide, not a waterfall. Some things never stop: **tests**, **code reviews** and **security** start on day one and grow with every feature. You'll also revisit stages as you learn. What matters is that nothing on this list is left until "just before launch".

## 1. Plan the app

**Why now:** Cheapest place to fix a misunderstanding.

Before any code, agree what you're building, for whom, and how well it must work. A day of planning saves weeks of rework.

- [ ] Write down the problem, who the users are, and what's out of scope
- [ ] Write **user stories** with **acceptance criteria**
- [ ] {auth} List the user **roles** and what each one is allowed to do
- [ ] {later} List the **non-functional requirements**: security, privacy, performance, scale, availability, recovery (RPO/RTO), accessibility, compliance
- [ ] {frontend} Sketch the main **screens** and how users move between them
- [ ] {database} Sketch the main **data** (entities and relationships)
- [ ] {backend} Sketch the **endpoints** (or pages) and what each one receives and returns
- [ ] {api} {!backend} List the endpoints of the **existing API** you'll call, and check its terms: keys, CORS, rate limits and cost
- [ ] {backend} {!database} List the **APIs and services** it depends on, and check their terms: keys, rate limits and cost
- [ ] {frontend} {backend} Choose the **shape**: server-rendered pages, or a SPA that calls your own API
- [ ] Choose the **stack**: language, framework and hosting
- [ ] Choose the **MVP**: the smallest release that's useful
- [ ] {later} Record big decisions as **ADRs**

**Read:** [Planning an Application](/notes/architecture/planning-an-application) · [Application Architecture](/notes/architecture/application-architecture) · {frontend} [Rendering Approaches & Delivery](/notes/web-fundamentals/rendering-approaches-and-delivery) · {backend} [HTTP Requests & Responses](/notes/web-fundamentals/http-requests-and-responses) · {api} {!backend} [APIs & Real-time](/notes/web-fundamentals/apis-and-real-time) · [Design Principles](/notes/architecture/design-principles)

## 2. Create the project and repository

**Why now:** Everything else is built on it.

Most developers start in their IDE or editor: create the project from the framework's official template (the IDE's **New Project**, or the framework's command-line starter), check it runs, then put it under version control straight away, before the first commit can include anything it shouldn't.

::: {!backend}
Whatever framework you choose (Vue, React, Angular, Svelte…), keep the folders organised by feature so new screens have an obvious home:

```text
my-app/
  src/
    components/     shared building blocks (buttons, cards)
    pages/          one component per page or route
    state/          state shared across pages
    api/            the API client (if the app calls one)
  public/           files copied as-is (favicon, robots.txt)
  tests/
  .github/workflows/
  README.md
```
:::

::: {!frontend}
Whatever framework you choose (ASP.NET Core, Express, Django, Spring Boot…), add a test project or folder next to the app from the start:

```text
my-api/
  src/              the API: endpoints, services, data access
  tests/            unit and integration tests
  .github/workflows/
  README.md
```
:::

::: {frontend} {backend}
Pick the shape that fits your requirements:

| Shape | You create | Good for |
|---|---|---|
| **Server-rendered** | One app whose server builds the HTML pages (ASP.NET Core MVC, Django, Rails, Laravel…) | Forms-heavy business apps, admin tools, small teams |
| **SPA + API** | A front end that runs in the browser (Vue, React, Angular…) and a separate **API** | Rich, app-like interfaces; an API shared with mobile apps |

Then create the projects from templates in one repository, so tests and future modules have an obvious home:

```text
my-app/
  api/              the back end
  web/              the front end (SPA + API only)
  tests/            unit and integration tests
  .github/workflows/
  README.md
```
:::

- [ ] {!backend} Create the project from the framework's official **template** and check it runs
- [ ] {backend} Create the projects from the frameworks' official **templates** and check they run
- [ ] {frontend} Choose the front-end basics up front: **TypeScript**, a router, a test runner, and a state library if you'll need one
- [ ] Put it under **Git** (your IDE's *Enable Version Control*, or `git init`) and check the `.gitignore` covers build output, installed packages, `.env` and local settings files **before** the first commit
- [ ] Push it to a **remote** repository (GitHub, GitLab or Azure DevOps)
- [ ] Add a **README**: what the app is, how to run it, how to test it
- [ ] Add a **formatter** and **linter** with the team's rules, and an `.editorconfig`
- [ ] Turn on **secret scanning** and dependency alerts
- [ ] {later} Agree a **branching** strategy (short-lived feature branches and pull requests into `main`)
- [ ] {later} Protect `main`: pull requests, at least one **review**, passing checks
- [ ] {backend} Structure the back end in **layers or feature modules** (a modular monolith)
- [ ] {backend} Set up **dependency injection** for your services
- [ ] {!backend} {!api} Build a **walking skeleton**: the layout and one routed page, working end to end
- [ ] {!backend} {api} Build a **walking skeleton**: one page that shows the result of one API call, working end to end
- [ ] {!frontend} {database} Build a **walking skeleton**: one endpoint that reads one row from the database, working end to end
- [ ] {!frontend} {!database} Build a **walking skeleton**: one endpoint that calls one of the APIs it depends on (or returns fixed data), working end to end
- [ ] {frontend} {backend} {database} Build a **walking skeleton**: one page that calls one endpoint that reads one row from the database, all the way through
- [ ] {frontend} {backend} {!database} Build a **walking skeleton**: one page that calls one endpoint, all the way through
- [ ] Get it **running locally with one command** per project, and write that command in the README

**Read:** [Git: Getting Started](/notes/git/getting-started) · [Everyday Commands](/notes/git/everyday-commands) · [Remotes & Collaboration](/notes/git/remotes-and-collaboration) · [Branching & Merging](/notes/git/branching-and-merging) · [Comments & Formatting](/notes/clean-code/comments-and-formatting) · [Code Reviews](/notes/code-reviews/getting-started) · {frontend} [Getting Started (Vue)](/notes/vue/getting-started) · {frontend} [TypeScript: Getting Started](/notes/typescript/getting-started) · {!frontend} [Getting Started (.NET API)](/notes/dotnet-api/getting-started) · {frontend} {backend} [Getting Started (.NET MVC)](/notes/dotnet-mvc/getting-started) · {backend} [Dependency Injection & Middleware](/notes/dotnet-api/dependency-injection-and-middleware) · {!frontend} [Minimal APIs](/notes/dotnet-api/minimal-apis) · {frontend} {backend} [Controllers & Routing (.NET MVC)](/notes/dotnet-mvc/controllers-and-routing) · [Running Programs & Package Managers](/notes/command-line/running-programs-and-package-managers)

## 3. Automate builds, tests and deploys from day one

**Why now:** Proves the whole path to live, while it's tiny.

A pipeline that builds, tests and deploys the walking skeleton on every merge is cheap to add to a tiny app and painful to add to a big one. Deploying early means "it works on my machine" problems show up in week one, not launch week.

- [ ] CI runs on every pull request: install dependencies, **build**, **lint**, **type-check**, **test**
- [ ] The first tests exist (even one per project), so the test setup is proven
- [ ] {!backend} The app is built to **static files** and served from a static host or CDN (Netlify, Azure Static Web Apps, Cloudflare Pages)
- [ ] {frontend} SPA fallback and caching headers set on the host
- [ ] The walking skeleton is **deployed automatically** from `main` to a host with a public HTTPS address
- [ ] {later} Builds produce a versioned **artifact** (a published app, a container image or a folder of static files)

**Read:** [CI/CD Pipelines](/notes/devops/ci-cd-pipelines) · [Builds & Configuration](/notes/devops/builds-and-configuration) · [Hosting Options](/notes/devops/hosting-options) · [Testing: Getting Started](/notes/testing/getting-started) · {frontend} [Deployment & DevOps (Vue)](/notes/vue/deployment-and-devops) · {backend} [Deployment & DevOps (.NET API)](/notes/dotnet-api/deployment-and-devops)

## 4. Configuration, environments and secrets

**Why now:** Settings leak into code if you wait.

Settings that differ between your laptop, staging and production must live outside the code from the start.

::: {!backend}
In a front-end app, everything in the build is downloaded by every visitor. Settings such as the API's address are fine; **secrets are not**. A key that must stay secret needs a server (or a serverless function) to hold it.
:::

- [ ] {backend} Settings in a config file, overridden per environment and by **environment variables**
- [ ] {frontend} Front-end settings (such as the API's address) in `.env` files per environment, read by the build tool
- [ ] {later} {backend} Settings **validated at start-up**, so a missing setting fails fast
- [ ] {backend} Secrets kept out of the code: a local secrets file outside the repository, and a **vault** or the host's secret settings in production
- [ ] {frontend} Front-end variables are treated as **public**: no secrets in the browser
- [ ] {later} Separate **development, staging and production** environments, each with its own settings and keys

**Read:** {backend} [Configuration & Environment Variables (.NET API)](/notes/dotnet-api/configuration-and-environment-variables) · {frontend} [Environment Variables & Configuration (Vue)](/notes/vue/environment-variables-and-configuration) · [Secrets & Configuration](/notes/security/secrets-and-configuration) · [Environment Variables & PATH](/notes/command-line/environment-variables-and-path)

## 5. Design the database

**Why now:** Data is the hardest thing to change later.

Code is easy to change; data with years of history isn't. Design it carefully.

- [ ] {database} Tables for your entities, with **primary keys**, **foreign keys**, `NOT NULL`, **unique** and **check** constraints
- [ ] {database} Normalise sensibly; choose the right **data types** (money as `decimal`, times in **UTC**)
- [ ] {database} Manage the schema with **migrations** in source control, never manual changes
- [ ] {database} **Seed data** for development and tests (fake, never copies of real customers), plus a **teardown/reset script** so anyone can rebuild the local database in one command
- [ ] {database} **Indexes** for the queries you know you'll run
- [ ] {later} {database} The app connects with a **least-privilege** database user
- [ ] {later} {database} {personal} Mark which columns hold **personal data**

**Read:** [Getting Started (PostgreSQL)](/notes/postgres/getting-started) · [Create, Seed & Teardown Scripts](/notes/postgres/create-seed-and-teardown-scripts) · [Tables & Data Types (SQL Server)](/notes/mssql/tables-and-data-types) · [Keys, Relationships & Normalisation](/notes/mssql/keys-relationships-normalisation) · [Selecting & Filtering Rows](/notes/mssql/selecting-and-filtering) · [Indexes](/notes/mssql/indexes) · [Entity Framework Core](/notes/dotnet-api/entity-framework-core) · [Calling Stored Procedures](/notes/dotnet-api/calling-stored-procedures) · [Transactions & Concurrency](/notes/mssql/transactions-and-concurrency)

## 6. Build the features

**Why now:** The core of the app, one story at a time.

::: {frontend} {backend}
Build one user story at a time **through every layer**: the endpoint and its rules, then the screen that uses it, so each feature works end to end before you start the next.
:::

::: {!frontend}
Build the endpoints one user story at a time, through every layer, so each feature works end to end before you start the next.
:::

::: {!backend}
This is the heart of a front-end app: build the screens one user story at a time.
:::

- [ ] {backend} Endpoints follow **REST conventions** and correct **status codes**
- [ ] {backend} Requests and responses use their own **models (DTOs)**, never database entities
- [ ] {backend} Business rules live in **services**, not in endpoints or the database
- [ ] {backend} List endpoints are **paginated**, filtered and sorted on the server
- [ ] {backend} {!database} Each API it calls has **one client class** that wraps it, with its address and key from configuration
- [ ] {backend} JSON is consistent (camelCase, enums as strings, ISO 8601 dates)
- [ ] {backend} **OpenAPI** documentation is generated
- [ ] {later} {backend} A **versioning** approach is decided before anyone outside the team depends on the API
- [ ] {later} {database} Concurrency is handled where two people can edit the same record
- [ ] {frontend} **Components** organised by feature, with props down and events up
- [ ] {frontend} **Routing** with lazy-loaded pages
- [ ] {api} One **API client** module; pages load server data through shared functions or a data-fetching library, not scattered `fetch` calls
- [ ] {frontend} State shared across pages in **one store**; everything else stays in its component
- [ ] {api} Every view that loads data handles **loading, error, empty and success**
- [ ] {frontend} **Semantic HTML**, labelled forms, keyboard access and good colour contrast (**accessibility**)
- [ ] {frontend} Accessibility checked: every page usable with the **keyboard alone**, and no errors from an automated checker (axe or Lighthouse)
- [ ] {frontend} **Responsive** layouts that work on phones first
- [ ] {frontend} Dates and numbers converted and formatted correctly

**Read:** {backend} [Minimal APIs](/notes/dotnet-api/minimal-apis) · {backend} [Controller APIs](/notes/dotnet-api/controller-apis) · {frontend} {backend} [Controllers & Routing (.NET MVC)](/notes/dotnet-mvc/controllers-and-routing) · {backend} [APIs & Real-time (.NET API)](/notes/dotnet-api/apis-and-real-time) · {backend} [Serialisation & Deserialisation (.NET API)](/notes/dotnet-api/serialisation-and-deserialisation) · {backend} [API Versioning](/notes/dotnet-api/api-versioning) · {backend} [HTTP Requests & Responses](/notes/web-fundamentals/http-requests-and-responses) · {backend} [Design Patterns](/notes/architecture/design-patterns) · {backend} [Enterprise Patterns](/notes/architecture/enterprise-patterns) · {frontend} [Components](/notes/vue/components) · {frontend} [Reactivity](/notes/vue/reactivity) · {frontend} [Composables](/notes/vue/composables) · {frontend} [Vue Router](/notes/vue/vue-router) · {frontend} [Pinia](/notes/vue/pinia) · {api} [APIs & Real-time (Vue)](/notes/vue/apis-and-real-time) · {api} [Serialisation & Deserialisation (Vue)](/notes/vue/serialisation-and-deserialisation) · {api} [Asynchronous Programming (JavaScript)](/notes/javascript/asynchronous-programming) · {frontend} [Page Layout & Semantic Elements](/notes/html/page-layout-and-semantic-elements) · {frontend} [Accessibility](/notes/html/accessibility) · {frontend} [ARIA](/notes/html/aria) · {frontend} [Flexbox](/notes/css/flexbox) · {frontend} [Grid](/notes/css/grid) · {frontend} [Responsive Design](/notes/css/responsive-design) · {frontend} [Units & Sizing](/notes/css/units-and-sizing)

## 7. Validate every input

**Why now:** Bad data is expensive once stored.

::: {backend}
Every value from outside (body, route, query, headers, files) is checked on the server before it's used or stored.
:::

::: {!backend}
Checks in the browser give users quick, friendly feedback, but anyone can get round them. Whatever API receives the data must check it again.
:::

- [ ] {backend} Rules on every request model: required fields, lengths, ranges, formats
- [ ] {backend} Cross-field and **business rules** (duplicates, stock, dates) in services, returning 400 / 409 / 422
- [ ] {backend} One consistent **validation error format**, listing the problem with each field
- [ ] {frontend} Forms check required fields, lengths and formats as the user types, with a clear message next to each field
- [ ] {api} Errors returned by the API are shown next to the right fields

**Read:** {backend} [Input Validation (.NET API)](/notes/dotnet-api/input-validation) · {frontend} {backend} [Forms & Validation (.NET MVC)](/notes/dotnet-mvc/forms-and-validation) · {frontend} [Form & Input Validation (Vue)](/notes/vue/form-and-input-validation) · {frontend} [HTML Forms](/notes/html/forms) · {frontend} [Form Controls & Validation](/notes/html/form-controls-and-validation)

## 8. Handle errors consistently

**Why now:** Users and developers need clear failures.

Decide once how failures look, so every part of the app behaves the same way.

- [ ] {backend} **Global exception handling** on the server, returning a standard error body (such as RFC 9457 **Problem Details**) with a trace ID
- [ ] {backend} **No stack traces or internals** in production responses
- [ ] {backend} Expected failures (not found, conflict) handled explicitly, not with exceptions everywhere
- [ ] {frontend} A global error handler, friendly error messages and a **404 page** for unknown routes
- [ ] {later} {api} API calls have a **timeout**, and a failed call shows a message with a way to try again
- [ ] {backend} {!database} Calls to the APIs it depends on have **timeouts and retries**, and a failure there returns a clear error (such as 502 or 503)

**Read:** {backend} [Dependency Injection & Middleware (global error handling)](/notes/dotnet-api/dependency-injection-and-middleware) · {frontend} [Logging & Error Handling (Vue)](/notes/vue/logging-and-error-handling) · {backend} [Error Handling (C#)](/notes/csharp/error-handling) · {backend} {!database} [Calling Other APIs (.NET API)](/notes/dotnet-api/apis-and-real-time) · {frontend} [Error Handling (TypeScript)](/notes/typescript/error-handling)

## 9. Add authentication and authorisation

**Why now:** Before real users or real data arrive.

::: {backend}
Add this **before** real users or real data arrive. If the plan already says which pages or endpoints need sign-in, adding it now is far easier than retrofitting it later.
:::

::: {!backend}
With no server of your own, sign-in goes through a hosted **identity provider** (Auth0, Microsoft Entra ID, Firebase Authentication, Keycloak). The provider proves who the user is to the API you call. The browser can't protect anything by itself, so that **API** must check every request.
:::

- [ ] {auth} {backend} Use a proven system: your framework's built-in **identity** library or an **OpenID Connect** provider (Entra ID, Auth0, Keycloak)
- [ ] {auth} {!backend} Sign in with a hosted **OpenID Connect** provider and its official library (Authorization Code flow with **PKCE**), never your own password form
- [ ] {auth} {backend} Passwords hashed properly (let the framework do it, never your own code)
- [ ] {later} {auth} **MFA** for staff and admins
- [ ] {auth} {backend} Sessions in `HttpOnly`, `Secure`, `SameSite` cookies (or short-lived tokens kept out of `localStorage`)
- [ ] {auth} {!backend} Tokens kept in memory (not `localStorage`), and signing out clears them
- [ ] {auth} {backend} **Deny by default**: every endpoint requires login unless marked public
- [ ] {auth} {backend} **Roles or permissions** for features, and **ownership checks** for every record
- [ ] {auth} {frontend} **Route guards** and hidden buttons for pages a user can't use, for a smoother experience only (the API still checks every request)
- [ ] {auth} {backend} Tests proving one user can't reach another user's data

**Read:** [Passwords & Authentication](/notes/security/passwords-and-authentication) · [Authorisation & Access Control](/notes/security/authorisation-and-access-control) · {backend} [Security & Authentication (.NET API)](/notes/dotnet-api/security-and-authentication) · {frontend} {backend} [Security & Authentication (.NET MVC)](/notes/dotnet-mvc/security-and-authentication) · {frontend} [Security & Authentication (Vue)](/notes/vue/security-and-authentication) · {frontend} [Cookies, Sessions & Storage](/notes/web-fundamentals/cookies-sessions-and-storage)

## 10. Logging, monitoring and health checks

**Why now:** You can't fix what you can't see.

Make the app **observable** before it goes live, so you can answer "what happened?" in minutes.

- [ ] {backend} **Structured logging** with sensible levels, configured per environment
- [ ] {later} {backend} A **trace / correlation ID** on every request, shown in error responses
- [ ] {later} {backend} **Security events** logged (logins, failures, access denied, admin actions); no secrets or unneeded personal data
- [ ] {backend} **Health check** endpoints for the app and its dependencies
- [ ] {later} {frontend} Front-end **error tracking** (such as Sentry) with source maps
- [ ] {later} {!backend} An **uptime check** that alerts you if the site goes down
- [ ] {later} {backend} **Metrics, traces** and **alerts** on error rate, latency and failing health checks

**Read:** {backend} [Logging (.NET API)](/notes/dotnet-api/logging) · {frontend} [Logging & Error Handling (Vue)](/notes/vue/logging-and-error-handling) · [Monitoring & Rollbacks](/notes/devops/monitoring-and-rollbacks) · {backend} [Deployment & DevOps (.NET API)](/notes/dotnet-api/deployment-and-devops) · [Logging, Monitoring & Incident Response](/notes/security/logging-monitoring-and-incident-response)

## 11. Fill in the tests

**Why now:** Confidence to change and release.

Tests have been growing since you set up CI. Now make sure every level of the pyramid is covered.

- [ ] **Unit tests** for the logic and its edge cases
- [ ] {backend} **Integration tests** for the API, against a real database if it has one (for example in a throwaway container)
- [ ] {frontend} **Component tests** for important front-end behaviour
- [ ] {backend} {!database} Tests **fake the APIs it calls** (a stub client or a mock HTTP server), so they don't depend on live services
- [ ] {api} Front-end tests **fake the API** (a stub or Mock Service Worker), so they don't depend on a live server
- [ ] {later} A few **end-to-end tests** for the critical journeys (such as signing up or the main task)
- [ ] Tests for the **unhappy paths**: invalid input, missing data, failures
- [ ] Every bug fix comes with a test that would have caught it

**Read:** [Writing Unit Tests](/notes/testing/writing-unit-tests) · [Mocks, Stubs & Fakes](/notes/testing/mocks-stubs-and-fakes) · [Integration & End-to-End Tests](/notes/testing/integration-and-end-to-end-tests) · [Coverage & What to Test](/notes/testing/coverage-and-what-to-test) · {backend} [Testing (.NET API)](/notes/dotnet-api/testing) · {frontend} {backend} [Testing (.NET MVC)](/notes/dotnet-mvc/testing) · {frontend} [Testing (Vue)](/notes/vue/testing)

## 12. Harden security

**Why now:** Close the gaps attackers look for first.

Security has been part of every stage. Now go through the common weaknesses deliberately.

- [ ] Review the app against the **OWASP Top 10**
- [ ] **HTTPS** everywhere, **HSTS**, and **security headers** including a Content Security Policy
- [ ] {backend} **CORS** limited to your own front ends
- [ ] {later} {backend} **Rate limiting** on login, sign-up, password reset and expensive endpoints
- [ ] {backend} No string-built SQL, shell commands or file paths
- [ ] {frontend} No unsafe raw HTML (such as `innerHTML`) built from user or API content
- [ ] No known vulnerable dependencies; lock files committed and CI actions pinned to versions
- [ ] {backend} Production config: debug off, API docs and admin tools not public

**Read:** [The OWASP Top 10](/notes/security/owasp-top-10) · [HTTPS & Security Headers](/notes/security/https-and-security-headers) · {backend} [Injection Attacks](/notes/security/injection-attacks) · [XSS & CSRF](/notes/security/xss-and-csrf) · {backend} [CORS & the Same-Origin Policy](/notes/web-fundamentals/cors-and-the-same-origin-policy) · [Dependencies & Supply Chain](/notes/security/dependencies-and-supply-chain) · [Web Security](/notes/web-fundamentals/web-security)

## 13. Performance and scale

**Why now:** Measure first, then optimise.

**Measure** before optimising: find the slow pages and queries, then fix those.

- [ ] {database} Database queries checked for **N+1** problems and missing **indexes**
- [ ] {database} Queries fetch only the rows and columns they need
- [ ] {frontend} Run **Lighthouse** on the main pages and fix the biggest problems (large images, unused code, layout shift)
- [ ] {later} **Caching** for data that's read often and can be slightly stale, with clear invalidation
- [ ] {later} {frontend} Code-split routes, optimised images, cached static assets, good **Core Web Vitals**
- [ ] {later} {backend} The app is **stateless**, so you can run more than one copy behind a load balancer
- [ ] {later} {backend} A load test for the busiest journeys if the requirements call for it

**Read:** {frontend} [Web Performance](/notes/web-fundamentals/web-performance) · {frontend} [Tooling & Performance (Vue)](/notes/vue/tooling-and-performance) · {backend} [Caching (.NET API)](/notes/dotnet-api/caching) · {api} [Caching Data (Vue)](/notes/vue/caching-data) · {database} [Entity Framework Core](/notes/dotnet-api/entity-framework-core) · {database} [Query Performance (PostgreSQL)](/notes/postgres/query-performance) · {backend} [Scalability](/notes/architecture/scalability) · [Big O](/notes/algorithms/big-o)

## 14. Background work, files and email

**Why now:** Most real apps need them.

Most real apps send email, accept uploads and do work that shouldn't make the user wait.

- [ ] {later} {backend} Slow or scheduled work runs in **background services**, with retries; important work survives restarts
- [ ] {files} **Email** sent through one interface, with templates, and a fake mail server in development
- [ ] {later} {files} Email sent from a **queue** with retries, and SPF, DKIM and DMARC set up for your domain
- [ ] {files} **File uploads** checked (size, type, content), renamed, and stored in **object storage** with access checks
- [ ] {later} {backend} {database} Calls to **other APIs** go through one client class each, with timeouts and retries
- [ ] {later} {backend} **Real-time** updates (WebSockets or Server-Sent Events) if the app needs them

**Read:** [Background Services](/notes/dotnet-api/background-services) · [Files & Email](/notes/dotnet-api/files-and-email) · [APIs & Real-time (.NET API)](/notes/dotnet-api/apis-and-real-time)

## 15. Privacy and data protection

**Why now:** A legal requirement for personal data.

If the app stores anything about people, or tracks them with analytics or cookies, the law has a say in how.

- [ ] {personal} Only the **personal data you need**, with a reason for each
- [ ] {personal} A **privacy notice**, and **consent** where it's needed (including non-essential cookies and analytics)
- [ ] {later} {database} {personal} Features or processes for **access, correction, export and deletion** requests
- [ ] {later} {database} {personal} **Retention rules**, enforced by a scheduled clean-up job
- [ ] {later} {database} {personal} An **audit trail** for sensitive data and admin actions
- [ ] {later} {backend} {personal} Personal data **masked** in logs and support screens; **fake data** outside production
- [ ] {later} {personal} Agreements with every third party that processes personal data (including analytics)

**Read:** [Privacy & Data Protection](/notes/security/privacy-and-data-protection) · {frontend} [Cookies, Sessions & Storage](/notes/web-fundamentals/cookies-sessions-and-storage)

## 16. Production deployment

**Why now:** Repeatable, safe releases to real users.

The skeleton has been deploying since day one. Now make deployments boring: automated, repeatable and the same in every environment.

- [ ] {later} {backend} A **Dockerfile** (multi-stage) for the API
- [ ] {later} **Infrastructure as code** for the hosting resources
- [ ] {later} **Continuous deployment** to staging on every merge, and to production with an approval step
- [ ] {database} **Database migrations** applied as a deliberate step in the pipeline
- [ ] {later} Same build promoted through environments; configuration supplied per environment

**Read:** {backend} [Docker & Containers](/notes/devops/docker-and-containers) · [CI/CD Pipelines](/notes/devops/ci-cd-pipelines) · [Monitoring & Rollbacks](/notes/devops/monitoring-and-rollbacks) · {backend} [Deployment & DevOps (.NET API)](/notes/dotnet-api/deployment-and-devops) · {frontend} [Deployment & DevOps (Vue)](/notes/vue/deployment-and-devops)

## 17. Backups and disaster recovery

**Why now:** Before real data is at stake.

Do this **before** real data goes in, not after the first accident.

- [ ] {later} {backend} Agreed **RPO** and **RTO**
- [ ] {database} Automated database backups with **point-in-time restore**, and a suitable retention period
- [ ] {later} {files} Uploaded files protected with versioning, soft delete or replication
- [ ] {later} {database} At least one **off-site, immutable, encrypted** copy, with separate access
- [ ] {database} A **restore test** done and timed, and a written **runbook**
- [ ] {later} {database} Alerts if a backup fails

**Read:** [Backups & Disaster Recovery](/notes/devops/backups-and-disaster-recovery)

## 18. Release safely and operate

**Why now:** Life after launch.

Launch is the start, not the end.

- [ ] {later} **Feature flags** to switch off risky features without a deploy
- [ ] {later} **Blue-green** or **canary** releases, and a tested **rollback**
- [ ] {later} An **on-call** rota or clear owner, and alerts that reach a person
- [ ] {later} An **incident response** plan, and blameless reviews afterwards
- [ ] {later} Release notes or a changelog for users and support staff

**Read:** [Monitoring & Rollbacks](/notes/devops/monitoring-and-rollbacks) · [Deployment & DevOps: Getting Started](/notes/devops/getting-started) · [Logging, Monitoring & Incident Response](/notes/security/logging-monitoring-and-incident-response)

## 19. Document and maintain

**Why now:** So the next person can carry on.

The app will outlive its first version. Keep it easy to understand and safe to change.

- [ ] README and ADRs kept current: setup, tests, deployment, environment variables, decisions
- [ ] {later} {backend} **API documentation** published for the people who call it
- [ ] **Dependencies updated** in small, regular steps (Dependabot or Renovate)
- [ ] {later} Code reviews keep the code **maintainable**; technical debt tracked and paid down
- [ ] Old feature flags, dead code and unused files removed

**Read:** [What Makes Code Maintainable](/notes/code-reviews/what-makes-code-maintainable) · [Evaluating Architecture](/notes/code-reviews/evaluating-architecture) · [Refactoring Step by Step](/notes/clean-code/refactoring-step-by-step) · [Dependencies & Supply Chain](/notes/security/dependencies-and-supply-chain)
