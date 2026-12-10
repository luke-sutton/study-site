# CI/CD Pipelines

> **Remember:** **Continuous integration (CI)** automatically installs, lints, tests and builds your code on **every push and pull request**, and blocks merging if anything fails. **Continuous delivery / deployment (CD)** takes every change that passes and releases it (with a button press, or automatically). A **pipeline** is a file in your repository that describes these steps.

## CI: test every change

Without CI, broken code gets merged because someone forgot to run the tests, or they passed on their machine only. With CI, a fresh machine runs the same checks on **every** push:

```text
push / pull request → install → lint → test → build → ✅ or ❌ shown on the pull request
```

Combine it with **branch protection** ("the CI check must pass before merging into `main`") and the main branch stays working.

## CD: release every passing change

| Term | Means |
|---|---|
| **Continuous delivery** | every change that passes CI **can** be released at any moment; a person presses the button |
| **Continuous deployment** | every change that passes CI **is** released automatically |

Either way, releasing becomes a routine, boring, automated step instead of a stressful manual one, so you release small changes often.

## A GitHub Actions example

GitHub Actions pipelines (called **workflows**) are YAML files in `.github/workflows/`. This one runs on every push and pull request to `main`:

```yaml
# .github/workflows/ci.yml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm

      - run: npm ci
      - run: npm run lint
      - run: npm test
      - run: npm run build
```

| Part | Means |
|---|---|
| `on:` | what **triggers** the workflow: pushes, pull requests, a schedule, a button |
| `jobs:` | one or more jobs; each runs on a fresh virtual machine (`runs-on`) |
| `steps:` | the commands, in order; if one fails (non-zero exit code), the job fails |
| `uses:` | a reusable **action**, e.g. check out the code or install Node |
| `run:` | a shell command |

The same idea works for any language: swap `setup-node` for `actions/setup-python`, `actions/setup-dotnet` or a macOS runner with Xcode for Swift, and swap the commands for `pytest`, `dotnet test` or `swift test`.

## Adding a deploy step

A second job can deploy, but only after the tests pass and only from `main`:

```yaml
  deploy:
    needs: test                      # wait for the test job to succeed
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production          # optional: require approval, use production secrets
    steps:
      - uses: actions/checkout@v4
      - run: npm ci && npm run build
      - run: npx netlify-cli deploy --prod --dir=dist
        env:
          NETLIFY_AUTH_TOKEN: ${{ secrets.NETLIFY_AUTH_TOKEN }}
          NETLIFY_SITE_ID: ${{ secrets.NETLIFY_SITE_ID }}
```

Secrets are added in the repository's **Settings → Secrets and variables → Actions**, and read with `${{ secrets.NAME }}`. They're hidden in the logs. Many hosts (Netlify, Vercel, Render) can also deploy automatically when you connect the repository, with no workflow file needed.

## What a good pipeline does

| Step | Why |
|---|---|
| **Install from the lock file** (`npm ci`, `pip install -r`) | the exact tested versions |
| **Lint and format check** | style and likely bugs caught automatically |
| **Unit and integration tests** | behaviour checked on every change |
| **Build** | proves it compiles and bundles |
| **Security checks** (`npm audit`, Dependabot, CodeQL) | known vulnerable packages flagged |
| **Deploy** the artefact you built | to staging, then production |
| **Smoke test** after deploying | a quick check that the live site responds |

Keep the pipeline **fast** (under about ten minutes) with caching and parallel jobs, or people stop waiting for it.

## Other CI services

GitLab CI (`.gitlab-ci.yml`), Azure Pipelines, Bitbucket Pipelines, CircleCI and Jenkins all follow the same model: a file in the repository lists jobs and steps that run on every change.

## Quick recap

- CI: install, lint, test and build on every push and pull request; block merges on failure.
- Continuous delivery: always releasable; continuous deployment: released automatically.
- GitHub Actions: YAML in `.github/workflows/`, with triggers, jobs and steps.
- Store tokens in CI secrets; deploy only from `main`, after tests pass.
