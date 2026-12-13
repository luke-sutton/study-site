# Functions

> **Remember:** Type every **parameter**; the return type is usually inferred but worth writing on exported functions. Optional parameters use `?`, and function types look like `(a: number) => string`.

## Typing parameters and returns

```ts
function add(a: number, b: number): number {
  return a + b
}

const multiply = (a: number, b: number): number => a * b

function log(message: string): void {     // returns nothing
  console.log(message)
}

function fail(message: string): never {   // never returns
  throw new Error(message)
}
```

## Optional and default parameters

```ts
function greet(name: string, greeting?: string): string {    // greeting: string | undefined
  return `${greeting ?? 'Hello'}, ${name}`
}

function repeat(text: string, times = 2): string {            // inferred: number
  return text.repeat(times)
}
```

Optional parameters must come after required ones.

## Rest parameters

```ts
function sum(...nums: number[]): number {
  return nums.reduce((total, n) => total + n, 0)
}
```

## Object parameters

```ts
interface CreateUserOptions {
  name: string
  email: string
  role?: 'admin' | 'user'
}

function createUser({ name, email, role = 'user' }: CreateUserOptions) {
  return { name, email, role }
}
```

## Function types

```ts
type Handler = (event: MouseEvent) => void
type Comparator<T> = (a: T, b: T) => number

function on(name: string, handler: Handler) {}

const byAge: Comparator<{ age: number }> = (a, b) => a.age - b.age   // params inferred

interface Api {
  get(url: string): Promise<unknown>          // method signature
  post: (url: string, body: unknown) => Promise<unknown>   // property signature
}
```

### Callbacks can take fewer parameters

A function with **fewer** parameters can be used where a type says more are passed. The extra arguments are simply ignored, which is normal in JavaScript:

```ts
type Handler = (value: number, index: number) => void

const logValue: Handler = (value) => console.log(value)   // ✅ ignores index
const bad: Handler = (value, index, extra: string) => {}  // ❌ needs more than is passed

[1, 2].map(n => n * 2)   // ✅ map passes (value, index, array); we only use value
```

That's why you don't have to list `index` and `array` in every `map` or `filter` callback.

## Overloads

Different call signatures, one implementation:

```ts
function format(value: number): string
function format(value: Date): string
function format(value: number | Date): string {
  return typeof value === 'number' ? value.toFixed(2) : value.toISOString()
}

format(3.14159)        // ✅
format(new Date())     // ✅
format('x')            // ❌
```

> **Tip:** A union parameter is often simpler than overloads. Use overloads when the **return type** depends on the input type.

## Generic functions

```ts
function first<T>(items: T[]): T | undefined {
  return items[0]
}

first([1, 2, 3])        // number | undefined
first(['a', 'b'])       // string | undefined
```

(See *Generics*.)

## Typing `this`

```ts
function clickHandler(this: HTMLButtonElement, e: MouseEvent) {
  this.disabled = true
}
button.addEventListener('click', clickHandler)
```

## `void` vs `undefined` in callbacks

A callback typed as returning `void` may return anything — its result is just ignored. That's why `arr.forEach(x => list.push(x))` is allowed even though `push` returns a number.

## Quick recap

- Annotate parameters; annotate return types on exported/public functions.
- `?` for optional params, `= value` for defaults, `...rest: T[]`.
- Function types: `(a: A) => R`; a callback may take fewer parameters than are passed.
- Overloads when the return type depends on the argument type.
