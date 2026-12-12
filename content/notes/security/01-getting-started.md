# Getting Started with Security

> **Remember:** Security means keeping data **confidential**, **correct** and **available** to the right people. Think like an attacker: **never trust input**, give everything the **least privilege** it needs, add **several layers** of defence, and make the **safe choice the default**. Most breaches come from a handful of well-known mistakes, so learning those covers most of the risk.

## Why every developer needs this

Security isn't a separate job done by someone else at the end. The person writing the login form, the SQL query or the file upload decides whether it's safe. Attackers don't need a clever new trick; they scan the internet for **common mistakes**: a query built from user input, an admin page without a permission check, a password committed to Git.

The good news: a short list of habits prevents most of them. This topic covers those habits, in plain language, with examples in JavaScript, Python and C#.

## What are we protecting? The CIA triad

| Goal | Means | Broken when… |
|---|---|---|
| **Confidentiality** | Only the right people can **see** data | Customer emails leak; anyone can read another user's orders |
| **Integrity** | Only the right people can **change** data, and changes are correct | Someone changes a price, or their own account to "admin" |
| **Availability** | The system works when people need it | The site is flooded with requests, or ransomware locks the database |

Every security problem damages at least one of these. Asking "which of the three could this break?" is a quick way to judge a risk.

## Thinking like an attacker

Developers naturally think about the **happy path**: the user types their name, presses Save, it works. Attackers think about everything **else**:

- What if the "name" is 10 MB long, or contains `<script>` or `'; DROP TABLE users; --`?
- What if I change `/orders/41` to `/orders/42` in the address bar?
- What if I call the API directly and skip the front end's checks?
- What if I send the same request 10,000 times a minute?

> **Tip:** For any feature, ask: **who** could misuse it, **what** would they gain, and **what stops them**? If the answer to the last one is "the front end", nothing stops them.

### Threat modelling in four questions

**Threat modelling** is doing that thinking on purpose, before you build. It doesn't need special tools. Answer four questions, ideally as a team at a whiteboard:

1. **What are we building?** Sketch the parts and how data flows between them (browser → API → database → email service).
2. **What can go wrong?** At each arrow and box: could someone read it, change it, pretend to be someone else, or overload it?
3. **What are we going to do about it?** Fix it, reduce it, or knowingly accept it.
4. **Did we do a good job?** Review it when the design changes.

## Core principles

| Principle | In plain words | Example |
|---|---|---|
| **Never trust input** | Anything from outside can be malicious | Validate on the server; use parameterised queries |
| **Least privilege** | Give each person and program only the access it needs | The web app's database user can't drop tables |
| **Defence in depth** | Several layers, so one failure isn't a disaster | Validation **and** parameterised queries **and** a restricted DB user |
| **Secure by default** | The easy, default option is the safe one | New endpoints require login unless marked public |
| **Fail securely** | When something breaks, deny access rather than allow it | If the permission check throws, return 403, not the data |
| **Keep it simple** | Complex code hides bugs | One well-tested login system, not three |
| **Don't roll your own crypto** | Use proven libraries | `bcrypt`/Argon2 for passwords, not your own hashing scheme |

## The attack surface

Your **attack surface** is every way in: every URL, form, API endpoint, file upload, open port, admin panel and third-party package. A smaller surface means fewer places to get wrong:

- remove endpoints, features and packages you don't use,
- don't expose admin tools or databases to the internet,
- turn off detailed error pages and API docs in production.

## Security is a habit, not a phase

| When | Habit |
|---|---|
| Designing | Threat model the feature; decide who may do what |
| Coding | Validate input, encode output, check permissions, use parameters |
| Reviewing | Look for the common mistakes (see [Code Reviews](/notes/code-reviews)) |
| Building | Scan dependencies and secrets in CI |
| Running | Log security events, patch quickly, have a plan for incidents |

## What this topic covers

| Page | You'll learn |
|---|---|
| [The OWASP Top 10](/notes/security/owasp-top-10) | The ten most common categories of web security risk |
| [Passwords & Authentication](/notes/security/passwords-and-authentication) | Hashing passwords, sessions, cookies, MFA and tokens |
| [Authorisation & Access Control](/notes/security/authorisation-and-access-control) | Checking who may do what, and the bugs that let people see others' data |
| [Injection Attacks](/notes/security/injection-attacks) | SQL, command and path injection, and how parameters stop them |
| [XSS & CSRF](/notes/security/xss-and-csrf) | Attacks through the browser, and how encoding, cookies and tokens stop them |
| [Secrets & Configuration](/notes/security/secrets-and-configuration) | Keeping keys and passwords out of code |
| [HTTPS & Security Headers](/notes/security/https-and-security-headers) | Encrypting traffic and telling browsers to protect your users |
| [Dependencies & Supply Chain](/notes/security/dependencies-and-supply-chain) | Keeping the packages you install safe |
| [Privacy & Data Protection](/notes/security/privacy-and-data-protection) | Personal data, GDPR principles, retention, deletion and audit trails |
| [Logging, Monitoring & Incident Response](/notes/security/logging-monitoring-and-incident-response) | Spotting attacks and knowing what to do when something goes wrong |
| [Interview Questions](/notes/security/interview-questions) | Common security questions and short answers |

> **Note:** Web Fundamentals has a one-page overview in [Web Security & Performance](/notes/web-fundamentals/security-and-performance), and the framework details live in [.NET Security & Authentication](/notes/dotnet/security-and-authentication) and [Vue Security & Authentication](/notes/vue/security-and-authentication).

## Quick recap

- Security protects **confidentiality**, **integrity** and **availability**.
- Think about misuse, not just the happy path; the front end never stops an attacker.
- Threat model with four questions: what are we building, what can go wrong, what will we do, did we do a good job?
- Principles: never trust input, least privilege, defence in depth, secure by default, fail securely.
- Shrink the attack surface, and build security into every stage, not just the end.
