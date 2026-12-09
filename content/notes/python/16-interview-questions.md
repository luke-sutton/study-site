# Interview Questions

> **Remember:** Python interviews love **mutability**, **the GIL**, **generators**, **decorators** and Pythonic idioms. Give a definition, a two-line example, and a gotcha.

## Fundamentals

### Is Python dynamically or statically typed?
**Dynamically** typed (names can point to any type) but **strongly** typed (`"5" + 1` raises `TypeError`). Type hints are optional and not enforced at runtime. → [Variables & Data Types](/notes/python/variables-and-data-types)

### Mutable vs immutable types?
Mutable: `list`, `dict`, `set` — can change in place. Immutable: `int`, `float`, `str`, `tuple`, `frozenset`. Only immutable (hashable) values can be dict keys or set members.

### List vs tuple?
Lists are mutable and for collections that change; tuples are immutable, hashable, slightly faster, and suit fixed records or dict keys. → [Collections](/notes/python/collections)

### `is` vs `==`?
`==` compares **values**; `is` compares **identity** (same object). Use `is` only for `None` (`x is None`).

### What happens with a mutable default argument?
`def f(items=[])` creates the list **once** when the function is defined, so it's shared between calls. Use `items=None` and create a new list inside. → [Functions](/notes/python/functions)

## Functions

### What are `*args` and `**kwargs`?
`*args` collects extra positional arguments into a **tuple**; `**kwargs` collects extra keyword arguments into a **dict**. They're also used to forward arguments in decorators.

### What is a decorator?
A function that takes a function and returns a new one, adding behaviour around it. `@timer` above `def f` means `f = timer(f)`. Use `functools.wraps` to keep metadata. → [Decorators](/notes/python/decorators)

### What is a generator?
A function using `yield` that produces values **lazily**, one at a time, keeping memory low. Generators can only be iterated **once**. → [Comprehensions & Generators](/notes/python/comprehensions-and-generators)

### What is a list comprehension?
A concise way to build a list: `[x * x for x in nums if x > 0]`. There are dict and set comprehensions, and generator expressions with `( )`.

### Explain LEGB scope.
Names are looked up **L**ocal → **E**nclosing → **G**lobal → **B**uilt-in. Use `global` / `nonlocal` to **assign** to outer names.

## Objects

### What is `self`?
The instance a method is called on, passed **explicitly** as the first parameter. → [Classes & Objects](/notes/python/classes-and-objects)

### `@staticmethod` vs `@classmethod`?
A classmethod receives the class (`cls`) — used for alternative constructors. A staticmethod receives nothing — a helper namespaced in the class.

### What are dunder methods?
"Double underscore" methods like `__init__`, `__repr__`, `__eq__`, `__len__`, `__iter__` that hook objects into built-in syntax and functions.

### What does `@dataclass` do?
Generates `__init__`, `__repr__` and `__eq__` from type-annotated fields. `frozen=True` makes instances immutable.

## Runtime

### What is the GIL?
CPython's **Global Interpreter Lock** lets only one thread run Python bytecode at a time. Threads still help for **I/O-bound** work; use **multiprocessing** for CPU-bound work. → [Asynchronous Programming](/notes/python/asynchronous-programming)

### What is a context manager?
An object used with `with` that guarantees setup and clean-up (`__enter__` / `__exit__`), e.g. closing files even if an error occurs. → [Files & Context Managers](/notes/python/files-and-context-managers)

### Why use virtual environments?
To isolate each project's dependencies so versions don't clash. `python -m venv .venv`, then `pip install`. → [Modules & Packages](/notes/python/modules-and-packages)

### What is EAFP?
"Easier to Ask Forgiveness than Permission" — try the operation and catch the exception, rather than checking first. → [Error Handling](/notes/python/error-handling)

## Quick recap

- Mutable vs immutable; `is` vs `==`; mutable default trap.
- `*args`/`**kwargs`, decorators, generators, comprehensions.
- The GIL; context managers; venvs; EAFP.
