---
level: 1
time: 1–2 weekends
stack: Python, CSV, argparse, pytest
summary: A command-line tool that reads bank-statement CSV files, categorises spending and prints a monthly report.
---
# Python Expense Report CLI

> **Remember:** Small command-line tools are perfect for practising a language's basics: **reading files**, **looping**, **dictionaries**, **functions** and **tests** — with no UI to distract you.

## Overview

A command-line program that reads one or more bank-statement CSV files, assigns each transaction a category using keyword rules, and prints a monthly summary — total spent per category, biggest expenses and month-on-month change. It can also export the summary to a new CSV.

```bash
python expenses.py statements/*.csv --month 2025-03 --export report.csv
```

**User stories**

- As a user, I can point the tool at my CSV exports and get totals per category.
- As a user, I can define my own categories in a simple config file.
- As a user, I see which transactions weren't categorised so I can add rules.

## What you'll learn

- Reading files and CSVs — [Files & Context Managers](/notes/python/files-and-context-managers)
- Dictionaries, `Counter` and `defaultdict` — [Collections](/notes/python/collections)
- Loops and comprehensions — [Loops](/notes/python/loops), [Comprehensions & Generators](/notes/python/comprehensions-and-generators)
- Functions and dataclasses — [Functions](/notes/python/functions), [Classes & Objects](/notes/python/classes-and-objects)
- Virtual environments and packages — [Modules & Packages](/notes/python/modules-and-packages)

## Core features

- [ ] Read one or more CSV files (date, description, amount)
- [ ] Categorise by keyword rules from a JSON config (`"TESCO": "Groceries"`)
- [ ] Filter by month
- [ ] Print totals per category, sorted, with percentages
- [ ] List uncategorised transactions
- [ ] Export the summary to CSV
- [ ] Unit tests with pytest

## Step-by-step plan

### Step 1 — Set up

```bash
mkdir expense-report && cd expense-report
python3 -m venv .venv && source .venv/bin/activate
pip install pytest
git init
```

### Step 2 — Model a transaction

```python
from dataclasses import dataclass
from datetime import date
from decimal import Decimal

@dataclass(frozen=True)
class Transaction:
    date: date
    description: str
    amount: Decimal          # Decimal, not float, for money
```

### Step 3 — Read the CSV

```python
import csv

def read_transactions(path: str) -> list[Transaction]:
    with open(path, newline="", encoding="utf-8") as f:
        return [
            Transaction(date.fromisoformat(row["Date"]), row["Description"], Decimal(row["Amount"]))
            for row in csv.DictReader(f)
        ]
```

### Step 4 — Categorise

```python
def categorise(t: Transaction, rules: dict[str, str]) -> str:
    text = t.description.upper()
    for keyword, category in rules.items():
        if keyword in text:
            return category
    return "Uncategorised"
```

### Step 5 — Summarise and print

Use a `defaultdict(Decimal)` to total amounts per category, sort by value, and print an aligned table with f-strings (`f"{name:<15}{total:>10.2f}"`).

### Step 6 — Command-line arguments

Use `argparse` for the file paths, `--month` and `--export`. Wrap everything in `main()` behind `if __name__ == "__main__":`.

### Step 7 — Test it

```python
def test_categorise_matches_keyword_case_insensitively():
    t = Transaction(date(2025, 3, 1), "tesco stores 123", Decimal("-12.50"))
    assert categorise(t, {"TESCO": "Groceries"}) == "Groceries"
```

## Tips & gotchas

> **Gotcha:** Never use `float` for money — `0.1 + 0.2` isn't `0.3`. Use `Decimal` from strings.

> **Tip:** Bank exports differ (column names, date formats, debits as negatives or a separate column). Write one small "adapter" function per bank that converts rows into your `Transaction` type.

- Keep functions pure (input → output) so they're easy to test; only `main()` reads files and prints.
- Handle bad rows gracefully: skip them with a warning instead of crashing.

## Stretch goals

- Charts with matplotlib saved as PNG.
- Store transactions in SQLite and query them with SQL.
- Package it with `pyproject.toml` so it installs as a command (`expenses`).
- Add type checking with mypy and formatting with Ruff.

## Show it off

- Talking points: `Decimal` for money, dataclasses, pure functions + tests, the adapter idea for different CSV formats.
