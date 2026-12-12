# Getting Started

> **Remember:** Software architecture and design are about **how code is organised** so it's easy to understand, change and run. It happens at every scale: functions and classes (principles and patterns), whole applications (layers, modules) and systems of services (scaling, reliability). Every decision is a **trade-off**.

## What "architecture" means

| Level | Questions | Notes |
|---|---|---|
| **Code design** | How should these classes work together? | [Design Principles](/notes/architecture/design-principles), [Design Patterns](/notes/architecture/design-patterns) |
| **Application architecture** | How is the app split into layers or modules? Where does business logic live? | [Application Architecture](/notes/architecture/application-architecture) |
| **System architecture** | One app or many services? How does it scale and survive failures? | [Monoliths & Microservices](/notes/architecture/monoliths-and-microservices), [Scalability](/notes/architecture/scalability) |

Architecture is the set of decisions that are **expensive to change later**: the database, how the front end talks to the back end, how modules depend on each other.

## Why it matters

Most of a program's life is spent being **changed**: new features, bug fixes, upgrades. Good design keeps each change small and local. Poor design means one change ripples through dozens of files, and every fix risks breaking something else.

## Two ideas you'll see everywhere

- **Coupling**: how much one part depends on another. Aim **low**, so parts can change independently.
- **Cohesion**: how closely the things inside one part belong together. Aim **high**, so each part has one clear job.

```text
Low coupling, high cohesion          High coupling, low cohesion
┌────────┐   ┌────────┐              ┌────────────────────────┐
│ Orders │──►│ Email  │              │ Orders + email + PDFs  │◄──┐
└────────┘   └────────┘              │ + discounts + logging  │───┘ everything
 one job each, one link              └────────────────────────┘     touches everything
```

## Trade-offs, not rules

There's rarely one right answer. Microservices scale teams but add operational cost; extra abstraction makes testing easier but adds indirection. Good architects explain **what they gain and what they give up**, and start with the **simplest design that could work**.

> **Tip:** YAGNI ("You Aren't Gonna Need It"): don't build for imagined future requirements. It's easier to add structure when a real need appears than to remove structure nobody needed.

## How these notes are ordered

1. [Planning an Application](/notes/architecture/planning-an-application): before any code.
2. Design principles, then design patterns (creational, structural, behavioural, enterprise).
3. Application architecture: layers, clean architecture, DDD.
4. Monoliths vs microservices, then scalability and distributed systems.

## Quick recap

- Architecture = decisions about structure that are costly to change later.
- It applies to code, applications and whole systems.
- Aim for low coupling and high cohesion.
- Every choice is a trade-off; start simple and add structure when needed.
