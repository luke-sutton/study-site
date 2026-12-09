# Classes & Objects

> **Remember:** Methods take **`self`** explicitly. `__init__` sets up a new object. "Dunder" methods like `__repr__` and `__eq__` plug your class into Python's built-in behaviour. For classes that mostly hold data, use `@dataclass`.

## Defining a class

```python
class BankAccount:
    interest_rate = 0.02                     # class attribute (shared)

    def __init__(self, owner: str, balance: float = 0):
        self.owner = owner                   # instance attributes
        self._balance = balance              # _ = "internal" by convention

    def deposit(self, amount: float) -> None:
        if amount <= 0:
            raise ValueError("Amount must be positive")
        self._balance += amount

    @property
    def balance(self) -> float:              # read like an attribute
        return self._balance

    def __repr__(self) -> str:
        return f"BankAccount(owner={self.owner!r}, balance={self._balance})"

acc = BankAccount("Ann")
acc.deposit(50)
acc.balance        # 50 — no brackets
```

Python has **no truly private members**. `_name` is a convention; `__name` triggers *name mangling* to `_ClassName__name`.

## Properties

```python
class Temperature:
    def __init__(self, celsius):
        self.celsius = celsius          # goes through the setter

    @property
    def celsius(self):
        return self._celsius

    @celsius.setter
    def celsius(self, value):
        if value < -273.15:
            raise ValueError("Below absolute zero")
        self._celsius = value

    @property
    def fahrenheit(self):
        return self._celsius * 9 / 5 + 32
```

## Class methods and static methods

```python
class User:
    def __init__(self, name, email):
        self.name, self.email = name, email

    @classmethod
    def from_dict(cls, data):           # alternative constructor
        return cls(data["name"], data["email"])

    @staticmethod
    def is_valid_email(email):          # helper with no self/cls
        return "@" in email
```

## Inheritance

```python
class Animal:
    def __init__(self, name):
        self.name = name
    def speak(self):
        return "..."

class Dog(Animal):
    def __init__(self, name, breed):
        super().__init__(name)          # call the parent initialiser
        self.breed = breed
    def speak(self):                    # override
        return "Woof"

isinstance(Dog("Rex", "Lab"), Animal)   # True
```

Python supports **multiple inheritance**; the **MRO** (`Dog.__mro__`) decides which parent's method wins.

### Abstract base classes

```python
from abc import ABC, abstractmethod

class Shape(ABC):
    @abstractmethod
    def area(self) -> float: ...

class Square(Shape):
    def __init__(self, side): self.side = side
    def area(self): return self.side ** 2
```

## Dunder (magic) methods

| Method | Enables |
|---|---|
| `__init__` | Set up a new instance |
| `__repr__` / `__str__` | Developer view / `print()` view |
| `__eq__`, `__lt__` | `==`, `<`, sorting |
| `__hash__` | Use in sets / as dict keys |
| `__len__` | `len(obj)` |
| `__getitem__` | `obj[key]` |
| `__iter__` | `for x in obj` |
| `__contains__` | `x in obj` |
| `__call__` | `obj()` |
| `__enter__` / `__exit__` | `with obj:` |
| `__add__` | `obj + other` |

## Dataclasses

```python
from dataclasses import dataclass, field

@dataclass
class Product:
    name: str
    price: float
    tags: list[str] = field(default_factory=list)   # safe mutable default

@dataclass(frozen=True)        # immutable and hashable
class Point:
    x: int
    y: int

Product("Pen", 1.5)            # Product(name='Pen', price=1.5, tags=[])
```

`@dataclass` writes `__init__`, `__repr__` and `__eq__` for you.

## Enums

```python
from enum import Enum, auto

class Status(Enum):
    PENDING = auto()
    PAID = auto()

Status.PAID.name    # 'PAID'
```

## Duck typing

Python cares whether an object **has the methods** you call, not what class it is. `typing.Protocol` lets type checkers verify this.

## Quick recap

- `self` is explicit; `__init__` initialises; `__repr__` for debugging.
- `@property` for computed or validated attributes.
- `@classmethod` for alternative constructors, `@staticmethod` for helpers.
- `super().__init__()`; ABCs for abstract methods.
- `@dataclass` for data-holding classes.
