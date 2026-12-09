# Modules & Packages

> **Remember:** A **module** is a `.py` file, a **package** is a folder of modules. Install third-party packages from **PyPI** with `pip`, always inside a **virtual environment** per project.

## Importing

```python
import math                          # use as math.sqrt(16)
from datetime import datetime, timedelta
from collections import Counter as C # alias
import numpy as np                   # common convention
from .utils import helper            # relative import inside a package
```

> **Tip:** Avoid `from module import *` — it hides where names come from and can overwrite your own.

## Your own modules

```text
my_app/
  main.py
  utils.py
  services/
    __init__.py      # marks a package (can be empty)
    email.py
```

```python
# main.py
from utils import slugify
from services.email import send_email
```

A module's top-level code runs **once**, the first time it's imported. Use the guard for code that should only run when the file is executed directly:

```python
if __name__ == "__main__":
    main()
```

## The standard library ("batteries included")

| Module | For |
|---|---|
| `os`, `pathlib`, `shutil` | Files and directories |
| `sys` | Interpreter, `argv`, paths |
| `json`, `csv` | Data formats |
| `datetime`, `time` | Dates and times |
| `math`, `random`, `statistics`, `decimal` | Numbers |
| `re` | Regular expressions |
| `collections`, `itertools`, `functools` | Data structures and functional tools |
| `logging` | Logging |
| `unittest` | Tests (most people use pytest) |
| `argparse` | Command-line arguments |
| `subprocess` | Run other programs |
| `urllib`, `http` | Basic HTTP |

## Virtual environments

```bash
python3 -m venv .venv            # create
source .venv/bin/activate        # activate (Windows: .venv\Scripts\activate)
pip install requests             # install into this project only
pip list
pip freeze > requirements.txt    # record exact versions
pip install -r requirements.txt  # reproduce on another machine
deactivate
```

Why? Each project gets its **own** package versions — no clashes between projects or with your system Python. Add `.venv/` to `.gitignore`.

## pyproject.toml

The modern place for project metadata and dependencies:

```toml
[project]
name = "my-app"
version = "0.1.0"
requires-python = ">=3.11"
dependencies = ["requests>=2.31", "fastapi"]

[project.optional-dependencies]
dev = ["pytest", "ruff"]
```

## Modern tools

| Tool | Does |
|---|---|
| **uv** | Very fast installer, venv and project manager (`uv add requests`, `uv run app.py`) |
| **Poetry** | Dependency management and packaging |
| **pipx** | Install command-line tools in their own isolated envs |

## Popular packages

| Area | Packages |
|---|---|
| Web APIs | FastAPI, Flask, Django |
| HTTP | requests, httpx |
| Data | pandas, NumPy, Polars |
| Databases | SQLAlchemy, psycopg |
| Testing | pytest |
| Validation | Pydantic |

## Quick recap

- `import x`, `from x import y`, `import x as z`; avoid `import *`.
- Modules run once on first import; use the `__main__` guard.
- One `venv` per project; `pip install`, `requirements.txt` or `pyproject.toml`.
- The standard library covers a lot before you need PyPI.
