# Collections

> **Remember:** **Array** = ordered list, **Object** = fixed set of named properties, **Map** = dynamic key/value lookups, **Set** = unique values.

## Arrays

```js
const fruits = ['apple', 'banana']
fruits.length          // 2
fruits[0]              // 'apple'
fruits.at(-1)          // 'banana' — last item

fruits.push('cherry')        // add to end
fruits.pop()                 // remove from end
fruits.unshift('kiwi')       // add to start
fruits.shift()               // remove from start
fruits.splice(1, 1)          // remove 1 item at index 1 (in place)
fruits.splice(1, 0, 'fig')   // insert at index 1
fruits.includes('apple')     // true
fruits.indexOf('fig')        // 1 (or -1)
```

### Mutating vs non-mutating methods

| Changes the array | Returns something new |
|---|---|
| `push`, `pop`, `shift`, `unshift` | `map`, `filter`, `reduce` |
| `splice` | `slice`, `concat` |
| `sort`, `reverse`, `fill` | `toSorted`, `toReversed`, `toSpliced`, `with` |

### Transforming and searching

```js
const people = [{ name: 'Ann', age: 31 }, { name: 'Bo', age: 17 }]

people.map(p => p.name)                 // ['Ann', 'Bo']
people.filter(p => p.age >= 18)         // [{ name: 'Ann', ... }]
people.find(p => p.name === 'Bo')       // the object, or undefined
people.findIndex(p => p.age > 30)       // 0
people.some(p => p.age < 18)            // true
people.every(p => p.age > 10)           // true
people.reduce((sum, p) => sum + p.age, 0) // 48
Object.groupBy(people, p => (p.age >= 18 ? 'adult' : 'minor'))
```

### Sorting

```js
[10, 9, 1].sort()                        // [1, 10, 9] — sorts as strings!
[10, 9, 1].sort((a, b) => a - b)         // [1, 9, 10]
people.toSorted((a, b) => a.name.localeCompare(b.name))  // new array
```

### Other useful methods

```js
[1, [2, [3]]].flat(Infinity)    // [1, 2, 3]
[1, 2, 3].slice(1)              // [2, 3]
Array.from({ length: 3 }, (_, i) => i)   // [0, 1, 2]
[...new Set([1, 1, 2])]         // [1, 2] — remove duplicates
```

## Objects

```js
const user = {
  name: 'Ann',
  age: 31,
  'favourite colour': 'blue',
  greet() { return `Hi, I'm ${this.name}` },
}

user.name                      // dot access
user['favourite colour']       // bracket access (spaces / dynamic keys)
user.email = 'ann@example.com' // add
delete user.age                // remove
'name' in user                 // true
Object.keys(user)              // ['name', 'favourite colour', 'greet', 'email']
Object.values(user)
Object.entries(user)           // [['name', 'Ann'], ...]
Object.fromEntries([['a', 1]]) // { a: 1 }
```

Shorthand and computed keys:

```js
const name = 'Bo', field = 'role'
const obj = { name, [field]: 'admin' }   // { name: 'Bo', role: 'admin' }
```

## Destructuring and spread

```js
const [first, second, ...others] = [1, 2, 3, 4]
const { name, age = 0, ...rest } = user
const copy = { ...user, active: true }       // shallow copy + override
const all = [...arr1, ...arr2]
```

### Shallow vs deep copy

```js
const original = { a: 1, inner: { b: 2 } }
const shallow = { ...original }
shallow.inner.b = 99            // also changes original!
const deep = structuredClone(original)   // fully independent
```

## Map

```js
const scores = new Map()
scores.set('Ann', 10)
scores.set({ id: 1 }, 'any key type')
scores.get('Ann')       // 10
scores.has('Bo')        // false
scores.delete('Ann')
scores.size
```

## Set

```js
const tags = new Set(['js', 'css', 'js'])   // { 'js', 'css' }
tags.add('html')
tags.has('css')          // true
tags.delete('js')
tags.size
```

## Which one?

| Need | Use |
|---|---|
| Ordered list of items | Array |
| A record with known fields | Object |
| Lookups with keys added/removed at runtime, or non-string keys | Map |
| Unique values / fast "is it in there?" | Set |
| Keys that shouldn't stop garbage collection | WeakMap / WeakSet |

## JSON

```js
const text = JSON.stringify({ a: 1 })   // '{"a":1}'
const data = JSON.parse(text)           // { a: 1 }
```

JSON only knows strings, numbers, booleans, `null`, arrays and plain objects, so other values change on the way through:

```js
const data = { when: new Date(0), note: undefined, count: 1 }
const copy = JSON.parse(JSON.stringify(data))

console.log(copy)          // { when: '1970-01-01T00:00:00.000Z', count: 1 }
console.log(typeof copy.when)   // 'string'
```

> **Gotcha:** A `Date` becomes an ISO **string** (it doesn't turn back into a `Date` when parsed), and properties set to `undefined` (or to functions) are **left out**. Convert dates back yourself, e.g. `new Date(copy.when)`.

## Quick recap

- Know which array methods mutate (`push`, `splice`, `sort`).
- `map` transforms, `filter` selects, `find` returns one item, `reduce` combines.
- Spread copies are shallow; use `structuredClone` for deep copies.
- Map for dynamic keys, Set for uniqueness.
- `JSON.stringify` turns dates into strings and drops `undefined` properties.
