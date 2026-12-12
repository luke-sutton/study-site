# Getting Started

> **Remember:** Git records **snapshots** of your project called **commits**. Changes move through three areas: the **working directory** (your files) → the **staging area** (what will go in the next commit) → the **repository** (committed history).

## What Git is

- A **distributed version control system** — every clone has the **full history**, so you can commit, branch and browse history offline.
- **Git** is the tool. **GitHub**, **GitLab**, **Azure DevOps** and **Bitbucket** are services that host Git repositories and add pull requests, issues and CI.

## Installing and configuring

```bash
git --version
git config --global user.name "Ann Lee"
git config --global user.email "ann@example.com"
git config --global init.defaultBranch main
git config --global core.editor "code --wait"     # use VS Code for commit messages
git config --global pull.rebase false              # git pull merges (true = rebases instead)
git config --list                                  # see all settings
```

| Level | Flag | Stored in | Applies to |
|---|---|---|---|
| System | `--system` | Git's install folder | Every user |
| Global | `--global` | `~/.gitconfig` | You, every repo |
| Local | (default) | `.git/config` | This repo only — wins over the others |

## Starting a repository

```bash
git init                     # turn the current folder into a repo (creates .git/)
git clone https://github.com/org/project.git        # copy an existing repo
git clone git@github.com:org/project.git my-folder  # over SSH, into my-folder
```

The hidden `.git` folder **is** the repository — delete it and the history is gone.

## The three areas

```text
 Working directory  --git add-->  Staging area (index)  --git commit-->  Repository (.git)
        ^                                                                     |
        +----------------------------- git restore / checkout ----------------+
```

| Area | What's there |
|---|---|
| **Working directory** | The files you edit |
| **Staging area** (the *index*) | A draft of the next commit |
| **Repository** | Every commit ever made |

File states: **untracked** (new, Git ignores it), **modified** (changed since last commit), **staged** (added to the next commit), **committed**.

## Your first commit

```bash
echo "# My Project" > README.md
git status                   # README.md is untracked
git add README.md            # stage it
git commit -m "Add README"   # save a snapshot
git log --oneline            # a1b2c3d Add README
```

## What a commit contains

- A snapshot of the **whole project** (Git stores unchanged files efficiently).
- Author, date and message.
- A pointer to its **parent** commit(s).
- A unique **SHA-1 hash** ID, e.g. `a1b2c3d…` — you can use the first 7 characters.

## HEAD

**`HEAD`** points to where you are now — normally the **current branch**, which points to its latest commit.

## Authentication with hosts

- **HTTPS** — sign in with a personal access token or a credential manager.
- **SSH** — generate a key (`ssh-keygen -t ed25519`) and add the public key to GitHub/GitLab.

## Quick recap

- Commits are snapshots; every clone has the full history.
- Configure `user.name`, `user.email` and the default branch once.
- `git init` / `git clone` to start.
- Working directory → `git add` → staging → `git commit` → repository.
