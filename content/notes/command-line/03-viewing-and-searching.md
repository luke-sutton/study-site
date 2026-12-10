# Viewing & Searching

> **Remember:** `cat` prints a whole file, `less` lets you scroll through a long one, and `head` / `tail` show the start or end (`tail -f` follows a growing log). `grep` finds **text inside files**, and `find` finds **files by name**.

## Looking at files

```bash
cat README.md            # print the whole file
less server.log          # scroll: Space / b for pages, /word to search, q to quit
head -n 5 data.csv       # the first 5 lines
tail -n 20 server.log    # the last 20 lines
tail -f server.log       # keep showing new lines as they're added (Ctrl + C to stop)
wc -l data.csv           # count the lines
```

`tail -f` is the classic way to watch a server's log file while you use the app.

## Finding text with `grep`

`grep` prints every line that contains a pattern:

```bash
$ cat fruit.txt
apple
Banana
cherry
banana split
$ grep banana fruit.txt
banana split
$ grep -i banana fruit.txt
Banana
banana split
$ grep -c an fruit.txt
2
```

| Option | Does |
|---|---|
| `-i` | ignore upper/lower case |
| `-n` | show line numbers |
| `-r` | search every file in a folder and its subfolders |
| `-l` | list only the **names** of matching files |
| `-v` | show lines that **don't** match |
| `-c` | count the matching lines |
| `-w` | match whole words only |

```bash
grep -rn "TODO" src             # every TODO in the src folder, with file and line number
grep -rl "apiKey" .             # which files mention apiKey?
```

> **Tip:** **ripgrep** (`rg`) is a faster `grep` that skips `node_modules`, `.git` and anything in `.gitignore` automatically: `rg TODO`. VS Code's project search uses it.

## Finding files with `find`

```bash
find . -name "*.test.js"           # every test file below the current folder
find . -name "*.log" -mtime -1     # .log files changed in the last day
find src -type d                   # only folders (-type f for only files)
find . -name node_modules -prune -o -name "*.js" -print   # .js files, skipping node_modules
```

The first argument is **where** to start looking (`.` means here), then the conditions. Quote patterns like `"*.js"` so the shell doesn't expand the `*` first.

## Sorting and counting

```bash
$ cat visits.txt
home
about
home
contact
home
$ sort visits.txt | uniq -c | sort -rn
   3 home
   1 contact
   1 about
```

`sort` puts lines in order, `uniq -c` counts runs of identical lines (so it needs sorted input), and `sort -rn` sorts those counts as numbers, biggest first. The `|` joins commands together, which is the subject of the next page: [Pipes & Redirection](/notes/command-line/pipes-and-redirection).

## The same in PowerShell

| bash / zsh | PowerShell |
|---|---|
| `cat file` | `cat file` / `Get-Content file` |
| `head -n 5 file` | `Get-Content file -TotalCount 5` |
| `tail -n 20 file`, `tail -f file` | `Get-Content file -Tail 20`, add `-Wait` to follow |
| `grep -i text file` | `Select-String -Pattern text file` (case-insensitive by default) |
| `grep -rn text src` | `Get-ChildItem src -Recurse \| Select-String text` |
| `find . -name "*.js"` | `Get-ChildItem -Recurse -Filter *.js` |
| `wc -l file` | `(Get-Content file).Count` |

## Quick recap

- `cat`, `less`, `head`, `tail -f` to look at files.
- `grep` finds text in files: `-i`, `-n`, `-r`, `-l`, `-v`, `-c`.
- `find` finds files by name, type or age.
- `sort | uniq -c | sort -rn` counts and ranks lines.
