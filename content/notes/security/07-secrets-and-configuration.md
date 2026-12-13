# Secrets & Configuration

> **Remember:** A **secret** is anything that grants access: passwords, API keys, connection strings, signing keys. Keep secrets **out of source code and Git**, load them from **environment variables** or a **vault**, give each one the **least privilege** it needs, and **rotate** any secret that leaks (deleting the commit isn't enough). The front end can't keep a secret, ever.

## What counts as a secret?

| Secret | Why it matters |
|---|---|
| Database connection strings with passwords | Full access to your data |
| API keys (payments, email, AI services, maps) | Someone else spends your money or sends email as you |
| JWT signing keys, cookie encryption keys | Anyone with them can create valid logins |
| Cloud credentials (AWS keys, Azure service principals) | Can create servers, read storage, run up huge bills |
| OAuth **client secrets**, webhook signing secrets | Impersonate your app |
| Private keys and certificates | Decrypt traffic or sign as you |

**Not** secret: the API's public URL, a publishable key (Stripe `pk_…`), feature switches. Those are just configuration.

## Never commit secrets

Git remembers **everything**. A key committed and deleted in the next commit is still in the history, in every clone, and in any fork. Bots scan public repositories for keys within **minutes** of a push.

- Add files that hold local secrets to `.gitignore` **before** you create them:

```bash
# .gitignore
.env
.env.*.local
*.pem
appsettings.Development.local.json
```

- Commit a **`.env.example`** with the variable names and fake values, so others know what to set:

```bash
# .env.example
DATABASE_URL=postgres://user:password@localhost:5432/shop
PAYMENTS_API_KEY=sk_test_replace_me
```

- Turn on **secret scanning**: GitHub's push protection blocks pushes containing known key formats; tools such as **gitleaks** and **trufflehog** run in CI or as a pre-commit hook.

## If a secret leaks

1. **Rotate it straight away**: create a new key, deploy it, and **revoke** the old one. This is the step that actually fixes the problem.
2. Check the provider's logs for use of the old key while it was exposed.
3. Then clean it out of the history if you want (`git filter-repo`, or GitHub's support for cached views), but treat the secret as **known to attackers** regardless.

> **Warning:** Making a public repository private, or deleting the commit, does **not** un-leak a secret. Rotate it.

## Loading secrets at run time

The code should **read** a secret when it starts, from outside the codebase, and fail clearly if it's missing:

```js
function requireEnv(name) {
  const value = process.env[name]
  if (!value) throw new Error(`Missing environment variable ${name}`)   // fail at start-up
  return value
}

const apiKey = requireEnv('PAYMENTS_API_KEY')
console.log(`Payments key loaded (${apiKey.length} characters)`)   // never print the key itself
```

```python
import os


def require_env(name):
    value = os.environ.get(name)
    if not value:
        raise RuntimeError(f"Missing environment variable {name}")   # fail at start-up
    return value


api_key = require_env("PAYMENTS_API_KEY")
print(f"Payments key loaded ({len(api_key)} characters)")   # never print the key itself
```

```csharp
static string RequireEnv(string name) =>
    Environment.GetEnvironmentVariable(name) is { Length: > 0 } value
        ? value
        : throw new InvalidOperationException($"Missing environment variable {name}"); // fail at start-up

string apiKey = RequireEnv("PAYMENTS_API_KEY");
Console.WriteLine($"Payments key loaded ({apiKey.Length} characters)"); // never print the key itself
```

Where the value comes from depends on where the code runs:

| Where | Use |
|---|---|
| Your laptop | A gitignored `.env` file, or **.NET User Secrets** |
| CI (GitHub Actions) | **Repository or environment secrets**: `${{ secrets.PAYMENTS_API_KEY }}` |
| A server or container | Environment variables set by the platform (App Service settings, Kubernetes Secrets, Docker secrets) |
| Larger systems | A **vault**: Azure Key Vault, AWS Secrets Manager, Google Secret Manager, HashiCorp Vault |

See [Environment Variables & PATH](/notes/command-line/environment-variables-and-path) for how environment variables work, and [Configuration & Environment Variables](/notes/dotnet-api/configuration-and-environment-variables) for ASP.NET Core.

### Why a vault?

Environment variables are a big step up from code, but anyone who can see the server's settings can see them. A **vault**:

- stores secrets **encrypted**, with an **audit log** of who read what,
- gives access to **identities** (the app's managed identity) instead of another password,
- makes **rotation** easier: update the vault, and apps pick up the new value.

## Keep secrets out of URLs

Never put a secret in a URL: not an API key (`?api_key=…`), a password, a session ID or an access token. URLs are copied to far more places than request bodies or headers:

- **server and proxy logs** (most log every URL by default),
- the **browser history** and bookmarks,
- the **`Referer` header**, which can send the full URL to the next site the user visits,
- screenshots, shared links and analytics tools.

Send secrets in a **header** instead (`Authorization: Bearer …` or the provider's key header) or in the body of a `POST`. If a provider's API only accepts a key in the query string, call it from your server, never the browser, and make sure that URL isn't logged.

> **Note:** One-off links such as password-reset or email-confirmation links are the exception: they have to carry a token. Make those tokens random, single-use and short-lived (see [Password reset](/notes/security/passwords-and-authentication#password-reset)).

## Least privilege for secrets

Each secret should be able to do **as little as possible**:

- separate keys for **development, staging and production**, so a leaked test key can't touch real data,
- **restricted** API keys where the provider allows it (read-only, one domain, one IP range),
- a **different database user** per app, with only the permissions it needs,
- **short-lived** credentials where possible (cloud identities and tokens that expire in an hour, rather than keys that last for ever).

## The front end can't keep a secret

Everything sent to a browser or bundled into a mobile app can be **read** by the user. Minified code, environment variables in Vite (`VITE_…`), obfuscation: none of these hide anything.

If the front end needs a secret service (sending email, calling an AI API, a payment):

```text
Browser ──▶ your API (holds the secret, checks the user, limits usage) ──▶ third-party service
```

Your API also lets you add rate limits and permission checks, so nobody can use **your** key for **their** purposes. See [Environment Variables & Configuration](/notes/vue/environment-variables-and-configuration) in Vue.

## Secure configuration in general

Secrets are one part of **configuration**. The rest matters too (OWASP's "Security Misconfiguration"):

| Setting | Safe production value |
|---|---|
| Detailed error pages / debug mode | **Off** (`ASPNETCORE_ENVIRONMENT=Production`, `DEBUG=False`, `NODE_ENV=production`) |
| API docs and admin tools | Off, or behind login |
| Default passwords on databases, dashboards, routers | Changed (or the account removed) |
| Cloud storage buckets | Private unless deliberately public |
| CORS | Only your own front-end origins, not `*` with credentials |
| Unused features, ports and sample apps | Removed |

Keep configuration **in code** (infrastructure as code, Dockerfiles, pipeline files) so every environment is set up the same way, and reviewed like any other change.

## Quick recap

- Secrets grant access: passwords, keys, connection strings, signing keys.
- Never commit them: `.gitignore`, `.env.example`, secret scanning in CI.
- If one leaks, **rotate** it first; deleting the commit doesn't help.
- Read secrets at start-up from environment variables or a vault, and fail clearly if missing. Never log them.
- Keep secrets out of URLs (logs, history, `Referer`); send them in a header or body.
- Least privilege: separate keys per environment, restricted keys, short-lived credentials.
- The front end can't hide anything; call your own API, which holds the secret.
- Production config: debug off, no default passwords, private storage, tight CORS.
