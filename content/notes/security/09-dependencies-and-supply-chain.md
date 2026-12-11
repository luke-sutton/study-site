# Dependencies & Supply Chain

> **Remember:** Most of your app is **other people's code**: packages, their dependencies, build tools, base images and CI actions. That's your **supply chain**. Commit **lock files**, install with `npm ci` (or equivalent), **audit** for known vulnerabilities in CI, let **Dependabot or Renovate** open update PRs, choose packages carefully, and pin CI actions and Docker images. Fewer dependencies means fewer ways in.

## Why it matters

A small Vue app can pull in **hundreds** of npm packages; you chose maybe 20, and they chose the rest. Any one of them can:

- have a **known vulnerability** (a CVE) that attackers scan for,
- be **taken over**: a maintainer's account is hacked and a malicious version is published,
- be a **fake**: a package with a name one typo away from a popular one (`reqeusts` instead of `requests`),
- run code **when installed**: npm `postinstall` scripts run on your laptop and your CI server.

Real incidents have stolen cloud keys from CI servers, hidden cryptocurrency miners in popular packages, and planted a backdoor in a compression library (`xz`) used by Linux servers. OWASP now ranks **Software Supply Chain Failures** third in its Top 10.

## Lock files: install exactly what you tested

`package.json` usually allows a **range** (`"vue": "^3.5.0"` means any 3.x from 3.5.0). Without a lock file, two installs a week apart can get **different** code.

| Ecosystem | Lock file | Install exactly what's locked |
|---|---|---|
| npm | `package-lock.json` | `npm ci` |
| pnpm / Yarn | `pnpm-lock.yaml` / `yarn.lock` | `pnpm install --frozen-lockfile` / `yarn install --immutable` |
| Python (uv, Poetry, pip-tools) | `uv.lock` / `poetry.lock` / pinned `requirements.txt` | `uv sync --locked` / `poetry install` / `pip install -r requirements.txt` |
| .NET | `packages.lock.json` (opt in) | `dotnet restore --locked-mode` |

- **Commit** the lock file.
- In CI, use the "exactly what's locked" command, so a build fails rather than silently picking up a new version.
- Review lock-file changes in pull requests: a surprise new package deserves a question.

## Finding known vulnerabilities

Each ecosystem has an audit command that checks your dependencies against public vulnerability databases:

```bash
npm audit                                          # JavaScript
npm audit --audit-level=high                       # fail only on high/critical (handy in CI)

pip-audit                                          # Python (pip install pip-audit)

dotnet list package --vulnerable --include-transitive   # .NET, including indirect packages
```

Run them **in CI on every pull request** and on a schedule (new vulnerabilities are found in old versions every day). GitHub's **Dependabot alerts**, Snyk and similar services do this continuously.

### Reading an audit report

Not every finding is an emergency. Ask:

1. **How severe?** Critical and high first.
2. **Is it reachable?** A bug in a development-only tool that never sees user input is lower risk than one in your web server.
3. **Is there a fix?** Usually a newer version. `npm audit fix` applies safe upgrades; bigger jumps need testing.
4. **If there's no fix**, can you avoid the vulnerable feature, swap the package, or accept the risk for now (and write down why)?

> **Warning:** Don't run `npm audit fix --force` blindly. It can jump major versions and break your app. Read what it wants to change.

## Keeping up to date

Small, regular updates are far safer than one giant upgrade every two years. Let a bot open the pull requests, and let CI test them:

```yaml
# .github/dependabot.yml
version: 2
updates:
  - package-ecosystem: npm
    directory: /
    schedule:
      interval: weekly
    groups:
      minor-and-patch:
        update-types: [minor, patch]   # one PR for all the small updates
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
```

**Renovate** is a popular alternative with more options. Either way, good automated tests are what make merging updates quick and safe (see [Testing](/notes/testing)).

## Choosing a package

Before adding a dependency, spend two minutes checking it:

| Check | Good sign |
|---|---|
| Do I need it? | Not for something the language now does itself (`left-pad`, `is-even`, date formatting with `Intl`) |
| The exact name | Copied from the official docs, not typed from memory (typosquatting) |
| Maintenance | Recent releases, issues answered, more than one maintainer |
| Popularity | Widely used (but popular packages are attacked too) |
| Its own dependencies | A small tree; check with `npm ls <package>` |
| Install scripts | Few or none; you can install with `npm ci --ignore-scripts` where possible |
| Licence | Compatible with your project |

## Securing the build pipeline

Your CI server holds your most powerful secrets (deploy keys, cloud credentials), so it's an attractive target:

- **Pin third-party actions to a full commit SHA**, not a tag that can be moved:

```yaml
# ✗ the tag can be changed to point at different code
- uses: some-org/some-action@v2
# ✓ this exact, reviewed code
- uses: some-org/some-action@8f4b7f84864484a7bf31766abe9204da3cbe65b3   # v2.1.0
```

- Give workflows the **least permissions** they need (`permissions: contents: read` at the top), and expose secrets only to the jobs that use them.
- Don't run workflows with secrets on pull requests from **forks**.
- Pin **Docker base images** to a version (or a digest), use small official images, and rebuild regularly to pick up patches.
- Protect the main branch: required reviews and passing checks before merging.

See [CI/CD Pipelines](/notes/devops/ci-cd-pipelines) in Deployment & DevOps.

## Integrity and provenance

- **Subresource Integrity**: if you load a script from a CDN, add its hash so the browser refuses a changed file:

```html
<script src="https://cdn.example.com/lib@1.2.3/lib.min.js"
        integrity="sha384-…" crossorigin="anonymous"></script>
```

- **SBOM** (Software Bill of Materials): a list of every component in your build (tools such as Syft or `dotnet CycloneDX` create one). When the next big vulnerability is announced, you can answer "are we affected?" in minutes.
- **Signed packages and provenance**: npm can show which repository and build produced a package (`npm audit signatures`); NuGet packages are signed.

## Quick recap

- Your supply chain is every package, tool, image and action you depend on.
- Commit lock files; install with `npm ci` / locked modes in CI.
- Run `npm audit`, `pip-audit` or `dotnet list package --vulnerable` in CI and on a schedule; judge findings by severity and reachability.
- Automate small updates with Dependabot or Renovate, backed by good tests.
- Check packages before adding them: real need, exact name, maintenance, dependencies, install scripts.
- Lock down CI: pin actions to SHAs, least permissions, careful secrets; pin base images.
- SRI for CDN scripts; an SBOM to answer "are we affected?" quickly.
