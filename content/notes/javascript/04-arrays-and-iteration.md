# Arrays & Iteration

> **Remember:** `map` transforms, `filter` selects, `reduce` combines. None of them change the original array.

## Creating arrays

```js
const a = [1, 2, 3]
Array.from({ length: 3 }, (_, i) => i * 2) // [0, 2, 4]
Array.of(7)        // [7]
new Array(3)       // [ <3 empty items> ] — usually not what you want
```

## Mutating vs non-mutating

| Mutates the array | Returns a new value |
|---|---|
| `push`, `pop` (end) | `map`, `filter`, `reduce` |
| `unshift`, `shift` (start) | `slice`, `concat` |
| `splice` | `toSorted`, `toReversed`, `toSpliced`, `with` |
| `sort`, `reverse`, `fill` | `flat`, `flatMap`, `join` |

> **Gotcha:** `sort()` mutates *and* sorts as strings by default: `[10, 9, 1].sort()` gives `[1, 10, 9]`. Use `sort((a, b) => a - b)` for numbers.

## The big three

```js
const people = [
  { name: 'Ann', age: 31 },
  { name: 'Bo', age: 17 },
  { name: 'Cy', age: 45 },
]

people.map(p => p.name)               // ['Ann', 'Bo', 'Cy']
people.filter(p => p.age >= 18)       // Ann and Cy
people.reduce((sum, p) => sum + p.age, 0) // 93
```

`reduce(callback, initialValue)` — the callback gets `(accumulator, current, index, array)`. Always pass an initial value.

## Searching

```js
people.find(p => p.age > 40)       // { name: 'Cy', ... } or undefined
people.findIndex(p => p.name === 'Bo') // 1 (or -1)
people.findLast(p => p.age > 18)
people.some(p => p.age < 18)       // true — at least one
people.every(p => p.age > 10)      // true — all
[1, 2, 3].includes(2)              // true
[1, 2, 3].indexOf(5)               // -1
```

## Other handy methods

```js
[1, [2, [3]]].flat(Infinity)       // [1, 2, 3]
['a b', 'c'].flatMap(s => s.split(' ')) // ['a', 'b', 'c']
[1, 2, 3].slice(1)                 // [2, 3]
[1, 2, 3].at(-1)                   // 3 — negative index from end
['a', 'b'].join('-')               // 'a-b'
Object.groupBy(people, p => p.age >= 18 ? 'adult' : 'minor')
```

`splice(start, deleteCount, ...items)` changes the array in place:

```js
const arr = ['a', 'b', 'c', 'd']
arr.splice(1, 2, 'X')  // removes 'b','c'; arr is ['a', 'X', 'd']
```

## Loops

```js
for (let i = 0; i < arr.length; i++) {}   // classic; can break/continue
for (const value of arr) {}               // values of any iterable
for (const key in obj) {}                 // keys of an object (incl. inherited!)
arr.forEach((value, i) => {})             // can't break out; returns undefined
```

> **Tip:** Use `for...of` for arrays, `Object.entries(obj)` + `for...of` for objects. Avoid `for...in` on arrays.

## Destructuring & spread

```js
const [first, second, ...others] = [1, 2, 3, 4]
const [x, , z] = [1, 2, 3]       // skip an element
;[a, b] = [b, a]                 // swap

const { name, age = 0, address: { city } = {} } = user
const { password, ...safeUser } = user  // remove a key

const merged = [...arr1, ...arr2]
const copy = { ...obj, updated: true }
Math.max(...[1, 5, 3])           // 5
```

## Iterables and generators

Anything with a `[Symbol.iterator]` method is **iterable** — arrays, strings, Maps, Sets. That's what makes `for...of` and spread work.

```js
function* idGenerator() {
  let id = 1
  while (true) yield id++
}
const gen = idGenerator()
gen.next().value // 1
gen.next().value // 2
```

A **generator** pauses at each `yield` and resumes on `next()`. Great for lazy sequences.

## Quick recap

- Know which methods mutate (`push`, `splice`, `sort`) and which don't (`map`, `filter`, `slice`).
- `find` returns an item, `filter` returns an array, `some`/`every` return booleans.
- `sort()` without a comparator sorts as strings.
- `for...of` for values, `for...in` for keys (objects only).
