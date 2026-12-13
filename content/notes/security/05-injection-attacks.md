# Injection Attacks

> **Remember:** **Injection** happens when user input is pasted into something that gets **interpreted**: a SQL query, a shell command, a file path or a web page. The input stops being data and becomes **instructions**. The fix is always the same idea: keep **code and data separate**. Use **parameterised queries**, pass command arguments as a **list** (no shell), check paths stay inside their folder, and **encode** output.

## The idea in one example

A search box sends the name to look up, and the code builds a query by joining strings:

```text
Code:   "SELECT email FROM users WHERE name = '" + input + "'"

Input:  ann
Query:  SELECT email FROM users WHERE name = 'ann'                ✓ one user

Input:  nobody' OR '1'='1
Query:  SELECT email FROM users WHERE name = 'nobody' OR '1'='1'  ✗ every user
```

The attacker's `'` **closes** the text early, and the rest of their input is read as **SQL**. `'1'='1'` is always true, so the query returns every row. Other inputs could delete tables, read password hashes or log in as anyone.

## SQL injection and the fix: parameters

A **parameterised query** sends the SQL and the values **separately**. The database compiles the query first, then plugs the value in, so the value can never change the query's structure.

```js
import { DatabaseSync } from 'node:sqlite'

const db = new DatabaseSync(':memory:')
db.exec(`CREATE TABLE users (name TEXT, email TEXT);
         INSERT INTO users VALUES ('ann', 'ann@example.com'), ('ben', 'ben@example.com');`)

const input = "nobody' OR '1'='1"   // typed into a search box

// ✗ 1. Building SQL from strings: the quote ends the text and the rest becomes SQL
const unsafe = db.prepare(`SELECT email FROM users WHERE name = '${input}'`).all()
console.log(unsafe.length)   // 2: every user's email

// ✓ 2. A parameter: the input is only ever treated as a value
const safe = db.prepare('SELECT email FROM users WHERE name = ?').all(input)
console.log(safe.length)     // 0: nobody is called that
```

```python
import sqlite3

db = sqlite3.connect(":memory:")
db.executescript("""CREATE TABLE users (name TEXT, email TEXT);
                    INSERT INTO users VALUES ('ann', 'ann@example.com'), ('ben', 'ben@example.com');""")

user_input = "nobody' OR '1'='1"   # typed into a search box

# ✗ 1. Building SQL from strings: the quote ends the text and the rest becomes SQL
unsafe = db.execute(f"SELECT email FROM users WHERE name = '{user_input}'").fetchall()
print(len(unsafe))   # 2: every user's email

# ✓ 2. A parameter: the input is only ever treated as a value
safe = db.execute("SELECT email FROM users WHERE name = ?", (user_input,)).fetchall()
print(len(safe))     # 0: nobody is called that
```

```csharp
using Microsoft.Data.Sqlite;

using var db = new SqliteConnection("Data Source=:memory:");
db.Open();
new SqliteCommand("""
    CREATE TABLE users (name TEXT, email TEXT);
    INSERT INTO users VALUES ('ann', 'ann@example.com'), ('ben', 'ben@example.com');
    """, db).ExecuteNonQuery();

string input = "nobody' OR '1'='1";   // typed into a search box

// ✗ 1. Building SQL from strings: the quote ends the text and the rest becomes SQL
var unsafeCmd = new SqliteCommand($"SELECT email FROM users WHERE name = '{input}'", db);
Console.WriteLine(Count(unsafeCmd));   // 2: every user's email

// ✓ 2. A parameter: the input is only ever treated as a value
var safeCmd = new SqliteCommand("SELECT email FROM users WHERE name = $name", db);
safeCmd.Parameters.AddWithValue("$name", input);
Console.WriteLine(Count(safeCmd));     // 0: nobody is called that

static int Count(SqliteCommand cmd)
{
    using var reader = cmd.ExecuteReader();
    int n = 0;
    while (reader.Read()) n++;
    return n;
}
```

> **Warning:** Escaping quotes yourself (`input.replace("'", "''")`) is **not** the fix. There are always edge cases (other quote characters, encodings, numbers without quotes). Use parameters.

### ORMs and query builders

ORMs such as **EF Core**, **Prisma**, **SQLAlchemy** and **Django's ORM** use parameters for you, so normal queries are safe. Injection creeps back in when you write **raw SQL** inside them:

| Safe | Unsafe |
|---|---|
| EF Core `FromSql($"… WHERE name = {name}")` (the interpolation becomes a parameter) | `FromSqlRaw("… WHERE name = '" + name + "'")` |
| SQLAlchemy `text("… WHERE name = :name")` with `{"name": name}` | `text(f"… WHERE name = '{name}'")` |
| Prisma `` $queryRaw`… WHERE name = ${name}` `` | `$queryRawUnsafe("… WHERE name = '" + name + "'")` |

### Things parameters can't do

Parameters hold **values**, not table names, column names or `ASC`/`DESC`. For a "sort by" option, **map** the user's choice to a fixed list:

```js
const SORT_COLUMNS = { name: 'name', newest: 'created_at', price: 'price' }
const column = SORT_COLUMNS[req.query.sort] ?? 'name'      // never the raw input
const sql = `SELECT * FROM products ORDER BY ${column}`
```

### Defence in depth

- The app's database user should have **least privilege**: no `DROP`, no access to other databases.
- Stored procedures help only if **they** don't build SQL from their parameters inside.
- Validation (an ID must be a number) reduces the risk but is not a replacement for parameters.

## Command injection

The same thing happens with **shell commands**. Running a command through the shell lets characters like `;`, `&&`, `|` and `$( )` start **new** commands:

```js
import { exec, execFile } from 'node:child_process'

const fileName = 'report.txt; echo HACKED'    // from the user

// ✗ exec runs a shell: the ; starts a second command, which prints "HACKED"
exec(`echo processing ${fileName}`)

// ✓ execFile runs the program directly, with arguments as a list. No shell, so ; is just a character
execFile('wc', ['-c', fileName])              // wc looks for a file literally called "report.txt; echo HACKED"
```

| Language | ✗ Uses a shell | ✓ Arguments as a list |
|---|---|---|
| JavaScript (Node.js) | `exec(string)`, `spawn(…, { shell: true })` | `execFile(program, [args])`, `spawn(program, [args])` |
| Python | `os.system(string)`, `subprocess.run(string, shell=True)` | `subprocess.run([program, arg1, arg2])` |
| C# | `Process.Start("bash", "-c \"…\" ")` | `ProcessStartInfo` with `ArgumentList.Add(arg)` |

Better still, avoid running programs at all: use a library (an image library instead of calling ImageMagick, a zip library instead of calling `zip`).

## Path traversal

If a user's input becomes part of a **file path**, `../` lets them climb out of the folder you meant: `GET /download?file=../../../etc/passwd`.

Work out the full, real path, then check it's still inside the allowed folder:

```js
import path from 'node:path'

const UPLOADS = path.resolve('/srv/app/uploads')

function safePath(fileName) {
  const full = path.resolve(UPLOADS, fileName)           // 1. work out the real, absolute path
  if (!full.startsWith(UPLOADS + path.sep)) {            // 2. is it still inside the folder?
    throw new Error('Invalid file name')
  }
  return full
}

console.log(safePath('cat.png'))   // /srv/app/uploads/cat.png
try {
  safePath('../../../etc/passwd')
} catch (e) {
  console.log(e.message)           // Invalid file name
}
```

```python
from pathlib import Path

UPLOADS = Path("/srv/app/uploads").resolve()


def safe_path(file_name):
    full = (UPLOADS / file_name).resolve()   # 1. work out the real, absolute path
    if not full.is_relative_to(UPLOADS):     # 2. is it still inside the folder?
        raise ValueError("Invalid file name")
    return full


print(safe_path("cat.png"))   # /srv/app/uploads/cat.png
try:
    safe_path("../../../etc/passwd")
except ValueError as e:
    print(e)                  # Invalid file name
```

```csharp
string uploads = Path.GetFullPath("/srv/app/uploads");

string SafePath(string fileName)
{
    string full = Path.GetFullPath(Path.Combine(uploads, fileName));        // 1. work out the real, absolute path
    if (!full.StartsWith(uploads + Path.DirectorySeparatorChar))            // 2. is it still inside the folder?
        throw new ArgumentException("Invalid file name");
    return full;
}

Console.WriteLine(SafePath("cat.png"));   // /srv/app/uploads/cat.png
try
{
    SafePath("../../../etc/passwd");
}
catch (ArgumentException e)
{
    Console.WriteLine(e.Message);         // Invalid file name
}
```

> **Tip:** The safest design is to never use the user's file name at all. Save uploads under a **generated** name (a GUID), keep the original name in the database for display, and look files up by ID.

## Insecure deserialisation

**Deserialising** turns bytes or text back into objects. Some formats let the **data choose which types to create** and which code runs while it's rebuilt, so data from a user can become instructions, just like injection.

Python's `pickle` is the classic example: unpickling can call any function the person who made the data chose.

```python
import json
import pickle


class Evil:
    def __reduce__(self):                                    # 1. tells pickle how to rebuild the object...
        return (print, ("This ran during pickle.loads!",))   # ...an attacker picks any function


data = pickle.dumps(Evil())    # the attacker sends these bytes
pickle.loads(data)             # ✗ prints: This ran during pickle.loads!

# ✓ JSON only ever gives back plain data: dicts, lists, strings, numbers
order = json.loads('{"id": 42, "qty": 2}')
print(order["qty"])            # 2
```

An attacker would call `os.system` instead of `print`. The same risk exists elsewhere: .NET's old `BinaryFormatter`, Newtonsoft.Json with `TypeNameHandling` turned on (the JSON names a .NET type to create), and Java's built-in serialisation.

The fix:

- Never use `pickle`, `BinaryFormatter` or similar on data from outside your app (requests, cookies, uploaded files, queues other systems write to).
- Use **JSON** and deserialise into a **fixed, simple type** (a DTO) that you chose, then validate it.
- If you must trust serialised data you produced yourself (for example in a cookie), **sign** it so you can tell it hasn't been changed.

## Other kinds of injection

| Kind | Interpreted by | Defence |
|---|---|---|
| **Cross-site scripting (XSS)** | The browser (HTML/JavaScript) | Encode output; avoid `innerHTML`/`v-html` (see [XSS & CSRF](/notes/security/xss-and-csrf)) |
| **NoSQL injection** | MongoDB query objects | Don't pass request objects straight into queries; `{ "$ne": null }` can match everything |
| **Template injection** | Server template engines | Never build a template from user input; pass input as data |
| **Log injection** | Whoever reads the logs | Remove newlines from logged input (see [Logging, Monitoring & Incident Response](/notes/security/logging-monitoring-and-incident-response)) |
| **Header injection** | HTTP | Reject `\r\n` in values used in headers or redirects |
| **LDAP / XPath injection** | Directory and XML queries | Library escaping functions; parameterised APIs |

## Spotting injection in code

When reading or reviewing code, look for **input being joined into a string** that something else will interpret:

- `+`, `${…}`, f-strings or `$"…"` inside SQL, shell commands, file paths, HTML or regular expressions,
- functions with `Raw`, `Unsafe`, `exec`, `eval`, `shell=True` or `innerHTML` in the name,
- user input reaching `eval()` or `new Function()`: never do this.

## Quick recap

- Injection = input becomes instructions in SQL, a shell, a path, HTML or another interpreter.
- Parameterised queries stop SQL injection; ORMs use them unless you write raw SQL with string joining.
- Map choices like sort columns to a fixed list; parameters only hold values.
- Run programs with argument lists, not a shell; better, use a library.
- Resolve paths and check they stay inside the folder; prefer generated file names.
- Never `pickle.loads` (or similar) untrusted data; deserialise JSON into a fixed DTO.
- Look for string-building near anything that interprets text, and functions named `Raw`, `Unsafe`, `exec` or `eval`.
