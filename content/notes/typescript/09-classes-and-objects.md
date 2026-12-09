# Classes & Objects

> **Remember:** TypeScript classes are JavaScript classes with typed fields, **access modifiers** (`public`, `private`, `protected`, `readonly`), **parameter properties**, and `implements` to promise they satisfy an interface.

## A typed class

```ts
class BankAccount {
  private balance = 0                       // TS-only privacy (compile time)
  #pin: number                              // JS runtime privacy
  static count = 0

  constructor(public readonly owner: string, pin: number) {   // parameter property
    this.#pin = pin
    BankAccount.count++
  }

  deposit(amount: number): this {           // return `this` for chaining
    if (amount <= 0) throw new Error('Amount must be positive')
    this.balance += amount
    return this
  }

  get currentBalance(): number {
    return this.balance
  }
}

const acc = new BankAccount('Ann', 1234)
acc.owner           // 'Ann'
acc.owner = 'Bo'    // ❌ readonly
acc.balance         // ❌ private
```

## Access modifiers

| Modifier | Accessible from |
|---|---|
| `public` (default) | Anywhere |
| `protected` | The class and its subclasses |
| `private` | Only the class (checked at compile time only) |
| `#field` | Only the class (enforced at **runtime** by JavaScript) |
| `readonly` | Can be set in the constructor, then never changed |

## Parameter properties

`constructor(private name: string)` declares **and** assigns the field — saving three lines per field.

## Implementing interfaces

```ts
interface Shape {
  area(): number
}

class Square implements Shape {
  constructor(private size: number) {}
  area() { return this.size ** 2 }
}
```

`implements` is just a check — it doesn't add any code. A class can implement several interfaces.

## Abstract classes

```ts
abstract class Report {
  abstract body(): string                    // subclasses must implement
  render() {
    return `<h1>Report</h1>${this.body()}`
  }
}

class SalesReport extends Report {
  body() { return '<p>Sales…</p>' }
}

new Report()     // ❌ Cannot create an instance of an abstract class
```

## Inheritance

```ts
class Animal {
  constructor(protected name: string) {}
  speak(): string { return `${this.name} makes a sound` }
}

class Dog extends Animal {
  override speak(): string {                 // `override` keyword catches typos
    return `${super.speak()} — woof`
  }
}
```

Enable `"noImplicitOverride": true` to require the `override` keyword.

## Classes are structural

```ts
class Point { constructor(public x: number, public y: number) {} }
const p: Point = { x: 1, y: 2 }   // ✅ — same shape, so it's compatible
```

## Object types without classes

For plain data, an **interface** or **type** plus object literals is often simpler than a class:

```ts
interface User { id: number; name: string }
const user: User = { id: 1, name: 'Ann' }
```

## Quick recap

- Typed fields; `private` / `protected` / `public` / `readonly`; `#private` for runtime privacy.
- Parameter properties: `constructor(private x: T)`.
- `implements` checks a class against an interface; `abstract` forces subclasses to implement.
- Use `override`; plain objects + interfaces are fine for data.
