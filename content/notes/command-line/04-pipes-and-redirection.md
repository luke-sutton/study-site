# Pipes & Redirection

> **Remember:** Commands read from **standard input** and write to **standard output** (and errors to **standard error**). A pipe `|` sends one command's output into the next command. `>` saves output to a file (replacing it), `>>` adds to the end, and `2>` redirects errors. `&&` runs the next command only if the last one **succeeded**.

## Three streams

Every command has three channels:

| Stream | Number | Normally goes to |
|---|---|---|
| **standard input** (stdin) | 0 | your keyboard |
| **standard output** (stdout) | 1 | the screen |
| **standard error** (stderr) | 2 | the screen too, but it's a separate channel |

Keeping errors separate means you can save the real output to a file and still see the errors on screen.

## Pipes: join commands together

The `|` (pipe) sends the output of the left command into the input of the right one. Small tools that each do one thing combine into something powerful:

```bash
$ cat visits.txt | sort | uniq -c | sort -rn | head -n 1
   3 home
```

Read it left to right: take the lines, sort them, count identical neighbours, sort by count (biggest first), and keep the top one.

```bash
ls | wc -l                          # how many things are in this folder?
history | grep "git push"           # find a command you ran before
ps aux | grep node                  # is a node process running?
cat package.json | grep version     # the version line of package.json
```

## Redirection: send output to a file

```bash
$ echo "first" > notes.txt     # > creates or REPLACES the file
$ echo "second" >> notes.txt   # >> appends to the end
$ cat notes.txt
first
second
```

| Syntax | Does |
|---|---|
| `cmd > file` | stdout to a file, replacing it |
| `cmd >> file` | stdout to the end of a file |
| `cmd 2> errors.txt` | stderr to a file |
| `cmd > out.txt 2>&1` | stdout to a file, then errors to the **same** place |
| `cmd > /dev/null` | throw the output away |
| `cmd < input.txt` | read stdin from a file instead of the keyboard |

> **Warning:** `>` empties the file **before** the command runs. `sort data.txt > data.txt` leaves you with an **empty** file. Write to a new file, then rename it.

### Sending errors and output to the same file

Redirections are read **left to right**, and `2>&1` means "send errors to wherever stdout points **right now**", not "wherever it ends up":

```bash
$ ls missing.txt > out.txt 2>&1     # stdout → out.txt, then errors → out.txt too
$ cat out.txt
ls: missing.txt: No such file or directory

$ ls missing.txt 2>&1 > out.txt     # errors → the screen (where stdout still is), then stdout → out.txt
ls: missing.txt: No such file or directory
$ cat out.txt                       # empty
```

To capture everything in one file, write `> file 2>&1`, in that order. (Bash and zsh also accept `&> file` as a shortcut.)

## Running commands one after another

| Syntax | Runs the second command… | Example |
|---|---|---|
| `a ; b` | always | `cd app ; ls` |
| `a && b` | only if `a` **succeeded** | `npm test && git push` |
| `a \|\| b` | only if `a` **failed** | `mkdir logs \|\| echo "already exists"` |

`&&` is the one you'll use most: `npm install && npm run build` stops at the first failure instead of carrying on with broken results.

## Exit codes

Every command finishes with an **exit code**: `0` means success, anything else means failure. `&&` and `||` use it, and so does CI (a failing test command exits with a non-zero code, which fails the build). You can see the last one with `echo $?`:

```bash
$ ls README.md
README.md
$ echo $?
0
$ ls missing.txt
ls: missing.txt: No such file or directory
$ echo $?
1
```

(The exact error wording varies between macOS and Linux.)

## The same in PowerShell

PowerShell has pipes, `>`, `>>`, `2>` and `;`, and since PowerShell 7 also `&&` and `||`. The big difference: PowerShell pipes **objects**, not text, so you filter by property instead of by text:

```powershell
Get-ChildItem | Where-Object { $_.Length -gt 1MB } | Sort-Object Length -Descending
```

## Quick recap

- stdin, stdout and stderr are three separate streams.
- `|` pipes output into the next command.
- `>` replaces a file, `>>` appends, `2>` redirects errors, `2>&1` merges them (put it **after** `> file`).
- `&&` runs the next command only on success; exit code `0` means success.
