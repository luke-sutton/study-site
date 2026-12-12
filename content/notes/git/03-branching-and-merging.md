# Branching & Merging

> **Remember:** A **branch** is just a lightweight, movable **pointer to a commit**. Create one for every feature or fix, then **merge** it back. Conflicts happen when both sides changed the same lines.

## Working with branches

```bash
git branch                     # list local branches (* = current)
git branch -a                  # include remote-tracking branches
git branch feature/login       # create a branch (don't switch)
git switch feature/login       # switch to it
git switch -c feature/login    # create AND switch (older: git checkout -b)
git switch main
git branch -d feature/login    # delete (only if merged)
git branch -D feature/login    # force delete
git branch -m old-name new-name   # rename
```

> **Note:** Uncommitted changes belong to your working directory, not to a branch. When you switch, they come with you, unless the other branch has a different version of the same file: then Git refuses to switch until you commit, stash or restore them.

`git checkout` is the older command that does both switching branches and restoring files; `git switch` and `git restore` split those jobs and are clearer.

## Branch naming

Common patterns: `feature/user-login`, `fix/cart-total`, `chore/upgrade-deps`, or include a ticket: `feature/JIRA-123-user-login`.

## Merging

```bash
git switch main
git merge feature/login
```

### Fast-forward merge

If `main` hasn't moved since you branched, Git just moves the `main` pointer forward — **no merge commit**.

```text
Before:  main → A — B                  After:  A — B — C — D ← main, feature
                     \
                      C — D ← feature
```

### Three-way merge

If both branches have new commits, Git creates a **merge commit** with **two parents**:

```text
A — B — E ———— M ← main
     \        /
      C — D ← feature
```

```bash
git merge --no-ff feature/login   # always create a merge commit (keeps the branch visible)
git merge --squash feature/login  # combine all branch changes into one staged change, then commit
```

## Merge conflicts

When both branches changed the same lines, Git stops and marks the file:

```text
<<<<<<< HEAD
const timeout = 30
=======
const timeout = 60
>>>>>>> feature/login
```

Resolve it:

1. Run `git status` to see the conflicted files.
2. Edit each file — keep one side, both, or write something new — and **delete the markers**.
3. `git add <file>` to mark it resolved.
4. `git commit` (or `git merge --continue`) to finish.

```bash
git merge --abort              # give up and go back to before the merge
git checkout --ours file.js    # take our version
git checkout --theirs file.js  # take their version
```

> **Tip:** Merge or rebase `main` into your branch often. Small, frequent integrations mean small conflicts.

## Detached HEAD

`git switch --detach a1b2c3d` (or checking out a commit or tag) points `HEAD` straight at a commit rather than a branch. You can look around and even commit, but new commits belong to **no branch** — create one before leaving: `git switch -c rescue-work`.

## Quick recap

- Branches are cheap pointers; `git switch -c` creates and switches.
- Fast-forward = pointer moves, no merge commit; three-way = merge commit with two parents.
- Conflicts: edit, remove markers, `git add`, commit; `git merge --abort` to bail out.
- Detached HEAD: make a branch before you leave.
