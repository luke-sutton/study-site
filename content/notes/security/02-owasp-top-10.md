# The OWASP Top 10

> **Remember:** **OWASP** (the Open Worldwide Application Security Project) publishes the **Top 10**, a list of the most common and serious categories of web application risk. The 2025 list starts with **Broken Access Control**, **Security Misconfiguration** and **Software Supply Chain Failures**. You don't need to memorise the numbers, but you should recognise each category and know its main defence.

## What the Top 10 is

OWASP is a non-profit community that produces free security guides and tools. Every few years it gathers data from thousands of real applications and publishes the **Top 10**: the kinds of weakness that turn up most often and cause the most harm.

It's **awareness**, not a complete checklist: an app can avoid all ten and still have problems. But it's the shared vocabulary of web security, and interviewers love it. For a fuller list of checks, OWASP also publishes the **ASVS** (Application Security Verification Standard) and free **Cheat Sheets** for each topic.

## The 2025 list at a glance

| # | Category | In one sentence | Main defence |
|---|---|---|---|
| A01 | **Broken Access Control** | Users can do or see things they shouldn't | Check permissions on the server for every request |
| A02 | **Security Misconfiguration** | Unsafe settings, defaults or exposed extras | Hardened, repeatable configuration; remove what you don't use |
| A03 | **Software Supply Chain Failures** | Problems in packages, build tools or pipelines you depend on | Audit, pin and update dependencies; secure CI |
| A04 | **Cryptographic Failures** | Sensitive data not protected, or protected badly | HTTPS everywhere; strong, standard algorithms; proper password hashing |
| A05 | **Injection** | Input is treated as code (SQL, commands, HTML) | Parameterised queries; encode output; avoid shells |
| A06 | **Insecure Design** | The design itself is unsafe, however well it's coded | Threat modelling; secure design patterns |
| A07 | **Authentication Failures** | Weak login, sessions or password handling | MFA, rate limiting, proven libraries |
| A08 | **Software or Data Integrity Failures** | Trusting code or data without checking it hasn't been changed | Signatures, integrity checks, safe deserialisation |
| A09 | **Security Logging & Alerting Failures** | Attacks happen and nobody notices | Log security events and alert on them |
| A10 | **Mishandling of Exceptional Conditions** | Errors leave the app in an unsafe state or leak details | Fail closed; safe error messages; handle every error path |

## A01: Broken Access Control

The most common serious problem. A user changes `/api/orders/1041` to `/api/orders/1042` and sees **someone else's order**, because the API checked they were logged in, but not that the order was **theirs**. Other examples: a hidden admin button that still works when called directly, or a user editing their own `role` field.

**Defence:** deny by default, check ownership and permissions **on the server** for every request, and test that one user can't reach another's data. **Server-Side Request Forgery** (SSRF), where an attacker makes your server fetch an internal URL, is also part of this category. See [Authorisation & Access Control](/notes/security/authorisation-and-access-control).

## A02: Security Misconfiguration

The code is fine, but the **settings** aren't: detailed error pages with stack traces in production, default admin passwords, a cloud storage bucket open to the world, directory listing switched on, missing security headers, unnecessary features enabled.

**Defence:** configuration as code (so every environment is set up the same way), minimal installs, security headers, and automated checks. See [HTTPS & Security Headers](/notes/security/https-and-security-headers).

## A03: Software Supply Chain Failures

Your app is mostly **other people's code**. A vulnerable or malicious npm/PyPI/NuGet package, a compromised build server or a tampered GitHub Action can attack you without touching your own code.

**Defence:** lock files, audit tools, automatic update PRs, fewer and better-chosen dependencies, and a locked-down CI pipeline. See [Dependencies & Supply Chain](/notes/security/dependencies-and-supply-chain).

## A04: Cryptographic Failures

Sensitive data sent over plain HTTP, passwords stored with a fast hash like MD5 or SHA-256 (or worse, encrypted or in plain text), old algorithms, hard-coded keys.

**Defence:** HTTPS everywhere, a slow password hash (Argon2, bcrypt, scrypt, PBKDF2), proven libraries rather than home-made crypto, and keys kept in a vault. See [Passwords & Authentication](/notes/security/passwords-and-authentication).

## A05: Injection

Input is mixed into something that gets **interpreted**: a SQL query, a shell command, a file path, an HTML page. The input escapes its "data" role and becomes **code**. Cross-site scripting (XSS) is a kind of injection into HTML.

**Defence:** parameterised queries, no shell commands built from input, and output encoding. See [Injection Attacks](/notes/security/injection-attacks) and [XSS & CSRF](/notes/security/xss-and-csrf).

## A06: Insecure Design

Flaws in the **idea**, not the code: a password reset that asks "what's your favourite colour?", a checkout that trusts the price sent by the browser, no limit on how many gift-card codes someone can try.

**Defence:** think about misuse during design ([threat modelling](/notes/security/getting-started)), limits on business actions, and security requirements written down alongside features.

## A07: Authentication Failures

Allowing unlimited password guesses, weak or breached passwords, session IDs in URLs, sessions that never expire, or a "remember me" token that can be guessed.

**Defence:** MFA, rate limiting and lockouts, checking new passwords against breach lists, secure session cookies, and a well-tested library or identity provider.

## A08: Software or Data Integrity Failures

Trusting something without checking that it hasn't been **tampered with**: auto-updates without signature checks, loading scripts from a CDN without integrity checks, or **insecure deserialisation**, where data from a user chooses which objects the server creates.

**Defence:** signed packages and updates, Subresource Integrity (`integrity="sha384-…"`) on third-party scripts, and never deserialising untrusted data into arbitrary types (see [Serialisation & Deserialisation](/notes/dotnet-api/serialisation-and-deserialisation)).

## A09: Security Logging & Alerting Failures

Attackers often probe a system for **weeks** before they succeed. Without logs of failed logins, access-denied errors and admin actions, or without anyone **alerted** when they spike, nobody notices.

**Defence:** log security-relevant events, keep logs safe from tampering, and alert on unusual patterns. See [Logging, Monitoring & Incident Response](/notes/security/logging-monitoring-and-incident-response).

## A10: Mishandling of Exceptional Conditions

New in 2025. What happens when something **goes wrong**? A permission check that throws an exception and is caught by a `catch` that lets the request continue; an error page that prints the SQL query and connection string; a half-finished transaction that leaves money in two accounts.

**Defence:** **fail closed** (deny when unsure), show users a generic message and log the details, use transactions, and test the error paths as well as the happy ones.

## How to use the list

- **Learning:** work through each category and its defence; most of this topic's pages map to one or two of them.
- **Reviewing code:** ask "could any of the ten happen here?" (see [Code Reviews](/notes/code-reviews)).
- **Interviews:** be able to name a few categories and give a real example and defence for each.

> **Note:** The order changes between editions (2017, 2021, 2025) as the data changes. Injection was number 1 for years; better frameworks pushed it down, and access control rose to the top. Learn the **ideas**, not the numbers.

## Quick recap

- OWASP's Top 10 lists the most common, most harmful categories of web risk.
- 2025: Broken Access Control, Security Misconfiguration, Software Supply Chain Failures, Cryptographic Failures, Injection, Insecure Design, Authentication Failures, Software or Data Integrity Failures, Security Logging & Alerting Failures, Mishandling of Exceptional Conditions.
- Each has a main defence: server-side permission checks, hardened config, managed dependencies, proper crypto, parameters and encoding, threat modelling, MFA and rate limits, integrity checks, logging and alerts, failing closed.
- It's awareness, not a full checklist; OWASP ASVS and the Cheat Sheets go deeper.
