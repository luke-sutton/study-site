# Classes & Object-Oriented Python

> **Remember:** Methods take **`self`** explicitly as their first parameter. "Dunder" methods (`__init__`, `__repr__`, `__eq__`…) let your objects plug into Python's built-in behaviour.

## A basic class

```python
class BankAccount:
    interest_rate = 0.02                      # class attribute (shared by all instances)

    def __init__(self, owner: str, balance: float = 0):
        self.owner = owner                    # instance attributes
        self._balance = balance               # leading _ = "internal, please don't touch"

    def deposit(self, amount: float) -> None:
        if amount <= 0:
            raise ValueError("Amount must be positive")
        self._balance += amount

    @property
    def balance(self) -> float:               # read like an attribute: acc.balance
        return self._balance

    def __repr__(self) -> str:                # developer-friendly representation
        return f"BankAccount(owner={self.owner!r}, balance={self._balance})"

acc = BankAccount("Ann")
acc.deposit(50)
acc.balance          # 50 — no parentheses
```

- `__init__` initialises a new instance (it isn't technically the constructor — `__new__` creates the object).
- Python has **no real private members**. `_name` is a convention; `__name` triggers **name mangling** (`_ClassName__name`) to avoid clashes in subclasses.

## Properties

```python
class Temperature:
    def __init__(self, celsius):
        self.celsius = celsius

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

Start with plain attributes; switch to a `@property` later without changing callers.

## Class and static methods

```python
class User:
    def __init__(self, name, email):
        self.name, self.email = name, email

    @classmethod
    def from_dict(cls, data):          # alternative constructor; receives the class
        return cls(data["name"], data["email"])

    @staticmethod
    def is_valid_email(email):         # no self or cls — just namespaced here
        return "@" in email
```

| | Receives | Use for |
|---|---|---|
| Instance method | `self` | Most methods |
| `@classmethod` | `cls` | Alternative constructors, factory methods |
| `@staticmethod` | nothing | Helpers that belong with the class |

## Inheritance

```python
class Animal:
    def __init__(self, name):
        self.name = name
    def speak(self):
        raise NotImplementedError

class Dog(Animal):
    def __init__(self, name, breed):
        super().__init__(name)         # call the parent's __init__
        self.breed = breed
    def speak(self):
        return "Woof"

isinstance(Dog("Rex", "Lab"), Animal)   # True
issubclass(Dog, Animal)                 # True
```

Python supports **multiple inheritance**. The **MRO** (Method Resolution Order, `Dog.__mro__`) decides which parent's method runs. Mixins are a common use.

### Abstract base classes

```python
from abc import ABC, abstractmethod

class Shape(ABC):
    @abstractmethod
    def area(self) -> float: ...

class Square(Shape):
    def __init__(self, side): self.side = side
    def area(self): return self.side ** 2

Shape()   # TypeError: can't instantiate abstract class
```

### Duck typing and Protocols

"If it walks like a duck…" — Python cares whether an object **has the methods** you call, not its class. `typing.Protocol` lets type checkers verify this structurally (like TypeScript interfaces).

## Dunder (magic) methods

| Method | Enables |
|---|---|
| `__init__` | Initialisation |
| `__repr__` / `__str__` | `repr(obj)` (for developers) / `str(obj)`, `print(obj)` (for users) |
| `__eq__`, `__lt__`, … | `==`, `<`, sorting |
| `__hash__` | Use as dict key / in sets |
| `__len__` | `len(obj)` |
| `__getitem__` | `obj[key]`, slicing, iteration |
| `__iter__`, `__next__` | `for x in obj` |
| `__contains__` | `x in obj` |
| `__call__` | Call the object like a function: `obj()` |
| `__enter__`, `__exit__` | `with obj:` (context managers) |
| `__add__` | `obj + other` |

## Dataclasses

Write less boilerplate for classes that mainly hold data:

```python
from dataclasses import dataclass, field

@dataclass
class Product:
    name: str
    price: float
    tags: list[str] = field(default_factory=list)   # safe mutable default

@dataclass(frozen=True)          # immutable and hashable
class Point:
    x: int
    y: int

p = Product("Pen", 1.5)
p                                # Product(name='Pen', price=1.5, tags=[])
Product("Pen", 1.5) == p         # True — __eq__ generated
```

`@dataclass` generates `__init__`, `__repr__` and `__eq__` (and more with options like `order=True`, `slots=True`). **Pydantic** models add runtime validation — popular with FastAPI.

## Enums

```python
from enum import Enum, auto

class Status(Enum):
    PENDING = auto()
    PAID = auto()

Status.PAID.name    # 'PAID'
```

## Quick recap

- `self` is explicit; `__init__` initialises; `__repr__` for debugging.
- `_internal` by convention; `@property` for computed/validated attributes.
- `@classmethod` for alternative constructors; `@staticmethod` for helpers.
- `super().__init__()`; multiple inheritance follows the MRO; ABCs for abstract methods.
- `@dataclass` for data-holding classes; `frozen=True` for immutability.
