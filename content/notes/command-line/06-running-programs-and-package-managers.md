# Running Programs & Package Managers

> **Remember:** Each language has a **package manager** that installs libraries and runs project tasks: **npm** (JavaScript), **pip** in a **virtual environment** (Python), and the **dotnet** CLI (C#). Long-running programs like dev servers keep the terminal busy until you press **Ctrl + C**.

## Package managers at a glance

| Task | JavaScript (npm) | Python (pip + venv) | C# (dotnet) |
|---|---|---|---|
| Start a project | `npm init -y` | `python3 -m venv .venv` | `dotnet new console` |
| Install dependencies listed in the project | `npm install` | `pip install -r requirements.txt` | `dotnet restore` (automatic on build) |
| Add a package | `npm install express` | `pip install requests` | `dotnet add package Serilog` |
| Run | `npm run dev` / `node app.js` | `python app.py` | `dotnet run` |
| Test | `npm test` | `pytest` | `dotnet test` |
| Dependency list | `package.json` (+ `package-lock.json`) | `requirements.txt` / `pyproject.toml` | `.csproj` |
| Installed packages live in | `node_modules/` | `.venv/` | a shared NuGet cache |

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

## Calling a web address with `curl`

`curl` sends an HTTP request from the terminal and prints the response. It's the quickest way to check that an API is running, or to try an endpoint before writing front-end code:

```bash
curl http://localhost:3000/api/health          # GET: print the response body
curl -i http://localhost:3000/api/rooms        # -i: show the status line and headers too
curl -X POST http://localhost:3000/api/rooms \
  -H "Content-Type: application/json" \
  -d '{"name": "Board room"}'                  # POST some JSON
curl -L -o node.pkg https://example.com/node.pkg   # -L: follow redirects, -o: save to a file
```

| Option | Does |
|---|---|
| `-i` | include the response status and headers |
| `-X POST` | use another method (`PUT`, `DELETE`…); `-d` on its own already means `POST` |
| `-H "Name: value"` | add a request header |
| `-d '…'` | send a request body (single quotes keep JSON's `"` intact) |
| `-o file` | save the response to a file instead of printing it |
| `-L` | follow redirects |

The backslash `\` at the end of a line continues the command on the next line. In PowerShell, use `Invoke-RestMethod` (or `curl.exe`, since `curl` there can be an alias for `Invoke-WebRequest`).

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

### Pausing a program with Ctrl + Z

**Ctrl + Z** doesn't stop a program, it **pauses** (suspends) it and gives you the prompt back. The paused program is still there, holding its memory and any port it opened, so a paused dev server is a common cause of "port already in use".

```bash
$ npm run dev
^Z
[1]+  Stopped                 npm run dev
$ jobs          # list this terminal's background and paused jobs
[1]+  Stopped                 npm run dev
$ fg            # bring it back to the front (then Ctrl + C stops it)
$ bg            # or: let it carry on running in the background
```

`fg` and `bg` work on the most recent job; add `%1`, `%2` for another one from the `jobs` list. When in doubt, bring it back with `fg` and press **Ctrl + C**.

## Quick recap

- npm, pip + venv and dotnet install dependencies and run tasks.
- Generated folders (`node_modules`, `.venv`, `.build`) stay out of git.
- `npm run <script>` and `npx <tool>` use the project's own tools.
- `curl` calls a URL: `-i` for headers, `-X`, `-H` and `-d` to send data.
- Activate a Python virtual environment before installing or running.
- Ctrl + C stops a program; `lsof -i :PORT` finds what's using a port; `kill` stops it.
- Ctrl + Z only pauses a program (it still holds its port): `fg` brings it back, `bg` runs it in the background.
