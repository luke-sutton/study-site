# Interview Questions

> **Remember:** Security interviews check that you know the **common attacks**, the **standard defences**, and how you'd **think** about a new feature. Answer with a real example and the fix: "SQL injection: input changes the query; use parameterised queries."

## Fundamentals

### What is the CIA triad?
**Confidentiality** (only the right people see data), **integrity** (only the right people change it, correctly) and **availability** (it works when needed). Every security problem harms at least one. → [Getting Started](/notes/security/getting-started)

### What is the principle of least privilege?
Give each user, service and key only the access it needs, and no more. For example, the web app's database user can read and write its tables but can't drop them, so a bug can do less damage.

### What is defence in depth?
Several independent layers of protection, so one failure isn't a disaster: input validation **and** parameterised queries **and** a restricted database user **and** monitoring.

### What is threat modelling?
Thinking about how a feature could be attacked, before building it. Four questions: what are we building, what can go wrong, what will we do about it, and did we do a good job?

### Name some items from the OWASP Top 10.
Broken access control, security misconfiguration, software supply chain failures, cryptographic failures, injection, insecure design, authentication failures, integrity failures, logging and alerting failures, and mishandling exceptional conditions (2025). → [The OWASP Top 10](/notes/security/owasp-top-10)

## Authentication & authorisation

### What's the difference between authentication and authorisation?
Authentication proves **who** you are (fails with 401). Authorisation decides **what** you may do (fails with 403). → [Passwords & Authentication](/notes/security/passwords-and-authentication)

### How should passwords be stored?
As a **salted, slow hash** using Argon2, bcrypt, scrypt or PBKDF2, compared in constant time. Never plain text, never encrypted, never a fast hash like MD5 or SHA-256 on its own.

### Why add a salt?
So identical passwords get different hashes. One guess can't crack many accounts at once, and pre-computed tables of hashes are useless.

### Hashing vs encryption?
Hashing is **one-way**: you can't get the input back, which is right for passwords. Encryption is **two-way** with a key, which is right for data you need to read again, like a stored API token for a third-party service.

### How do you protect a login form from brute force?
Rate limiting per account and per IP, temporary lockouts or delays, MFA, checking passwords against breach lists, and the same error message for a wrong email or a wrong password.

### What cookie flags should a session cookie have?
`HttpOnly` (no JavaScript access), `Secure` (HTTPS only), `SameSite=Lax` or `Strict` (not sent on cross-site requests), and a sensible expiry.

### What is an IDOR?
An **Insecure Direct Object Reference**: changing an ID in a request (`/orders/1042`) gives access to someone else's record because the server doesn't check ownership. Fix it by checking ownership on every request, or filtering queries by the current user. → [Authorisation & Access Control](/notes/security/authorisation-and-access-control)

### Is hiding the admin button enough?
No. The front end can't enforce anything; anyone can call the API directly. The server must check permissions on every request.

### What's wrong with storing a JWT in `localStorage`?
Any script on the page can read it, so a single XSS bug lets an attacker steal it. Prefer `HttpOnly` cookies, or keep the token in memory with short lifetimes.

## Attacks

### What is SQL injection and how do you prevent it?
User input is joined into a SQL string and changes the query's meaning (`' OR '1'='1`). Prevent it with **parameterised queries** (ORMs do this unless you write raw SQL with string joining), plus least-privilege database users. → [Injection Attacks](/notes/security/injection-attacks)

### What is XSS?
**Cross-site scripting**: an attacker's script runs on your page in other users' browsers, because input was rendered as HTML. Prevent it with output encoding (the framework default), avoiding `innerHTML`/`v-html`/`Html.Raw` with untrusted data, sanitising rich text, and a Content Security Policy. → [XSS & CSRF](/notes/security/xss-and-csrf)

### What is CSRF?
**Cross-site request forgery**: another site makes a logged-in user's browser send a request to your site, with their cookies attached. Prevent it with `SameSite` cookies, anti-forgery tokens, and no state changes on `GET`.

### Does CORS protect my API?
Not really. CORS **relaxes** the browser's same-origin policy so chosen sites can read your responses. It doesn't stop requests being sent, and non-browser clients ignore it. Authentication and authorisation protect the API.

### What is SSRF?
**Server-side request forgery**: the attacker makes your server fetch a URL of their choice, often an internal address or the cloud metadata service. Allow-list destinations and block private IP ranges.

### What is path traversal?
Using `../` in a file name to read files outside the intended folder. Resolve the full path and check it's inside the folder, or better, use generated file names.

### What is insecure deserialisation?
Deserialising untrusted data in a way that lets the data choose which types or code to run (for example Newtonsoft's `TypeNameHandling`, Python's `pickle`). Only deserialise untrusted input into fixed, simple DTOs.

### What does GDPR mean for developers?
Collect only the personal data you need, with a lawful reason; keep it secure; delete it when it's no longer needed (automated retention); support access, correction, export and deletion requests; keep audit trails; mask personal data in logs; and report serious breaches within 72 hours. → [Privacy & Data Protection](/notes/security/privacy-and-data-protection)

## Operations

### Where should secrets live?
Not in code or Git. Use environment variables or a vault (Key Vault, Secrets Manager) in production, User Secrets or a gitignored `.env` locally, and CI secrets in pipelines. → [Secrets & Configuration](/notes/security/secrets-and-configuration)

### A developer pushed an API key to GitHub. What do you do?
**Rotate** it immediately (create a new one, deploy it, revoke the old one), check the provider's logs for misuse, then clean the history. Deleting the commit alone doesn't help; bots find keys within minutes.

### What does HSTS do?
Tells the browser to use only HTTPS for your site for a set time, so even the first request isn't sent over plain HTTP where it could be intercepted. → [HTTPS & Security Headers](/notes/security/https-and-security-headers)

### Which security headers would you add?
`Strict-Transport-Security`, `Content-Security-Policy` (including `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `Referrer-Policy` and `Permissions-Policy`, and remove `Server`/`X-Powered-By`.

### How do you manage vulnerable dependencies?
Lock files with `npm ci`-style installs, audit tools (`npm audit`, `pip-audit`, `dotnet list package --vulnerable`) in CI, Dependabot or Renovate for regular updates, careful choice of new packages, and pinned CI actions. → [Dependencies & Supply Chain](/notes/security/dependencies-and-supply-chain)

### What should and shouldn't be logged?
Log security events (logins, failures, access denials, admin actions) with user ID, time, IP and trace ID. Never log passwords, tokens, keys, card numbers or unnecessary personal data. → [Logging, Monitoring & Incident Response](/notes/security/logging-monitoring-and-incident-response)

### What do you do in a security incident?
Contain it (disable accounts, revoke keys), remove the cause and rotate secrets, recover, notify the people affected and the regulator if required (72 hours under GDPR), and hold a blameless review to stop it happening again.

## Quick recap

- CIA triad, least privilege, defence in depth, threat modelling, OWASP Top 10.
- AuthN (401) vs AuthZ (403); salted slow password hashes; MFA and rate limits; secure cookies; IDOR and server-side checks.
- SQL injection → parameters; XSS → encoding, sanitising, CSP; CSRF → SameSite and tokens; SSRF, path traversal, insecure deserialisation.
- Secrets out of Git and rotated on leak; HTTPS, HSTS and security headers; managed dependencies; security logging and an incident plan.
