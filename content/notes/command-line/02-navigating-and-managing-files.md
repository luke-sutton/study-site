# Navigating & Managing Files

> **Remember:** You're always **in** a folder (the **working directory**): `pwd` shows it, `ls` lists it and `cd` changes it. Paths are **absolute** (from the root, `/Users/sam/app`) or **relative** (from where you are, `src/main.js`). `.` is "here", `..` is "up one", and `~` is your home folder.

## Where am I, and what's here?

```bash
$ pwd
/Users/sam/projects/shop
$ ls
README.md  package.json  src
$ ls -la
total 16
drwxr-xr-x   6 sam  staff  192 Mar  3 10:12 .
drwxr-xr-x   9 sam  staff  288 Mar  3 09:40 ..
-rw-r--r--   1 sam  staff   10 Mar  3 10:00 .env
-rw-r--r--   1 sam  staff   48 Mar  3 10:01 README.md
-rw-r--r--   1 sam  staff  310 Mar  3 10:02 package.json
drwxr-xr-x   4 sam  staff  128 Mar  3 10:12 src
```

| Command | Does |
|---|---|
| `pwd` | **p**rint **w**orking **d**irectory: where you are |
| `ls` | list the files and folders here |
| `ls -l` | long format: permissions, size, date |
| `ls -a` | include **hidden** files (names starting with `.`, like `.env` and `.git`) |
| `ls src` | list a different folder |

In the long listing, a line starting with `d` is a **directory** (folder) and `-` is a regular file.

## Moving around

```bash
cd src             # go into the src folder (relative path)
cd ..              # go up one level
cd ../..           # go up two levels
cd ~               # go to your home folder (plain `cd` does the same)
cd /etc            # go to an absolute path
cd -               # go back to the previous folder
```

| Symbol | Means | Example |
|---|---|---|
| `/` at the start | the **root** of the file system: an absolute path | `/Users/sam/projects` |
| `~` | your **home** folder | `~/projects` |
| `.` | the **current** folder | `./run.sh` |
| `..` | the **parent** folder | `../shared` |

> **Tip:** Drag a folder from Finder or Explorer onto the terminal window to paste its full path.

## Creating, copying, moving and deleting

```bash
mkdir notes                  # make a folder
mkdir -p src/components/ui   # make nested folders in one go
touch notes/todo.txt         # create an empty file (or update its timestamp)
cp notes/todo.txt notes/backup.txt      # copy a file
cp -r src src-copy                      # copy a folder and everything in it
mv notes/backup.txt notes/old.txt       # rename a file
mv notes/old.txt ~/Desktop/             # move a file into another folder
rm notes/todo.txt                       # delete a file
rm -r src-copy                          # delete a folder and everything in it
```

> **Warning:** `rm` does **not** use the bin: deleted files are gone. Be especially careful with `rm -r` and never run `rm -rf` on a path you haven't double-checked. Add `-i` (`rm -ri`) to be asked before each deletion.

## Wildcards and spaces

A `*` matches any characters in file names, and the shell expands it before running the command:

```bash
ls *.md            # every file ending in .md in this folder
rm *.log           # delete every .log file (check with `ls *.log` first!)
cp images/*.png public/
```

File names with spaces must be **quoted** or the space escaped, otherwise the shell treats them as two arguments:

```bash
cd "My Documents"
cd My\ Documents
```

## The same in PowerShell

| bash / zsh | PowerShell | Notes |
|---|---|---|
| `pwd` | `pwd` / `Get-Location` | |
| `ls`, `ls -a` | `ls` / `dir` / `Get-ChildItem`, add `-Force` for hidden files | |
| `cd` | `cd` / `Set-Location` | |
| `mkdir -p a/b` | `mkdir a/b` / `New-Item -ItemType Directory a/b` | creates parent folders automatically |
| `touch file.txt` | `New-Item file.txt` | |
| `cp`, `cp -r` | `cp` / `Copy-Item`, add `-Recurse` for folders | |
| `mv` | `mv` / `Move-Item` | |
| `rm`, `rm -r` | `rm` / `Remove-Item`, add `-Recurse` for folders | |

PowerShell understands `/` and `\` in paths, `~`, `.` and `..`, and many bash-style names (`ls`, `cd`, `cp`, `mv`, `rm`) as **aliases**, but their options are different.

## Quick recap

- `pwd` where am I, `ls -la` what's here, `cd` move.
- Absolute paths start at `/`; relative paths start from where you are. `~` home, `.` here, `..` up.
- `mkdir -p`, `touch`, `cp -r`, `mv`, `rm` (`rm -r` for folders, with care: no bin).
- `*` matches many files; quote names with spaces.
