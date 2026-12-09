# Rebase & Advanced Git

> **Remember:** **Rebase** replays your commits on top of another branch, giving a **linear** history. It rewrites commit hashes — so **never rebase commits other people already have**.

## Rebase vs merge

```bash
git switch feature/login
git rebase main               # replay my commits on top of the latest main
```

```text
Before:        A — B — E ← main            After rebase:   A — B — E ← main
                    \                                               \
                     C — D ← feature                                 C' — D' ← feature
```

| | Merge | Rebase |
|---|---|---|
| History | Keeps the true shape, adds merge commits | Linear, as if work happened in sequence |
| Rewrites commits | No | **Yes** — new hashes |
| Safe on shared branches | Yes | Only on your own, unshared branches |
| Conflicts | Resolved once | May be resolved per commit |

During a rebase conflict: fix the file, `git add`, then `git rebase --continue` (or `--skip`, or `--abort`).

> **Remember — the golden rule:** Don't rebase branches that others are working on. After rebasing your own pushed branch, push with `--force-with-lease`.

## Interactive rebase

Tidy up your commits **before** opening a PR:

```bash
git rebase -i HEAD~4
```

```text
pick   a1b2c3d Add login form
squash e4f5a6b Fix typo in login form
reword 7c8d9e0 Add validaton
drop   1f2e3d4 Debug logging
```

| Command | Effect |
|---|---|
| `pick` | Keep the commit |
| `reword` | Keep it, edit the message |
| `edit` | Stop so you can change the commit |
| `squash` | Combine with the previous commit, merge the messages |
| `fixup` | Combine with the previous commit, discard this message |
| `drop` | Delete the commit |

You can also reorder lines to reorder commits.

## cherry-pick

Copy a specific commit onto the current branch:

```bash
git switch release/2.1
git cherry-pick a1b2c3d       # e.g. bring one bug fix across
```

## Tags

Mark release points:

```bash
git tag v1.2.0                          # lightweight tag
git tag -a v1.2.0 -m "Release 1.2.0"    # annotated tag (author, date, message) — preferred
git push origin v1.2.0                  # tags aren't pushed by default
git push --tags
git tag -l "v1.*"
```

## Finding bugs and authors

```bash
git bisect start
git bisect bad                 # current commit is broken
git bisect good v1.1.0         # this one worked
# Git checks out a commit halfway between — test it, then:
git bisect good   # or: git bisect bad
# ...repeat until Git names the first bad commit
git bisect reset

git blame -L 10,30 app.js      # who changed lines 10-30, and in which commit
git log -S "calculateTax"      # commits that added/removed this text ("pickaxe")
```

`bisect` is a **binary search** — it finds the bad commit among 1,000 in about 10 steps.

## Hooks

Scripts in `.git/hooks/` that run on events: `pre-commit` (lint/format before committing), `commit-msg` (enforce message format), `pre-push` (run tests). Tools like **Husky** (JS) or **pre-commit** (Python) share hooks with the team.

## How Git stores data

| Object | Holds |
|---|---|
| **Blob** | The contents of one file |
| **Tree** | A directory listing (names → blobs and subtrees) |
| **Commit** | A tree + parent(s) + author + message |
| **Tag** (annotated) | A named pointer to a commit with metadata |

Every object is named by the **hash of its contents**, so identical files are stored once and history can't be silently altered. **Branches** and `HEAD` are just small files containing a commit hash.

## Other useful tools

- `git worktree add ../hotfix main` — check out a second branch in another folder at the same time.
- `git submodule` — embed another repository at a fixed commit.
- **Git LFS** — store large binary files (videos, design files) outside normal history.
- `git shortlog -sn` — commit counts per author.

## Quick recap

- Rebase = linear history with rewritten commits; never on shared branches.
- `rebase -i` to squash, reword, reorder and drop commits before a PR.
- `cherry-pick` copies a commit; annotated tags mark releases.
- `bisect` binary-searches for the breaking commit; `blame` and `log -S` find authors and changes.
- Git stores blobs, trees and commits, all named by hash.
