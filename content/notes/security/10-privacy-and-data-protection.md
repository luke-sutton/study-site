# Privacy & Data Protection

> **Remember:** **Personal data** is anything that identifies a person. Laws such as **UK and EU GDPR** say you must have a **lawful reason** to collect it, collect **only what you need**, keep it **only as long as you need**, keep it **secure**, and let people **see, correct and delete** it. Build this in from the start (**privacy by design**): mark personal fields, set **retention** rules, keep an **audit trail** of who changed what, and mask personal data in logs and screens.

> **Note:** This page explains the ideas developers need. It isn't legal advice; your organisation's data protection officer or lawyer decides how the rules apply to you.

## What counts as personal data?

**Personal data** is any information about an identifiable living person: name, email address, phone number, home address, date of birth, IP address, a customer ID that links to them, photos, location history. Even data that doesn't name someone can be personal if it can be **combined** to find out who they are.

Some kinds are **special category** data and need extra protection: health, religion, ethnicity, sexual orientation, political opinions, trade union membership, genetic and biometric data. Criminal records are treated in a similar way.

## The principles, in developer terms

GDPR has seven principles. Each one turns into something you build:

| Principle | Means | In the code |
|---|---|---|
| **Lawfulness, fairness, transparency** | A legal reason for each use, explained to users | Privacy notice; record **consent** where that's the basis |
| **Purpose limitation** | Use data only for the reason you collected it | Don't reuse booking emails for marketing without permission |
| **Data minimisation** | Collect only what you need | No "date of birth" field unless you really need it |
| **Accuracy** | Keep it correct | Let users edit their details |
| **Storage limitation** | Don't keep it for ever | **Retention** rules and clean-up jobs |
| **Integrity and confidentiality** | Keep it secure | Access control, encryption, HTTPS, careful logging |
| **Accountability** | Be able to **show** you comply | Audit logs, documented decisions, records of processing |

## Privacy by design

It's far easier to build privacy in than to bolt it on. When you design a feature:

- **Ask "do we need this field?"** for every piece of personal data. Data you never collect can't leak.
- **Mark personal fields** in your data model (a comment, an attribute, or a list in the docs), so everyone knows which columns need care.
- **Default to private**: profiles hidden, marketing emails off until someone opts in.
- **Separate** sensitive data (for example medical notes) into its own tables with tighter access.
- For high-risk processing (health data, tracking people, large-scale monitoring), the law expects a **Data Protection Impact Assessment** (DPIA) before you build.

See [Planning an Application](/notes/architecture/planning-an-application) for capturing privacy as a requirement.

## People's rights

People can ask you to do things with their data. Each right needs a feature (or at least a process) behind it, usually answered within **one month**:

| Right | What you need |
|---|---|
| **Access** ("what do you hold about me?") | A way to export everything about one person |
| **Rectification** | Let them (or support staff) correct details |
| **Erasure** ("right to be forgotten") | Delete or anonymise their data, in the database **and** files, caches and search indexes |
| **Portability** | An export in a common format such as JSON or CSV |
| **Objection / restriction** | Stop using their data for some purposes, such as marketing |

This is much easier if you know **where** every piece of personal data lives. Keep a simple list of tables, files and third-party services that hold it.

## Deleting data properly

"Delete my account" is harder than it looks:

| Approach | Good for | Watch out |
|---|---|---|
| **Hard delete** (remove the rows) | Data you have no reason to keep | Related rows (orders, messages) and foreign keys |
| **Soft delete** (`IsDeleted = true`) | Undo and short-term recovery | It's still personal data; it still counts as kept |
| **Anonymise** (replace personal fields with nothing or random values) | Keeping statistics (orders per month) without the person | Must be truly irreversible; free-text fields often hide names |

Some data has to be kept for a legal reason (for example invoices, usually for six years in the UK for tax). Keep the minimum, and delete the rest.

> **Gotcha:** Backups contain deleted data too. You don't usually edit backups, but they should **expire** on a schedule, and restoring one must not bring deleted people back (see [Backups & Disaster Recovery](/notes/devops/backups-and-disaster-recovery)).

## Retention: don't keep it for ever

Decide **how long** each kind of data is kept, write it down, and **automate** it:

| Data | Example rule |
|---|---|
| Inactive customer accounts | Warn after 2 years, delete after 3 |
| Server logs with IP addresses | 30–90 days |
| Abandoned baskets | 30 days |
| Invoices | 6 years, then delete |
| CVs from job applicants | 6 months after the role is filled |

A nightly [background job](/notes/dotnet-api/background-jobs-files-and-email) that deletes or anonymises expired data is the usual way to enforce it.

## Audit trails

For important data, record **who** changed **what** and **when**: which staff member viewed a medical record, who changed a customer's bank details, who exported the customer list. An **audit log** helps investigate mistakes and misuse, and shows you're accountable.

- Store: who (user ID), what (entity and ID, old and new values for non-sensitive fields), when (UTC), and from where (IP, app).
- Make it **append-only**: normal users and the app itself can't edit or delete entries.
- Don't copy secrets or full sensitive values into it; it's another place personal data lives.

In EF Core, a `SaveChanges` interceptor can write audit rows for every change automatically; SQL Server's **temporal tables** keep the full history of a table for you.

## Masking personal data

Show and log only as much as you need. A support screen or log line rarely needs the full email address:

```js
function maskEmail(email) {
  const at = email.indexOf('@')
  if (at < 1) return '***'                                  // not an email: hide it all
  return `${email[0]}***${email.slice(at)}`                // keep the first letter and the domain
}

console.log(maskEmail('ann.smith@example.com'))   // a***@example.com
console.log(maskEmail('not-an-email'))            // ***
```

```python
def mask_email(email):
    at = email.find("@")
    if at < 1:
        return "***"                        # not an email: hide it all
    return f"{email[0]}***{email[at:]}"     # keep the first letter and the domain


print(mask_email("ann.smith@example.com"))   # a***@example.com
print(mask_email("not-an-email"))            # ***
```

```csharp
static string MaskEmail(string email)
{
    int at = email.IndexOf('@');
    if (at < 1) return "***";                    // not an email: hide it all
    return $"{email[0]}***{email[at..]}";        // keep the first letter and the domain
}

Console.WriteLine(MaskEmail("ann.smith@example.com"));   // a***@example.com
Console.WriteLine(MaskEmail("not-an-email"));            // ***
```

Other ways to protect personal data:

- **Pseudonymise**: use an ID instead of a name in analytics and logs, and keep the link elsewhere.
- **Encrypt** sensitive columns (SQL Server Always Encrypted, application-level encryption), in addition to the database's encryption at rest.
- **Restrict** who can query production data; use realistic **fake** data (not copies of real customers) in development and test environments.

See [Logging, Monitoring & Incident Response](/notes/security/logging-monitoring-and-incident-response) for what never to log.

## Third parties, cookies and breaches

- **Processors:** every service that handles personal data for you (email provider, hosting, analytics, error tracking) needs a **data processing agreement**, and you should know which **country** the data is stored in.
- **Cookies:** non-essential cookies and similar tracking (analytics, advertising) need **consent first** in the UK and EU. Strictly necessary cookies (the login session, the basket) don't.
- **Breaches:** a personal data breach that's a risk to people must be reported to the regulator (the ICO in the UK) within **72 hours**, and people told if the risk is high.

## Quick recap

- Personal data identifies a person; special category data (health, religion…) needs extra care.
- GDPR principles become features: lawful basis, minimisation, accuracy, retention, security, accountability.
- Design for privacy: question every field, mark personal data, default to private.
- Support people's rights: access, correction, erasure, portability, objection.
- Delete or anonymise properly; set and automate retention rules; let backups expire.
- Keep append-only audit trails; mask, pseudonymise and encrypt; use fake data outside production.
- Processor agreements, cookie consent, and breach reports within 72 hours.
