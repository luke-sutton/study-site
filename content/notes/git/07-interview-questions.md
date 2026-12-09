# Interview Questions

> **Remember:** Git questions check you can **collaborate safely**: branching, merge vs rebase, undoing mistakes without hurting teammates, and resolving conflicts.

### What is Git and how is it different from GitHub?
Git is a **distributed version control system** — every clone has the full history. GitHub (or GitLab, Azure DevOps) hosts repositories and adds pull requests, reviews and CI. → [Getting Started](/notes/git/getting-started)

### What are the three areas in Git?
The **working directory** (your files), the **staging area/index** (what goes into the next commit), and the **repository** (committed history).

### `git fetch` vs `git pull`?
`fetch` downloads new commits without changing your branch; `pull` = fetch + merge (or rebase). → [Remotes & Collaboration](/notes/git/remotes-and-collaboration)

### Merge vs rebase?
Merge preserves history and adds a merge commit. Rebase replays your commits on top of another branch for a linear history but **rewrites commit hashes** — never rebase shared branches. → [Rebase & Advanced](/notes/git/rebase-and-advanced)

### What is a fast-forward merge?
When the target branch hasn't moved, Git just moves its pointer forward — no merge commit. → [Branching & Merging](/notes/git/branching-and-merging)

### How do you resolve a merge conflict?
Open the conflicted files, choose or combine the changes between the `<<<<<<<`/`=======`/`>>>>>>>` markers, remove the markers, `git add` the files, and commit (or `git merge --continue`).

### `git reset` vs `git revert`?
`reset` moves your branch back and rewrites history — only for local, unpushed commits. `revert` creates a **new commit** undoing an earlier one — safe for shared branches. → [Undoing Changes](/notes/git/undoing-changes)

### `reset --soft` vs `--mixed` vs `--hard`?
All move the branch. `--soft` keeps changes staged; `--mixed` (default) keeps them unstaged; `--hard` discards them.

### How do you recover a commit you "lost"?
`git reflog` shows every place HEAD has been; reset or create a branch at the lost commit.

### What does `git stash` do?
Saves uncommitted changes and cleans the working directory so you can switch tasks; `git stash pop` brings them back.

### What is `cherry-pick`?
Applying the changes from one specific commit onto the current branch — e.g. bringing a hotfix into a release branch.

### What is a detached HEAD?
HEAD pointing straight at a commit instead of a branch. New commits there belong to no branch, so create one (`git switch -c name`) before leaving.

### Why avoid `git push --force`?
It overwrites the remote branch and can delete teammates' work. If you must (after rebasing your own branch), use `--force-with-lease`.

### Which branching strategies have you used?
**GitHub Flow** (short-lived branches + PRs into `main`), **trunk-based development** (frequent small merges with feature flags), **Git Flow** (develop/release/hotfix branches for versioned releases).

### How do you find which commit introduced a bug?
`git bisect` — a binary search over commits, marking each as good or bad.

### What makes a good commit?
One logical change, a short imperative subject line ("Fix login redirect"), and a body explaining **why**. → [Everyday Commands](/notes/git/everyday-commands)

## Quick recap

- Working directory → staging → repository; fetch vs pull.
- Merge vs rebase (golden rule); conflicts; fast-forward.
- reset vs revert; reflog; stash; cherry-pick; force-with-lease.
- Branching strategies; bisect; good commits.
