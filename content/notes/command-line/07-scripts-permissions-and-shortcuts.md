# Scripts, Permissions & Shortcuts

> **Remember:** A **shell script** is a text file of commands that starts with a **shebang** (`#!/usr/bin/env bash`) and is made runnable with `chmod +x`. Files have **read, write and execute** permissions for the owner, group and everyone else. Use `sudo` only when you really need administrator rights, and make **aliases** for commands you type a lot.

## Shell scripts

If you run the same few commands often, put them in a script:

```bash
#!/usr/bin/env bash
# setup.sh: install dependencies and check the project builds
set -euo pipefail          # stop at the first error, and on unset variables

echo "Installing packages…"
npm install

echo "Running the tests…"
npm test

echo "Done!"
```

```bash
chmod +x setup.sh      # make it executable (once)
./setup.sh             # run it: ./ means "the file in this folder"
```

| Part | Purpose |
|---|---|
| `#!/usr/bin/env bash` | the **shebang**: says which program runs the script |
| `set -euo pipefail` | stop on any error (`-e`), on unset variables (`-u`), and when part of a pipe fails |
| `$1`, `$2` | the script's arguments: `./deploy.sh staging` makes `$1` equal `staging` |
| `"$VAR"` | always quote variables, so values with spaces don't break apart |

A small example with an argument and an `if`:

```bash
#!/usr/bin/env bash
set -euo pipefail

name="${1:-world}"          # first argument, or "world" if none was given
if [ "$name" = "world" ]; then
  echo "Hello, world!"
else
  echo "Hello, $name!"
fi
```

```bash
$ ./hello.sh
Hello, world!
$ ./hello.sh Sam
Hello, Sam!
```

For anything longer than a screen, consider writing the script in Python or JavaScript instead: they're easier to read and test.

## Quotes and command substitution

The kind of quotes decides whether the shell changes the text before using it:

```bash
$ name="Sam"                 # no spaces around = when setting a variable
$ echo "Hello, $name"        # double quotes: variables are replaced
Hello, Sam
$ echo 'Hello, $name'        # single quotes: everything stays exactly as typed
Hello, $name
$ count=$(grep -c TODO notes.txt)   # $( ) runs a command and uses its output
$ echo "Found $count TODOs"
Found 2 TODOs
```

| Syntax | Means |
|---|---|
| `"…"` | text, but `$name` and `$( )` inside are replaced; spaces stay part of one argument |
| `'…'` | text exactly as typed: nothing is replaced (handy for JSON and patterns) |
| `$name` or `${name}` | the variable's value |
| `$(command)` | the command's output, inserted in place |

## Conditions and loops in scripts

`[ … ]` tests something, and `for` repeats commands for each item in a list:

```bash
if [ -f notes.txt ]; then
  echo "notes.txt exists"
fi

for file in *.log; do          # once for each .log file in this folder
  echo "Archiving $file"
done
```

| Test | True when |
|---|---|
| `[ -f path ]` | a file exists at `path` |
| `[ -d path ]` | a folder exists at `path` |
| `[ -z "$var" ]` | the variable is empty |
| `[ "$a" = "$b" ]` | the two strings are equal (`!=` for not equal) |
| `[ "$n" -gt 5 ]` | a number comparison (`-eq`, `-ne`, `-lt`, `-gt`) |

> **Gotcha:** The spaces inside `[ ` and ` ]` and around `=` are required. `[ "$a"="$b" ]` is one non-empty string, which is always true.

## File permissions

```bash
$ ls -l setup.sh
-rwxr-xr-x  1 sam  staff  162 Mar  3 10:20 setup.sh
```

The first column is the file type (`-` file, `d` folder) and then three sets of `rwx`:

| Characters | Who | Here |
|---|---|---|
| `rwx` | the **owner** (sam) | read, write, execute |
| `r-x` | the **group** (staff) | read and execute |
| `r-x` | **everyone else** | read and execute |

| Command | Does |
|---|---|
| `chmod +x file` | let everyone execute it |
| `chmod 644 file` | owner can read and write; everyone else can read (a normal file) |
| `chmod 755 file` | owner can do everything; everyone else can read and execute (scripts, folders) |
| `chmod 600 ~/.ssh/id_ed25519` | only the owner can read or write it (private keys must be like this) |

In the numbers, read = 4, write = 2 and execute = 1, added together for the owner, group and others: `7` = rwx, `6` = rw-, `5` = r-x, `4` = r--.

## `sudo`

`sudo` runs one command as the administrator ("superuser"). You'll need it for system changes, such as installing packages with `apt` on Linux.

> **Warning:** Don't use `sudo` to get around errors in your own projects. `sudo npm install` creates files your normal user can't change, causing **more** permission errors later. If a project command needs `sudo`, something is set up wrong; fix the cause instead.

## Aliases

An **alias** is a shortcut for a longer command. Add them to `~/.zshrc` (or `~/.bashrc`):

```bash
alias ll="ls -la"
alias gs="git status"
alias serve="npm run dev"
```

Open a new terminal (or `source ~/.zshrc`), and `ll` now runs `ls -la`.

## SSH: working on another machine

**SSH** opens a secure shell on a remote computer, such as a server:

```bash
ssh-keygen -t ed25519 -C "sam@example.com"    # create a key pair (once)
cat ~/.ssh/id_ed25519.pub                      # the PUBLIC key: safe to share
ssh deploy@203.0.113.10                         # log in to a server as the user "deploy"
scp backup.sql deploy@203.0.113.10:/tmp/        # copy a file to it
```

The **public** key (`.pub`) goes on servers and services such as GitHub; the **private** key never leaves your machine. See [Remotes & Collaboration](/notes/git/remotes-and-collaboration) for using SSH keys with Git.

## More keyboard shortcuts

| Keys | Does |
|---|---|
| **Ctrl + R** | search history: type part of an old command, press Ctrl + R again for older matches |
| **Ctrl + U** | delete from the cursor to the start of the line |
| **Ctrl + W** | delete the previous word |
| **Ctrl + D** | end input, or close the shell on an empty line |
| `!!` | repeat the last command (e.g. `sudo !!`) |
| **Alt + .** (Esc + . on a Mac) | insert the last argument of the previous command |

## Quick recap

- Scripts start with a shebang, use `set -euo pipefail`, and need `chmod +x`.
- Double quotes replace `$variables`; single quotes keep text exactly; `$(command)` inserts a command's output.
- `if [ -f file ]` tests things (spaces required); `for f in *.log; do …; done` loops.
- Permissions are read/write/execute for owner, group and others (`755`, `644`, `600`).
- Use `sudo` only for real system changes, never to force project commands.
- Aliases in `~/.zshrc` save typing; SSH keys let you log in to servers securely.
