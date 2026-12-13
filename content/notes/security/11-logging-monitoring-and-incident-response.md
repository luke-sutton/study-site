# Logging, Monitoring & Incident Response

> **Remember:** You can't stop every attack, so you must be able to **notice** one and **respond**. Log **security events** (logins, failures, permission denials, admin actions) with who, what, when and where, but **never** secrets or unnecessary personal data. **Alert** on unusual patterns, show users **generic errors** while logging the details, and have an **incident plan**: contain, rotate, investigate, fix, tell the people affected, and learn from it.

## Why it matters

Studies of real breaches keep finding the same thing: attackers were inside for **weeks or months** before anyone noticed, and often it was an outsider who told the company. Good logging and monitoring shrink that window from months to minutes. OWASP lists **Security Logging & Alerting Failures** in its Top 10.

## What to log

Log events that help you spot and investigate attacks:

| Event | Example fields |
|---|---|
| Login success and **failure** | user or email tried, IP address, user agent, reason ("bad password", "locked") |
| Logout, password change, password reset, MFA changes | user ID, IP |
| **Access denied** (401, 403) | user ID, the resource they tried, IP |
| Validation failures **at volume** | endpoint, IP, count |
| Admin and high-value actions | who, what changed, old/new values (not secrets) |
| Changes to permissions and roles | who granted what to whom |
| Rate-limit and lockout triggers | IP, account |
| Application errors (5xx) | error type, a reference ID, the request's trace ID |

Each entry needs **who** (user ID), **what**, **when** (UTC timestamp), **where from** (IP, device) and a **correlation/trace ID** to tie it to the rest of the request. Use structured logs (see [Errors & Logging](/notes/dotnet-api/errors-and-logging) in .NET).

## What never to log

| Don't log | Log instead |
|---|---|
| Passwords (even wrong ones: they're often a typo of the real one) | "bad password" |
| Session IDs, tokens, API keys, `Authorization` headers | The user ID, or the last 4 characters |
| Full card numbers, bank details | The last 4 digits |
| Personal data you don't need | An ID you can look up when necessary |

Logs are copied to many systems and kept for months. A log full of tokens is as valuable to an attacker as the database. Data-protection laws such as **GDPR** apply to logs too.

## Log injection

If you log input exactly as typed, an attacker can add a **newline** and forge a whole extra log line, hiding their tracks or framing someone else:

```js
const username = 'ann\n2026-03-01 09:30 INFO Login succeeded for admin'   // typed by an attacker

// ✗ the newline lets the attacker add a fake line to the log
console.log(`WARN Login failed for ${username}`)

// ✓ replace line breaks (and other control characters) before logging
const safeForLog = (text) => text.replace(/[\x00-\x1f]/g, '_')
console.log(`WARN Login failed for ${safeForLog(username)}`)
```

```python
import re

username = "ann\n2026-03-01 09:30 INFO Login succeeded for admin"   # typed by an attacker

# ✗ the newline lets the attacker add a fake line to the log
print(f"WARN Login failed for {username}")


# ✓ replace line breaks (and other control characters) before logging
def safe_for_log(text):
    return re.sub(r"[\x00-\x1f]", "_", text)


print(f"WARN Login failed for {safe_for_log(username)}")
```

```csharp
using System.Text.RegularExpressions;

string username = "ann\n2026-03-01 09:30 INFO Login succeeded for admin";   // typed by an attacker

// ✗ the newline lets the attacker add a fake line to the log
Console.WriteLine($"WARN Login failed for {username}");

// ✓ replace line breaks (and other control characters) before logging
static string SafeForLog(string text) => Regex.Replace(text, @"[\x00-\x1f]", "_");
Console.WriteLine($"WARN Login failed for {SafeForLog(username)}");
```

Output of the unsafe line, which looks like **two** real entries:

```text
WARN Login failed for ann
2026-03-01 09:30 INFO Login succeeded for admin
```

**Structured (JSON) logging** avoids most of this, because values are stored as escaped fields rather than pasted into a line of text. If you view logs in a web dashboard, make sure it **encodes** them too, or a logged `<script>` becomes XSS against your own admins.

## Protecting the logs

- Send logs **off the server** to a central system (Application Insights, Datadog, Elastic, CloudWatch), so an attacker who gets onto the server can't quietly delete them.
- Limit who can **read** logs, and keep them for a defined time.
- Make sure the clocks are right (UTC everywhere), or you can't line events up.

## Monitoring and alerting

Logs nobody looks at don't help. Turn the important patterns into **alerts**:

| Pattern | Might mean |
|---|---|
| Many failed logins for **one** account | Password guessing |
| Failed logins across **many** accounts from one IP | Credential stuffing or password spraying |
| A spike in 403/404 responses from one user | Someone probing IDs (IDOR) or hunting for admin pages |
| A new admin account, or a role change, at 3 am | An attacker making themselves at home |
| A sudden jump in data exported or rows read | Data being stolen |
| Errors mentioning SQL syntax | Someone testing for SQL injection |

Alert on a **few** things that really matter, and send them somewhere a person will see them. Hundreds of noisy alerts get ignored, which is the same as having none.

## Rate limiting

Limiting how often someone can do something slows down guessing, scraping and denial-of-service:

- **Login, password reset and sign-up**: a few attempts per minute per account and per IP.
- **Expensive endpoints** (search, exports, AI calls): per user and overall.
- Respond with **429 Too Many Requests** and a `Retry-After` header.

ASP.NET Core has `AddRateLimiter`; Express has `express-rate-limit`; reverse proxies and CDNs (Nginx, Cloudflare, Azure Front Door) can do it before requests reach your app.

## Failing safely

How the app behaves when something goes **wrong** is part of security (OWASP's "Mishandling of Exceptional Conditions"):

- **Generic messages to users**: "Something went wrong (reference 7f3a9c)". The reference is the trace ID, so support can find the details.
- **Details in the logs**: stack traces, SQL errors and config values are useful to you and **to attackers**, so never send them in responses. Turn off developer error pages in production.
- **Fail closed**: if the permission check, the payment check or the token validation throws an error, **deny** the request.
- **Use transactions** so a failure half-way doesn't leave data in a broken state.

## When something goes wrong: incident response

An **incident** is anything that harms (or might harm) the confidentiality, integrity or availability of your system: a leaked key, a successful attack, suspicious admin activity. Have a simple plan **before** you need it:

1. **Detect and report.** Everyone should know how to raise the alarm, and that doing so quickly is never wrong.
2. **Contain.** Stop the damage: disable the compromised account, block the IP, take the feature offline, revoke the leaked key.
3. **Eradicate.** Remove the cause: patch the bug, **rotate every secret** that might be exposed, remove anything the attacker added.
4. **Recover.** Restore service and data (from backups if needed), and watch closely for the attacker returning.
5. **Notify.** Tell the people affected and, where the law requires it, the regulator. Under UK and EU GDPR, a personal data breach that's a risk to people must be reported to the regulator (the ICO in the UK) **within 72 hours** of becoming aware of it.
6. **Learn.** Hold a **blameless post-incident review**: what happened, why, how it was found, and what will stop it happening again. Track the actions to completion.

> **Tip:** Keep notes with timestamps during an incident: what you saw, what you did and when. You'll need them for the review and any report.

## Quick recap

- You can't prevent everything; detection and response limit the damage.
- Log security events with who, what, when, where and a trace ID; never passwords, tokens or unnecessary personal data.
- Prevent log injection by removing control characters or using structured logs; encode logs in dashboards.
- Send logs off the server, restrict access, and alert on a few important patterns.
- Rate limit logins and expensive endpoints (429).
- Generic errors for users, details in logs; fail closed; use transactions.
- Incident plan: detect, contain, eradicate (rotate secrets), recover, notify (GDPR: 72 hours), learn.
