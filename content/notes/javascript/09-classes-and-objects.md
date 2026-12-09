# Classes & Objects

> **Remember:** Classes are a neat syntax over JavaScript's **prototypes**. Every object links to a prototype; if a property isn't on the object, JavaScript looks up that chain.

## Defining a class

```js
class BankAccount {
  #balance = 0                 // private field (only usable inside the class)
  static count = 0             // belongs to the class itself

  constructor(owner) {
    this.owner = owner         // public field
    BankAccount.count++
  }

  deposit(amount) {            // method
    if (amount <= 0) throw new Error('Amount must be positive')
    this.#balance += amount
    return this                // allows chaining
  }

  get balance() {              // getter — read like a property
    return this.#balance
  }

  static compare(a, b) {       // static method: BankAccount.compare(a, b)
    return a.balance - b.balance
  }
}

const acc = new BankAccount('Ann')
acc.deposit(50).deposit(25)
acc.balance           // 75
acc.#balance          // SyntaxError — private
```

## Inheritance

```js
class Animal {
  constructor(name) { this.name = name }
  speak() { return `${this.name} makes a sound` }
}

class Dog extends Animal {
  constructor(name, breed) {
    super(name)                  // must call super() before using `this`
    this.breed = breed
  }
  speak() {
    return `${super.speak()} — woof!`   // override + call the parent version
  }
}

const rex = new Dog('Rex', 'Lab')
rex.speak()             // 'Rex makes a sound — woof!'
rex instanceof Animal   // true
```

JavaScript classes support **single inheritance**. For sharing behaviour across unrelated classes, use composition (objects holding other objects) or mixins.

## Getters and setters

```js
class Temperature {
  #celsius = 0
  get fahrenheit() { return this.#celsius * 9 / 5 + 32 }
  set celsius(value) {
    if (value < -273.15) throw new RangeError('Too cold')
    this.#celsius = value
  }
}
const t = new Temperature()
t.celsius = 100
t.fahrenheit           // 212
```

## Object literals (no class needed)

```js
const point = {
  x: 1,
  y: 2,
  distance() { return Math.hypot(this.x, this.y) },
}
```

Use a class when you'll create **many** objects of the same shape with behaviour; use a literal for one-off objects and data.

## Prototypes under the hood

```js
const animal = { eats: true }
const rabbit = Object.create(animal)    // rabbit's prototype is animal
rabbit.eats                              // true — found on the prototype
Object.getPrototypeOf(rabbit) === animal // true
```

The chain ends at `Object.prototype`, which is why every object has `toString()`. A class's methods live on `ClassName.prototype` and are shared by all instances.

### What `new` does

1. Creates an empty object.
2. Links its prototype to `ClassName.prototype`.
3. Runs the constructor with `this` = the new object.
4. Returns the object.

## Useful object helpers

```js
Object.freeze(obj)         // can't add/change/remove (shallow)
Object.assign(target, src) // copy properties
structuredClone(obj)       // deep copy
Object.hasOwn(obj, 'key')  // own property, not inherited
```

## Quick recap

- `class`, `constructor`, methods, `#private` fields, `static`, `get`/`set`.
- `extends` + `super()` for inheritance; one parent only.
- Classes are sugar over prototypes; methods are shared via the prototype.
