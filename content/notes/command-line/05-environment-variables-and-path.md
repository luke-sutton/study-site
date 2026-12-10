# Environment Variables & PATH

> **Remember:** **Environment variables** are named settings (`HOME`, `PATH`, `NODE_ENV`, `DATABASE_URL`) that every program can read. `PATH` is the list of folders the shell searches for commands, so **"command not found"** usually means the program isn't installed or its folder isn't on your `PATH`.

## What environment variables are

An environment variable is a `NAME=value` setting that the shell passes to every program it starts. Programs use them for configuration that changes between machines or environments, such as which database to connect to, or whether to run in development or production mode.

```bash
$ echo $HOME
/Users/sam
$ echo $SHELL
/bin/zsh
$ env            # list them all (printenv works too)
```

| Variable | Holds |
|---|---|
| `HOME` | your home folder |
| `PATH` | the folders searched for commands |
| `SHELL` | your shell program |
| `USER` | your username |
| `PWD` | the current folder |

## Setting variables

```bash
GREETING=hello                    # a shell variable: only this shell sees it
export API_URL=http://localhost:3000   # exported: programs you start can read it
NODE_ENV=production node server.js     # set for just this one command
unset API_URL                     # remove it
```

Variables set this way last until you close the terminal. To set one **permanently**, add the `export` line to your shell's startup file: `~/.zshrc` for zsh, `~/.bashrc` (or `~/.bash_profile`) for bash. Then open a new terminal, or run `source ~/.zshrc`.

Reading them in code:

```js
const port = process.env.PORT ?? 3000
```

```python
import os

port = int(os.environ.get("PORT", "3000"))
```

```swift
import Foundation

let port = ProcessInfo.processInfo.environment["PORT"] ?? "3000"
```

```csharp
string port = Environment.GetEnvironmentVariable("PORT") ?? "3000";
```

## `.env` files

Projects usually keep their settings in a `.env` file in the project folder, loaded by the framework (Vite, Next.js, .NET, `python-dotenv` and others):

```text
DATABASE_URL=postgres://localhost:5432/shop
STRIPE_SECRET_KEY=sk_test_123
```

> **Warning:** `.env` files often contain **secrets**. Add `.env` to `.gitignore` so it's never committed, and share an example file (`.env.example`) with the names but not the real values. See [Builds & Configuration](/notes/devops/builds-and-configuration).

## How `PATH` works

When you type `node`, the shell doesn't search your whole disk. It looks in each folder listed in `PATH`, in order, and runs the first `node` it finds:

```bash
$ echo $PATH
/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin
$ which node
/opt/homebrew/bin/node
```

The folders are separated by `:` (by `;` on Windows). `which` (or `where` on Windows, `Get-Command` in PowerShell) shows which copy of a program will run.

## Fixing "command not found"

```bash
$ tsc --version
zsh: command not found: tsc
```

Work through these in order:

1. **Is it installed?** Install it, then open a **new** terminal (the old one may not know about it yet).
2. **Was it installed into the project, not globally?** Tools installed with `npm install` live in `node_modules/.bin`. Run them with `npx tsc` or through an npm script rather than directly.
3. **Is the right environment active?** A Python tool installed in a virtual environment is only on `PATH` after you activate it (`source .venv/bin/activate`).
4. **Is its folder on `PATH`?** Find where it was installed and add that folder in your `~/.zshrc`: `export PATH="$HOME/.local/bin:$PATH"`.
5. **Typo?** `pyhton` happens to everyone.

> **Tip:** When two versions of a tool fight ("I installed the new version but the old one runs"), `which -a node` lists every copy on your `PATH` in the order they're found.

## The same in PowerShell

| bash / zsh | PowerShell |
|---|---|
| `echo $HOME` | `$HOME` or `$env:USERPROFILE` |
| `echo $PATH` | `$env:Path` |
| `export API_URL=http://…` | `$env:API_URL = "http://…"` |
| `which node` | `Get-Command node` (or `where.exe node`) |
| `~/.zshrc` | `$PROFILE` (run `notepad $PROFILE` to edit it) |

## Quick recap

- Environment variables are `NAME=value` settings passed to every program.
- `export NAME=value` for this session; add it to `~/.zshrc` to keep it.
- Keep secrets in `.env`, and keep `.env` out of git.
- `PATH` lists the folders searched for commands; `which` shows which copy runs.
- "command not found": not installed, installed locally (use `npx`), wrong environment, or not on `PATH`.
