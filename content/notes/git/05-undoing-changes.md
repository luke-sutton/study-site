# Undoing Changes

> **Remember:** Use **`git restore`** to discard file changes, **`git reset`** to move your branch back (local, unpushed work only), and **`git revert`** to undo a commit that's already **shared** — it adds a new commit instead of rewriting history.

## Which command do I need?

| Situation | Command |
|---|---|
| Discard changes to a file in the working directory | `git restore file.js` |
| Unstage a file (keep the changes) | `git restore --staged file.js` |
| Fix the last commit's message or add a forgotten file | `git commit --amend` |
| Undo the last commit but keep its changes staged | `git reset --soft HEAD~1` |
| Undo the last commit and unstage its changes | `git reset HEAD~1` (`--mixed`, the default) |
| Throw away the last commit **and** its changes | `git reset --hard HEAD~1` ⚠️ |
| Undo a commit that's already pushed/shared | `git revert <hash>` |
| Put work aside temporarily | `git stash` |
| Recover "lost" commits | `git reflog` |
| Delete untracked files | `git clean -n` (preview) then `git clean -f` |

## restore

```bash
git restore app.js                 # discard unstaged changes (can't be undone!)
git restore --staged app.js        # unstage, keep the edits
git restore --source=HEAD~2 app.js # bring back the version from 2 commits ago
```

## amend

```bash
git add forgotten-file.js
git commit --amend                 # adds it to the previous commit, lets you edit the message
git commit --amend -m "Better message"
```

`--amend` creates a **new** commit (new hash) — don't amend commits you've already pushed to a shared branch.

## reset

`git reset` moves the current branch pointer to another commit:

| Mode | Branch pointer | Staging area | Working directory |
|---|---|---|---|
| `--soft` | Moves | Unchanged (changes stay **staged**) | Unchanged |
| `--mixed` (default) | Moves | Reset (changes become **unstaged**) | Unchanged |
| `--hard` | Moves | Reset | **Reset — changes are lost** |

```bash
git reset --soft HEAD~3     # squash the last 3 commits into one: then git commit
git reset --hard origin/main   # make my branch exactly match the remote ⚠️
```

`HEAD~1` (also written `HEAD^`) = one commit before HEAD; `HEAD~3` = three before; `HEAD^2` = the second parent of a merge (see [Referring to earlier commits](/notes/git/everyday-commands#referring-to-earlier-commits)).

## revert

```bash
git revert a1b2c3d          # new commit that applies the opposite changes
git revert -m 1 <merge-hash>   # revert a merge commit (keep parent 1)
```

| | `reset` | `revert` |
|---|---|---|
| How | Moves the branch backwards — rewrites history | Adds a new "undo" commit |
| Safe on shared branches | ❌ | ✅ |

## stash

Save uncommitted work without committing — e.g. to switch branches quickly:

```bash
git stash                     # save and clean the working directory
git stash -u                  # include untracked files
git stash push -m "WIP login form"
git stash list
git stash pop                 # reapply the latest stash and remove it
git stash apply stash@{1}     # reapply a specific one, keep it in the list
git stash drop stash@{0}
```

## reflog — your safety net

The **reflog** records every place `HEAD` has pointed — even after a bad `reset --hard` or a deleted branch:

```bash
git reflog
# 9f8e7d6 HEAD@{0}: reset: moving to HEAD~3
# c4b3a21 HEAD@{1}: commit: Add payment form   ← the "lost" commit

git reset --hard c4b3a21          # go back to it
git switch -c recovered c4b3a21   # or put it on a new branch
```

Reflog entries are local and expire (90 days by default), but they save most "I've lost everything" moments.

## Quick recap

- `restore` for files, `restore --staged` to unstage.
- `reset --soft/--mixed/--hard` for unpushed commits; `--hard` loses work.
- `revert` for shared history — it adds an undo commit.
- `stash` to park work; `reflog` to recover almost anything.
