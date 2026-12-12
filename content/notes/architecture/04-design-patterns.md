# Design Patterns

> **Remember:** Patterns are **named, reusable solutions to common design problems** — a shared vocabulary ("let's use a decorator for caching"). The "Gang of Four" grouped them into **Creational** (making objects), **Structural** (combining objects) and **Behavioural** (how objects communicate). Use a pattern when it solves a real problem, not to show you know it.

The next four pages cover each pattern with the **problem** it solves, an example in **C# and TypeScript** (switch with the tabs), where you have **already met it**, and **when to use it**.

## What a design pattern is

A design pattern isn't code you copy. It's a **known shape** for solving a recurring problem, with a name. Saying "wrap it in a decorator" tells a teammate the whole design in three words.

| Category | About | Page |
|---|---|---|
| **Creational** | How objects get created | [Creational Patterns](/notes/architecture/creational-patterns) |
| **Structural** | How objects are combined | [Structural Patterns](/notes/architecture/structural-patterns) |
| **Behavioural** | How objects communicate and share work | [Behavioural Patterns](/notes/architecture/behavioural-patterns) |
| **Enterprise** | Business apps: data access, commands and queries | [Enterprise Patterns](/notes/architecture/enterprise-patterns) |

## All the patterns at a glance

| Category | Pattern | One-line idea |
|---|---|---|
| Creational | Singleton | Exactly one shared instance |
| | Factory Method | A method decides which class to create |
| | Abstract Factory | Create families of related objects |
| | Builder | Build a complex object step by step |
| | Prototype | Create objects by copying an existing one |
| Structural | Adapter | Make an incompatible interface fit |
| | Decorator | Wrap an object to add behaviour |
| | Facade | One simple entry point to a complex subsystem |
| | Proxy | A stand-in that controls access to the real object |
| | Composite | Treat groups and single items the same way |
| Behavioural | Strategy | Swap algorithms behind one interface |
| | Observer | Notify subscribers when something changes |
| | Command | Wrap a request as an object (undo, queues) |
| | Mediator | Objects talk through a central hub |
| | Template Method | A base class fixes the steps; subclasses fill some in |
| | Chain of Responsibility | Pass a request along a chain of handlers |
| | State | Behaviour changes with the object's state |
| | Iterator | Walk a collection without knowing its internals |

## Choosing a pattern

| If you need to… | Consider |
|---|---|
| Pick an algorithm at runtime | Strategy |
| Add caching/logging/retries without changing a class | Decorator |
| Use a third-party API behind your own interface | Adapter |
| Hide a multi-step process behind one call | Facade |
| React to changes in several places | Observer |
| Support undo or queue actions | Command |
| Build objects with many optional parts | Builder |
| Decide which class to create at runtime | Factory |
| Model allowed transitions between statuses | State |
| Process a request through ordered steps | Chain of Responsibility |

## Anti-patterns

| Anti-pattern | What it looks like | Better |
|---|---|---|
| **God object** | One class that knows and does everything | Split by responsibility (SRP) |
| **Service Locator** | `ServiceLocator.Get<IEmail>()` inside methods — hidden dependencies | Constructor injection |
| **Singleton abuse** | Static global state everywhere | DI-managed singletons behind interfaces |
| **Anemic domain model** | Entities with only data; all logic in "manager" services | Put behaviour with the data when the domain is rich |
| **Golden hammer** | Using one favourite pattern or tool for everything | Choose the simplest thing that fits |
| **Pattern overuse** | Factories, builders and strategies for code with one implementation | YAGNI — add the pattern when the need appears |
| **Big ball of mud** | No recognisable structure | Layers, modules, vertical slices |

## Quick recap

- Patterns are named solutions to recurring design problems: a shared vocabulary.
- Creational (making objects), structural (combining them), behavioural (communication), enterprise (business apps).
- Pick a pattern to solve a real problem; beware pattern overuse and the golden hammer.
