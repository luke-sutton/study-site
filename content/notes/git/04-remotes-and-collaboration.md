# Remotes & Collaboration

> **Remember:** A **remote** is another copy of the repo (usually `origin` on GitHub). **`fetch`** downloads changes, **`pull`** = fetch + merge, **`push`** uploads your commits. Teams collaborate through **pull requests**.

## Remotes

```bash
git remote -v                                     # list remotes and URLs
git remote add origin git@github.com:me/app.git   # connect a local repo to GitHub
git remote add upstream git@github.com:org/app.git   # the original repo of a fork
git remote set-url origin <new-url>
```

`origin` is just the conventional name for the remote you cloned from.

## Fetch, pull and push

```bash
git fetch                    # download new commits/branches — doesn't change your files
git pull                     # fetch + merge into your current branch
git pull --rebase            # fetch + rebase your local commits on top (linear history)
git push                     # upload your commits
git push -u origin feature/login   # first push of a new branch; -u sets the upstream
git push origin --delete feature/login   # delete a remote branch
```

| Command | Downloads | Changes your branch |
|---|---|---|
| `git fetch` | ✅ | ❌ — safe to run any time |
| `git pull` | ✅ | ✅ — merges (or rebases) |

> **Note:** If only the remote has new commits, `git pull` simply fast-forwards your branch. If **both** sides have new commits and you haven't told Git which you prefer, recent versions stop with "Need to specify how to reconcile divergent branches". Choose once with `git config --global pull.rebase false` (merge) or `true` (rebase), or pass `--no-rebase` / `--rebase` each time.

### Remote-tracking branches

After a fetch, `origin/main` shows where `main` was on the remote. Compare with `git log main..origin/main` (commits you don't have yet) or `git status` ("Your branch is behind 'origin/main' by 2 commits").

### Ahead, behind and diverged

After a fetch, `git status` compares your branch with its remote-tracking branch:

| `git status` says | Means | Do |
|---|---|---|
| "ahead of 'origin/main' by 2 commits" | you have 2 commits the remote doesn't | `git push` |
| "behind 'origin/main' by 3 commits" | the remote has 3 you don't | `git pull` (fast-forwards) |
| "have diverged, and have 1 and 1 different commits each" | **both** moved on: you have 1 commit it doesn't, and it has 1 you don't | `git pull` (merge) or `git pull --rebase`, then push |

```text
A ─── B ─── C   ← your commit (main)
       \
        D   ← their commit (origin/main)
```

Diverged isn't an error or a conflict; it just means the two histories have to be combined before you can push. A conflict only happens if both commits changed the same lines.

### When a push is rejected

"Updates were rejected because the remote contains work that you do not have" — someone pushed first. `git pull` (or `git pull --rebase`), fix any conflicts, then push again.

> **Warning:** `git push --force` overwrites the remote branch and can **delete other people's work**. If you must (after rebasing your own branch), use `git push --force-with-lease`, which refuses if the remote has changed since you last fetched.

## Pull requests (merge requests)

1. Create a branch and push it.
2. Open a **pull request** (GitHub) / **merge request** (GitLab) into `main`.
3. Teammates **review**; CI runs tests.
4. Address feedback with more commits.
5. Merge — usually via **merge commit**, **squash and merge**, or **rebase and merge**.
6. Delete the branch.

**Branch protection** rules on `main` can require reviews and passing checks, and block force pushes.

## Workflows

| Workflow | How it works | Good for |
|---|---|---|
| **GitHub Flow** | Short-lived feature branches off `main`, PR, merge, deploy | Most web apps, continuous delivery |
| **Trunk-based development** | Everyone integrates into `main` at least daily; feature flags hide unfinished work | High-performing teams, CI/CD |
| **Git Flow** | `main` + `develop` + `feature/*`, `release/*`, `hotfix/*` branches | Versioned releases (apps, libraries) — heavier |
| **Forking workflow** | Contributors fork, push to their fork, PR to the original | Open source |

## Keeping a fork up to date

```bash
git fetch upstream
git switch main
git merge upstream/main
git push origin main
```

## Quick recap

- `origin` = the remote you cloned; `upstream` = the original of a fork.
- `fetch` is safe; `pull` = fetch + merge; `push -u` for new branches.
- "Diverged, 1 and 1 different commits each" = both sides have a commit the other lacks; pull (merge or rebase), then push.
- Never `--force` shared branches; prefer `--force-with-lease`.
- PRs + reviews + CI; GitHub Flow / trunk-based / Git Flow.
