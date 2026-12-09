# Objects, Prototypes & Classes

> **Remember:** Every object has a hidden link to another object — its **prototype**. If a property isn't found, JavaScript looks up the prototype chain.

## Object basics

```js
const user = {
  name: 'Ann',
  age: 30,
  'favourite colour': 'blue',  // keys with spaces need quotes
  greet() { return `Hi, ${this.name}` },  // method shorthand
}

user.name             // dot access
user['favourite colour'] // bracket access (dynamic keys)
user.email = 'a@b.c'  // add a property
delete user.age       // remove a property
'name' in user        // true
Object.hasOwn(user, 'name') // true — own property, not inherited
```

Shorthand and computed keys:

```js
const name = 'Bo', key = 'role'
const obj = { name, [key]: 'admin' }  // { name: 'Bo', role: 'admin' }
```

## Useful `Object` methods

```js
Object.keys(user)     // ['name', 'greet', ...]
Object.values(user)
Object.entries(user)  // [['name', 'Ann'], ...]
Object.fromEntries([['a', 1]]) // { a: 1 }
Object.assign({}, a, b)        // shallow merge
Object.freeze(obj)    // can't add/change/remove (shallow)
structuredClone(obj)  // deep copy
```

## Copying: shallow vs deep

```js
const original = { a: 1, inner: { b: 2 } }
const shallow = { ...original }
shallow.inner.b = 99   // changes original.inner.b too!

const deep = structuredClone(original) // fully independent copy
```

## Prototypes

```js
const animal = { eats: true }
const rabbit = Object.create(animal)  // rabbit's prototype is animal
rabbit.jumps = true

rabbit.eats  // true — found on the prototype
Object.getPrototypeOf(rabbit) === animal // true
```

The chain ends at `Object.prototype`, whose prototype is `null`. That's why every object has `toString()` and `hasOwnProperty()`.

Arrays get methods like `map` from `Array.prototype`.

## Constructor functions (the old way)

```js
function Person(name) {
  this.name = name
}
Person.prototype.greet = function () { return `Hi ${this.name}` }

const p = new Person('Ann')
```

`new` does four things:

1. Creates an empty object.
2. Sets its prototype to `Person.prototype`.
3. Runs `Person` with `this` = the new object.
4. Returns the object (unless the function returns another object).

## Classes (the modern way)

Classes are **syntax sugar over prototypes** — same mechanics, cleaner code.

```js
class Animal {
  #secret = 'hidden'          // private field (only accessible inside)
  static count = 0            // belongs to the class, not instances

  constructor(name) {
    this.name = name
    Animal.count++
  }

  speak() { return `${this.name} makes a sound` }

  get upperName() { return this.name.toUpperCase() }   // getter
  set nickname(v) { this._nick = v.trim() }            // setter
}

class Dog extends Animal {
  constructor(name, breed) {
    super(name)               // must call super() before using `this`
    this.breed = breed
  }
  speak() { return `${super.speak()} — woof!` }  // override + call parent
}

const d = new Dog('Rex', 'Lab')
d.speak()             // 'Rex makes a sound — woof!'
d instanceof Animal   // true
```

## Getters, setters and property descriptors

```js
Object.defineProperty(obj, 'id', {
  value: 1,
  writable: false,     // can't change
  enumerable: false,   // hidden from Object.keys / for...in
  configurable: false, // can't delete or redefine
})
```

## Map and Set

Use these instead of plain objects when you need them:

```js
const m = new Map()
m.set({ id: 1 }, 'any key type allowed')
m.size

const s = new Set([1, 2, 2, 3])  // {1, 2, 3} — unique values
s.has(2)
[...new Set(arr)]                // de-duplicate an array
```

| | Object | Map |
|---|---|---|
| Key types | strings & symbols | anything |
| Order | mostly insertion | insertion, guaranteed |
| Size | `Object.keys(o).length` | `m.size` |
| Best for | fixed-shape records | dynamic key/value lookups |

`WeakMap` / `WeakSet` hold keys *weakly* — they don't prevent garbage collection.

## Quick recap

- Objects link to prototypes; property lookup walks the chain.
- Classes are prototype sugar: `extends`, `super`, `#private`, `static`.
- Spread copies are shallow; use `structuredClone` for deep copies.
- Use `Map`/`Set` for dynamic keys and uniqueness.
