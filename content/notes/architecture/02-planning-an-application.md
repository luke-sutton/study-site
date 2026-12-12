# Planning an Application

> **Remember:** A little planning saves a lot of rework. Before writing code, agree **what problem** you're solving and **for whom**, write **user stories** with acceptance criteria, list the **non-functional requirements** (security, performance, availability, privacy), sketch the **data** and the **architecture**, and pick the smallest useful first release (an **MVP**). Write down big decisions so nobody has to guess later.

## Why plan at all?

Code is the most expensive place to discover that you misunderstood the problem. A wrong guess about who the users are, which data you need to keep, or how many people will use the app can mean rewriting whole features. An hour of questions and sketches at the start is the cheapest change you'll ever make.

Planning doesn't mean a 100-page specification. It means answering a handful of questions well enough to start, and revisiting them as you learn.

## Start with the problem

Write a short paragraph that answers:

| Question | Example |
|---|---|
| **Who** are the users? | Staff at a small chain of vets, and pet owners |
| **What problem** do they have today? | Bookings are taken by phone; double bookings happen weekly |
| **What does success look like?** | Owners book online; no double bookings; reception spends less time on the phone |
| **What's out of scope** (for now)? | Payments, the pharmacy stock system |

Different users need different things. List the **roles** (owner, receptionist, vet, admin) early, because they drive the screens, the data and the permissions.

## User stories and acceptance criteria

A **user story** describes one thing a user wants, from their point of view:

```text
As a pet owner,
I want to see free appointment slots for my local branch,
so that I can book without phoning.
```

Each story needs **acceptance criteria**: the checks that prove it's done. They often become your automated tests:

```text
Given the branch has a free slot at 10:00 on Monday
When I choose that slot and confirm
Then the slot is booked for my pet
And it no longer appears as free to anyone else
And I receive a confirmation email
```

> **Tip:** Good stories are **small** (done in a few days), **independent** where possible, and **testable**. "Improve the booking system" isn't a story; "Cancel an appointment up to 24 hours before" is.

## Non-functional requirements

Features say **what** the app does. **Non-functional requirements** (NFRs) say **how well**. They're easy to forget and expensive to add late, so write them down at the start:

| Area | Questions to answer | Example |
|---|---|---|
| **Security** | Who can see and change what? What happens if accounts are stolen? | Staff need MFA; owners see only their own pets |
| **Privacy** | What personal data do we keep, why, and for how long? | Delete inactive owner accounts after 3 years |
| **Performance** | How fast must pages and APIs respond? | 95% of API calls under 300 ms |
| **Scale** | How many users and how much data, now and in two years? | 40 branches, 2,000 bookings a day |
| **Availability** | How much downtime is acceptable? | Booking site up 99.9% of the time |
| **Recovery** | How much data can we afford to lose, and how fast must we be back? | Lose at most 15 minutes of data; back within 4 hours |
| **Accessibility** | Which standard must we meet? | WCAG 2.2 AA |
| **Compliance** | Which laws or contracts apply? | UK GDPR |
| **Browsers and devices** | What must it work on? | Last two versions of major browsers; phones first |

Each of these shapes later decisions: MFA affects [authentication](/notes/security/passwords-and-authentication), the recovery numbers decide your [backup plan](/notes/devops/backups-and-disaster-recovery), and privacy rules affect your [data model](/notes/security/privacy-and-data-protection).

## Sketch the data

List the main **things** (entities) the app stores and how they relate. A rough sketch is enough:

```text
Branch 1──* Vet
Branch 1──* Slot *──1 Vet
Owner  1──* Pet
Pet    1──* Appointment *──1 Slot
```

Questions to ask now: What makes each record unique? What must never be lost? Which data is personal? Which changes need a history (who changed what, when)? See [Keys, Relationships & Normalisation](/notes/mssql/keys-relationships-normalisation) for keys, relationships and normalisation.

## Choose the shape of the app

| Shape | What it is | Good for |
|---|---|---|
| **Server-rendered** (MVC, Razor Pages) | The server builds HTML pages | Content sites, admin tools, forms-heavy apps, small teams |
| **SPA + API** (Vue + ASP.NET Core API) | A JavaScript front end calls a JSON API | Rich, app-like interfaces; one API shared with a mobile app |
| **API only** | No user interface of your own | Services for other systems or partners |

For the back end, start with a **modular monolith**: one deployable app, organised into clear modules (bookings, owners, billing). It's far simpler to build, test and deploy than microservices, and a well-separated module can be split out later if it really needs to be. See [Monoliths & Microservices](/notes/architecture/monoliths-and-microservices).

Choose technology your team **knows** and can support. A boring, well-understood stack beats an exciting one nobody can maintain.

## Decide the first release (MVP)

A **minimum viable product** is the smallest version that delivers real value and lets you learn from real users. List every story, then sort them:

| Must have (MVP) | Should have (next) | Could have (later) |
|---|---|---|
| Owners register and add pets | Reminder emails | Online payments |
| See free slots and book | Staff reports | Mobile app |
| Staff manage the diary | Cancel online | Loyalty scheme |

Plan to release **early and often**. Every release teaches you something your plan got wrong.

## Write down decisions

Big choices (the database, the authentication provider, server-rendered vs SPA) get questioned again and again unless they're recorded. An **Architecture Decision Record** (ADR) is a short file in the repository:

```markdown
# ADR 003: Use Microsoft Entra ID for staff sign-in

## Context
Staff already have Microsoft 365 accounts; we need MFA for staff.

## Decision
Staff sign in with Entra ID (OpenID Connect). Pet owners use ASP.NET Core Identity.

## Consequences
No staff passwords stored by us. Owner and staff sign-in are two separate flows.
```

## Plan the work, not just the app

- Break the MVP into **small, ordered tasks** on a board (GitHub Projects, Jira, Trello).
- Build a **walking skeleton** first: the thinnest possible slice that goes through every layer (a page that calls the API that reads one row from the database) and is **deployed** through the pipeline. Then grow it feature by feature.
- Agree a **definition of done**: code reviewed, tests passing, deployed to staging, documentation updated.

## Quick recap

- Start with the problem: users, roles, what success looks like, and what's out of scope.
- Write small user stories with testable acceptance criteria.
- Capture non-functional requirements early: security, privacy, performance, scale, availability, recovery, accessibility, compliance.
- Sketch the data and choose the app's shape; prefer a modular monolith and a stack the team knows.
- Pick an MVP, build a walking skeleton, release early, and record big decisions in ADRs.
