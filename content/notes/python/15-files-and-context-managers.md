# Files & Context Managers

> **Remember:** Open files with `with open(...) as f:` so they're **always closed**, even if an error happens. Use `pathlib.Path` for paths and always pass `encoding="utf-8"` for text.

## Reading files

```python
with open("notes.txt", encoding="utf-8") as f:
    content = f.read()             # whole file as one string

with open("notes.txt", encoding="utf-8") as f:
    for line in f:                 # line by line — memory friendly
        print(line.rstrip())

with open("notes.txt", encoding="utf-8") as f:
    lines = f.readlines()          # list of lines
```

## Writing files

```python
with open("out.txt", "w", encoding="utf-8") as f:
    f.write("Hello\n")

with open("log.txt", "a", encoding="utf-8") as f:   # append
    print("New entry", file=f)
```

| Mode | Meaning |
|---|---|
| `"r"` | Read (default) |
| `"w"` | Write — **overwrites** the file |
| `"a"` | Append to the end |
| `"x"` | Create; fail if it exists |
| `"b"` | Binary, e.g. `"rb"`, `"wb"` for images |
| `"+"` | Read and write |

## pathlib

```python
from pathlib import Path

path = Path("reports") / "2025" / "sales.csv"    # / joins paths on any OS
path.exists()
path.name, path.stem, path.suffix                 # 'sales.csv', 'sales', '.csv'
path.parent.mkdir(parents=True, exist_ok=True)
path.write_text("a,b\n1,2", encoding="utf-8")
text = path.read_text(encoding="utf-8")
for p in Path(".").glob("*.py"):                  # find files
    print(p)
```

## JSON and CSV

```python
import json
with open("data.json", encoding="utf-8") as f:
    data = json.load(f)                 # file → Python
with open("data.json", "w", encoding="utf-8") as f:
    json.dump(data, f, indent=2)        # Python → file
json.loads('{"a": 1}'), json.dumps({"a": 1})   # strings

import csv
with open("people.csv", newline="", encoding="utf-8") as f:
    for row in csv.DictReader(f):
        print(row["name"])
```

## Context managers

A **context manager** sets something up and guarantees clean-up. `with` calls `__enter__` at the start and `__exit__` at the end — even if an exception is raised.

Used for files, locks, database connections and transactions, temporary directories, timers.

### Writing your own

```python
from contextlib import contextmanager
import time

@contextmanager
def timer(label):
    start = time.perf_counter()
    try:
        yield                                  # the body of the with-block runs here
    finally:
        print(f"{label}: {time.perf_counter() - start:.3f}s")

with timer("load"):
    load_data()
```

Or as a class:

```python
class Connection:
    def __enter__(self):
        self.conn = connect()
        return self.conn
    def __exit__(self, exc_type, exc, tb):
        self.conn.close()
        return False          # don't swallow exceptions
```

## Quick recap

- `with open(path, mode, encoding="utf-8") as f:` — always closed.
- `"w"` overwrites, `"a"` appends, `"b"` for binary.
- `pathlib.Path` with `/` to join paths.
- `json.load`/`dump` for files, `loads`/`dumps` for strings.
- Write context managers with `@contextmanager` or `__enter__`/`__exit__`.
