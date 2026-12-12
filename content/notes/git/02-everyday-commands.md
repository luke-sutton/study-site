# Everyday Commands

> **Remember:** The daily loop is **`git status` → `git add` → `git commit`**, with `git diff` to check what changed and `git log` to see history. Write commit messages that explain **why**.

## The daily loop

```bash
git status                   # what's changed, what's staged?
git diff                     # unstaged changes (working dir vs staging)
git add src/app.js           # stage a file
git add .                    # stage everything in this folder and below
git add -p                   # stage chosen chunks interactively
git diff --staged            # what will be committed
git commit -m "Message"      # commit staged changes with a one-line message
git commit                   # opens your editor for a longer message
git commit -am "Message"     # stage tracked files + commit (skips untracked files)
```

### Short status

`git status -s` (or `--short`) prints one line per file. The first column is the **staging area**, the second the **working directory**:

```text
$ git status -s
M  app.js        staged change
 M styles.css    changed, not staged
MM index.html    staged, then changed again
A  utils.js      new file, staged
?? notes.md      untracked
UU cart.js       merge conflict
```

## Viewing history

```bash
git log                          # full log
git log --oneline                # one line per commit
git log --oneline --graph --all  # branch graph
git log -p src/app.js            # history of one file, with diffs
git log --author="Ann" --since="2 weeks ago"
git log --grep="login"           # search commit messages
git show a1b2c3d                 # one commit's details and diff
git blame src/app.js             # who last changed each line
```

## Comparing

| Command | Compares |
|---|---|
| `git diff` | Working directory vs staging area |
| `git diff --staged` | Staging area vs last commit |
| `git diff HEAD` | Working directory vs last commit |
| `git diff main..feature` | Two branches |
| `git diff a1b2c3d b4e5f6a` | Two commits |

## Moving and deleting files

```bash
git mv old.js new.js          # rename and stage it
git rm secrets.txt            # delete and stage the deletion
git rm --cached .env          # stop tracking but keep the file on disk
```

## .gitignore

List files Git should **not** track:

```text
# .gitignore
node_modules/
dist/
.env
*.log
.DS_Store
bin/
obj/
.venv/
!keep.log          # ! = exception: do track this one
```

- Commit `.gitignore` itself.
- It only affects **untracked** files. If a file is already tracked, untrack it with `git rm --cached file`.
- `.git/info/exclude` works like `.gitignore` but isn't shared.
- Git tracks **files**, not folders: an empty folder never shows up in `git status`. To keep one, put a placeholder file in it (often named `.gitkeep`).

## Writing good commit messages

```text
Fix login redirect loop for expired sessions

The session check ran before the token refresh, so users with an
expired access token were redirected to /login repeatedly.
Refresh the token first, then check the session.
```

- **Subject line**: ~50 characters, imperative mood ("Fix", "Add", "Remove" — like finishing *"This commit will…"*), no full stop.
- Blank line, then a **body** explaining *why*, wrapped at ~72 characters.
- One logical change per commit — small, focused commits are easier to review and revert.

**Conventional Commits** add a type prefix: `feat: add CSV export`, `fix: handle empty cart`, `docs:`, `refactor:`, `test:`, `chore:`.

## Quick recap

- `status`, `add`, `commit`, `diff`, `log` every day.
- `git diff` vs `git diff --staged`.
- `.gitignore` for build output, dependencies and secrets; `rm --cached` to untrack.
- Imperative subject line + body explaining why.
