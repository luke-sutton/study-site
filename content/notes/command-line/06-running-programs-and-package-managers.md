# Running Programs & Package Managers

> **Remember:** Each language has a **package manager** that installs libraries and runs project tasks: **npm** (JavaScript), **pip** in a **virtual environment** (Python), the **dotnet** CLI (C#) and **swift package** (Swift). Long-running programs like dev servers keep the terminal busy until you press **Ctrl + C**.

## Package managers at a glance

| Task | JavaScript (npm) | Python (pip + venv) | C# (dotnet) | Swift (SwiftPM) |
|---|---|---|---|---|
| Start a project | `npm init -y` | `python3 -m venv .venv` | `dotnet new console` | `swift package init --type executable` |
| Install dependencies listed in the project | `npm install` | `pip install -r requirements.txt` | `dotnet restore` (automatic on build) | `swift package resolve` (automatic on build) |
| Add a package | `npm install express` | `pip install requests` | `dotnet add package Serilog` | edit `Package.swift` |
| Run | `npm run dev` / `node app.js` | `python app.py` | `dotnet run` | `swift run` |
| Test | `npm test` | `pytest` | `dotnet test` | `swift test` |
| Dependency list | `package.json` (+ `package-lock.json`) | `requirements.txt` / `pyproject.toml` | `.csproj` | `Package.swift` (+ `Package.resolved`) |
| Installed packages live in | `node_modules/` | `.venv/` | a shared NuGet cache | `.build/` |

> **Note:** Folders like `node_modules`, `.venv` and `.build` are **downloaded** or **generated**, so they belong in `.gitignore`. Anyone can recreate them from the dependency list.

## npm scripts and npx

`package.json` can name common commands under `"scripts"`:

```json
{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "test": "vitest"
  }
}
```

```bash
npm run dev        # runs the "dev" script
npm test           # "test" (and "start") don't need the word "run"
npx eslint .       # run a tool from node_modules/.bin without installing it globally
```

Scripts are the project's shared shortcuts: everyone uses the same commands, whatever is installed globally on their own machine.

## Python virtual environments

A **virtual environment** gives each project its own set of packages, so two projects can need different versions without clashing:

```bash
python3 -m venv .venv              # create it (once per project)
source .venv/bin/activate          # activate it (Windows: .venv\Scripts\Activate.ps1)
pip install -r requirements.txt    # installs into .venv only
python app.py
deactivate                         # leave the environment
```

When it's active, your prompt usually shows `(.venv)`, and `python` and `pip` point inside it.

## Installing tools system-wide

| Platform | Package manager | Example |
|---|---|---|
| macOS | **Homebrew** | `brew install node` |
| Windows | **winget** | `winget install OpenJS.NodeJS` |
| Ubuntu / Debian Linux | **apt** | `sudo apt install nodejs` |

For language versions, version managers such as **nvm** or **fnm** (Node), **pyenv** (Python) let you switch versions per project.

## Long-running programs and processes

A dev server or `tail -f` keeps running and holds on to your terminal:

| Do this | How |
|---|---|
| Stop it | **Ctrl + C** |
| Keep using the terminal | open a second terminal tab, or split the terminal in your editor |
| Run it in the background | add `&` at the end: `npm run dev &` (then `jobs` lists it, `fg` brings it back) |
| See what's running | `ps aux \| grep node` |
| Stop a process by its ID | `kill 12345` (`kill -9 12345` to force it) |
| Find what's using a port | `lsof -i :3000` (Windows: `netstat -ano \| findstr :3000`) |

> **Gotcha:** "Port 3000 is already in use" (`EADDRINUSE`) usually means an old copy of your server is still running in another terminal or in the background. Find it with `lsof -i :3000` and stop it.

## Quick recap

- npm, pip + venv, dotnet and SwiftPM install dependencies and run tasks.
- Generated folders (`node_modules`, `.venv`, `.build`) stay out of git.
- `npm run <script>` and `npx <tool>` use the project's own tools.
- Activate a Python virtual environment before installing or running.
- Ctrl + C stops a program; `lsof -i :PORT` finds what's using a port; `kill` stops it.
