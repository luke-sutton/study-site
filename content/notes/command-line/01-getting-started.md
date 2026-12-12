# Getting Started with the Command Line

> **Remember:** The **terminal** is a window where you type commands; the **shell** (zsh, bash or PowerShell) reads them and runs programs. A command is a **name**, then **options** (`-l`, `--all`) that change how it behaves, then **arguments** (usually files or folders) it works on.

## Why use the command line?

Graphical apps are great for everyday tasks, but developers use the command line constantly:

- most developer tools only have a command-line interface: `git`, `npm`, `pip`, `dotnet`, `docker`
- it's **faster** for many tasks once you know it, and commands can be **repeated**, **combined** and **scripted**
- servers usually have no graphical interface at all
- project instructions are written as commands: "run `npm install`, then `npm run dev`"

## Terminal, shell and console

| Word | Means |
|---|---|
| **Terminal** (or terminal emulator) | the app with the window: Terminal or iTerm2 on macOS, Windows Terminal, the terminal panel in VS Code |
| **Shell** | the program inside it that reads and runs your commands: **zsh** (macOS default), **bash** (most Linux), **PowerShell** (Windows) |
| **Prompt** | the text that shows the shell is waiting, often ending in `$`, `%` or `>` |
| **CLI** | command-line interface: any program you use by typing commands |

These notes use **zsh/bash** commands, which work on macOS and Linux. On Windows, you can use **PowerShell** (the equivalents are listed on each page) or install **WSL** (Windows Subsystem for Linux) to get a real Linux shell. Git for Windows also includes **Git Bash**.

## The anatomy of a command

```bash
ls -l --all ~/projects
```

| Part | Here | Meaning |
|---|---|---|
| **Command** | `ls` | the program to run: "list files" |
| **Short option** | `-l` | one dash, one letter: "long format" |
| **Long option** | `--all` | two dashes, a word: "include hidden files" |
| **Argument** | `~/projects` | what to work on: the `projects` folder in your home folder |

Short options can usually be combined: `ls -la` is the same as `ls -l -a`. Some options take a value: `git commit -m "Fix login bug"`.

> **Note:** In these notes, a line starting with `$` shows what **you** type (don't type the `$`), and lines without it show what the computer prints back.

## Getting help

| Command | What it shows |
|---|---|
| `man ls` | the full manual page for `ls` (press `q` to quit, `/word` to search) |
| `ls --help` / `git --help` | a shorter summary of options (most tools support `--help` or `-h`) |
| `tldr ls` | community-written practical examples (install `tldr` first) |
| `Get-Help Get-ChildItem` | PowerShell's built-in help |

## Keys that save you time

| Key | Does |
|---|---|
| **Tab** | completes a command, file or folder name; press twice to see options |
| **↑ / ↓** | step through previous commands |
| **Ctrl + C** | stops the running command (and clears a half-typed line) |
| **Ctrl + R** | searches your command history as you type |
| **Ctrl + L** | clears the screen (or type `clear`) |
| **Ctrl + A / Ctrl + E** | jump to the start / end of the line |

> **Tip:** Use **Tab** all the time. It saves typing, and if Tab won't complete a file name, the file probably isn't where you think it is.

## What's in this topic

| Page | What you'll learn |
|---|---|
| [Navigating & Managing Files](/notes/command-line/navigating-and-managing-files) | Moving around folders; creating, copying, moving and deleting |
| [Viewing & Searching](/notes/command-line/viewing-and-searching) | Reading files and finding text or files |
| [Pipes & Redirection](/notes/command-line/pipes-and-redirection) | Combining commands and saving output |
| [Environment Variables & PATH](/notes/command-line/environment-variables-and-path) | Settings for programs, and "command not found" |
| [Running Programs & Package Managers](/notes/command-line/running-programs-and-package-managers) | npm, pip, dotnet, `curl`, stopping and finding processes |
| [Scripts, Permissions & Shortcuts](/notes/command-line/scripts-permissions-and-shortcuts) | Shell scripts, quotes, loops, `chmod`, `sudo`, aliases and SSH |

## Quick recap

- The terminal is the window; the shell (zsh, bash, PowerShell) runs your commands.
- Command, then options (`-l`, `--all`), then arguments.
- `man`, `--help` and `tldr` explain commands.
- Tab completes, ↑ repeats, Ctrl + C stops, Ctrl + R searches history.
