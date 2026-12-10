# Reading an Unfamiliar Codebase

> **Remember:** Don't read a codebase from front to back. Start with the **README**, find the **entry point**, then follow **one feature** all the way through, from what the user does to the data and back. Use **search**, the **tests** and the **git history** to answer questions as you go.

## Get the big picture first

Before opening any code:

1. **Read the README.** It should say what the project does, how to run it, and how it's organised.
2. **Look at the dependency file.** It tells you the tools and frameworks in use:

   | File | Project type |
   |---|---|
   | `package.json` | JavaScript / TypeScript (scripts, dependencies) |
   | `requirements.txt`, `pyproject.toml` | Python |
   | `*.csproj`, `*.sln` | C# / .NET |
   | `Package.swift`, `*.xcodeproj` | Swift |

3. **Skim the folder structure.** Names like `components/`, `routes/`, `controllers/`, `models/`, `services/` and `tests/` tell you how the code is split up.
4. **Run it.** Click around, and note what the app does before you read how it does it.

## Find the entry point

The **entry point** is where the program starts. Everything else is reached from there.

| Kind of project | Usually starts in |
|---|---|
| Vue / React front end | `src/main.ts` or `src/main.js`, which mounts the root component |
| Node.js server | the `main` or `start` script in `package.json` (often `index.js` or `server.js`) |
| Python script | the file with `if __name__ == "__main__":` |
| Django / Flask | `manage.py` / `app.py`, then the URL routes |
| .NET | `Program.cs` |
| SwiftUI app | the type marked `@main` |

## Follow one feature end to end

Pick **one** thing a user can do, such as "add an item to the basket", and follow it through the code. In a typical web app, the path looks like this:

```text
button click → event handler → API call → route / controller → service → database
                                                                              ↓
              screen updates ← state changes ← response ← ← ← ← ← ← ← ← ← ← ←
```

Write down each file and function as you go. After one feature, you'll understand the project's layers, and every other feature will follow a similar path.

## Tools that answer questions for you

| Question | Tool |
|---|---|
| Where is this function defined? | **Go to definition** (F12 or Cmd/Ctrl-click in most editors) |
| Who calls this function? | **Find references / find usages** |
| Where is this text or setting used? | **Search the whole project** (Cmd/Ctrl + Shift + F) |
| What is this supposed to do? | **Read the tests**: they show example inputs and expected outputs |
| What's happening at runtime? | A **breakpoint** and the debugger |
| Why was this written like this? | `git log -p <file>` or `git blame <file>` and the linked pull request |

The tests are often the clearest documentation a project has, because they're examples that are guaranteed to be up to date: if they weren't, they'd fail. See [Everyday Commands](/notes/git/everyday-commands) for `git log`.

## Keep notes as you go

- Sketch a **map**: the main folders, what each layer does, and the path of the feature you followed.
- Write down **questions** you can't answer yet; many get answered later, and the rest are good questions for a teammate.
- **Don't try to understand everything.** Most of a codebase is irrelevant to the task in front of you. Read deeply only where you need to change something.

> **Tip:** Make a small, safe change early (fix a typo, add a log line, change some text) and check it appears. It proves you can build and run the project, and shows you how a change flows through.

## Quick recap

- README, dependency file, folder structure, then run it.
- Find the entry point, then follow one feature from the click to the database and back.
- Go to definition, find references, search, tests, debugger and git history answer most questions.
- Keep a map and a list of questions; read deeply only where you need to.
