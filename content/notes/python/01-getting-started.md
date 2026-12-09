# Getting Started

> **Remember:** Python is a readable, general-purpose language. **Indentation is part of the syntax** — blocks are defined by indenting, not by braces.

## Running Python

| How | Command |
|---|---|
| Run a file | `python3 app.py` (Windows: `py app.py`) |
| Interactive REPL | `python3` — type code, see results immediately (`exit()` to quit) |
| Check the version | `python3 --version` |
| Notebooks | Jupyter / VS Code notebooks for data work |

## Your first program

```python
# app.py
name = "World"
print(f"Hello, {name}!")
```

```bash
python3 app.py     # Hello, World!
```

## Syntax basics

```python
# Comments start with a hash
count = 0                      # no let/var, no semicolons

if count == 0:                 # a colon starts a block...
    print("zero")              # ...and the block is indented (4 spaces)
    print("still in the block")
print("outside the block")

total = (1 + 2 +               # brackets let a statement span lines
         3 + 4)
```

| Rule | Detail |
|---|---|
| Blocks | A colon `:` then **indentation** (4 spaces is standard) |
| Case-sensitive | `name` and `Name` are different |
| Naming | `snake_case` variables/functions, `PascalCase` classes, `UPPER_CASE` constants |
| Strings | `'single'` or `"double"` quotes; `"""triple"""` for multi-line |
| Style guide | **PEP 8** — format automatically with **Black** or **Ruff** |

> **Gotcha:** Mixing tabs and spaces causes `IndentationError`. Let your editor insert spaces.

## Printing output

```python
print("Hello")
print("a", "b", 3)                # a b 3 — separated by spaces
print("a", "b", sep="-")          # a-b
print("no newline", end="")
print(f"Total: {total:.2f}")      # formatted
```

## Reading input

```python
name = input("What's your name? ")    # always returns a string
age = int(input("Age? "))             # convert to a number
```

Command-line arguments: `import sys; sys.argv`.

## The `main` guard

```python
def main():
    print("Running")

if __name__ == "__main__":     # true only when this file is run directly
    main()
```

## Tooling you'll meet

| Tool | Purpose |
|---|---|
| **pip** | Installs packages from PyPI |
| **venv** | Isolated environment per project |
| **uv** / **Poetry** | Modern project & dependency managers |
| **Ruff** / **Black** | Lint and format |
| **mypy** / **Pyright** | Type checking |
| **pytest** | Testing |

## The Zen of Python

Run `import this`. Highlights: *"Readability counts."* *"Explicit is better than implicit."* *"Simple is better than complex."*

## Quick recap

- Run with `python3 file.py`; experiment in the REPL.
- Colons + indentation make blocks; `#` comments; `snake_case`.
- `print()` to output, `input()` to read (always a string).
- `if __name__ == "__main__":` for runnable scripts.
