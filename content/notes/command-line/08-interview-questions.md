# Interview Questions

> **Remember:** Interviewers want to know you're **comfortable** in a terminal: moving around, finding things, combining commands, understanding `PATH` and environment variables, and fixing common problems like "command not found" or a port already in use.

## Basics

### What's the difference between a terminal and a shell?
The **terminal** is the window app (Terminal, iTerm2, Windows Terminal); the **shell** is the program inside it that reads and runs your commands (zsh, bash, PowerShell). → [Getting Started](/notes/command-line/getting-started)

### What's the difference between an absolute and a relative path?
An **absolute** path starts at the root (`/Users/sam/app/src`) and means the same thing from anywhere. A **relative** path starts from your current folder (`src/main.js`, `../shared`). `.` is the current folder, `..` the parent and `~` your home. → [Navigating & Managing Files](/notes/command-line/navigating-and-managing-files)

### How do you find every file containing "TODO" in a project?
`grep -rn "TODO" .` (recursive, with line numbers), or `rg TODO` with ripgrep, which skips `node_modules` and ignored files automatically. → [Viewing & Searching](/notes/command-line/viewing-and-searching)

### How do you watch a log file as it grows?
`tail -f app.log` (Ctrl + C to stop). In PowerShell: `Get-Content app.log -Wait`.

## Combining commands

### What does a pipe do?
`|` sends one command's standard output into the next command's standard input, so small tools combine: `cat access.log | grep 500 | wc -l` counts the lines containing 500. → [Pipes & Redirection](/notes/command-line/pipes-and-redirection)

### What's the difference between `>` and `>>`?
`>` writes output to a file, **replacing** what was there. `>>` **appends** to the end. `2>` redirects errors; `2>&1` sends errors to the same place as normal output.

### What's the difference between `&&` and `;`?
`a && b` runs `b` only if `a` **succeeded** (exit code 0). `a ; b` runs `b` regardless. `a || b` runs `b` only if `a` failed.

### What is an exit code?
The number a command returns when it finishes: `0` for success, anything else for failure. `&&`, `||`, scripts with `set -e` and CI pipelines all use it.

## Environment

### What is `PATH`?
An environment variable listing the folders the shell searches, in order, for the commands you type. `which node` shows which copy will run. → [Environment Variables & PATH](/notes/command-line/environment-variables-and-path)

### A command says "command not found". What do you check?
Whether it's installed; whether it was installed locally into the project (use `npx` or an npm script); whether the right virtual environment is active; whether its folder is on `PATH` (open a new terminal after installing); and spelling.

### Why shouldn't you commit a `.env` file?
It usually holds secrets such as API keys and database passwords. Add it to `.gitignore` and commit a `.env.example` with the names only.

### Why use a Python virtual environment?
To give each project its own packages and versions, so projects don't clash and the system Python stays clean. → [Running Programs & Package Managers](/notes/command-line/running-programs-and-package-managers)

## Processes and permissions

### Your server says the port is already in use. What do you do?
Another process (often an old copy of your server) is using it. Find it with `lsof -i :3000` (or `netstat -ano` on Windows), then stop it with `kill <PID>`, or use a different port.

### What does `chmod +x script.sh` do, and why is it needed?
It adds **execute** permission, so you can run the file directly with `./script.sh`. → [Scripts, Permissions & Shortcuts](/notes/command-line/scripts-permissions-and-shortcuts)

### Why is `sudo npm install` a bad idea?
It creates files owned by the administrator, which then cause permission errors when you run npm normally. Fix the underlying permissions (or use a Node version manager) instead.

## Quick recap

- Terminal = window; shell = the command runner.
- Paths: absolute from `/`, relative from where you are.
- Pipes, redirection (`>`, `>>`, `2>`), `&&`, exit codes.
- `PATH`, environment variables, `.env` out of git, virtual environments.
- `lsof` and `kill` for busy ports; `chmod +x` for scripts; avoid `sudo` in projects.
