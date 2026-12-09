# Conditionals

> **Remember:** `if`, `switch` and the ternary work exactly as in JavaScript. In TypeScript, every check also **narrows** the type: inside the branch, TypeScript knows more about the value.

## if / else narrows types

```ts
function format(value: string | number | null) {
  if (value === null) {
    return 'n/a'                    // value: null
  }
  if (typeof value === 'string') {
    return value.toUpperCase()      // value: string
  }
  return value.toFixed(2)           // value: number — the only option left
}
```

Narrowing checks: `typeof`, `instanceof`, `===`, `in`, truthiness, `Array.isArray`, and your own type guards.

## switch on a discriminant

```ts
type Shape =
  | { kind: 'circle'; radius: number }
  | { kind: 'square'; size: number }

function area(shape: Shape): number {
  switch (shape.kind) {
    case 'circle':
      return Math.PI * shape.radius ** 2   // shape is the circle type here
    case 'square':
      return shape.size ** 2
  }
}
```

## Exhaustiveness checking

Make the compiler tell you when a new case isn't handled:

```ts
function assertNever(x: never): never {
  throw new Error(`Unhandled: ${JSON.stringify(x)}`)
}

switch (shape.kind) {
  case 'circle': ...
  case 'square': ...
  default:
    return assertNever(shape)   // ❌ compile error if someone adds { kind: 'triangle' }
}
```

## Ternaries keep types

```ts
const label = count > 0 ? `${count} items` : null    // string | null
```

## Optional values

```ts
function greet(name?: string) {
  if (name) {
    return `Hi ${name}`        // name: string
  }
  return 'Hi there'
}
```

> **Gotcha:** Truthiness checks also exclude `''` and `0`. If those are valid, compare with `!== undefined` instead.

## Lookup objects instead of switch

```ts
const icons: Record<Shape['kind'], string> = {
  circle: '⚪',
  square: '⬜',          // a missing key is a compile error
}
```

(Full detail on *Unions & Narrowing*.)

## Quick recap

- Same syntax as JavaScript.
- Every `if` / `switch` narrows the type inside its branch.
- Switch on a shared literal property (`kind`) for discriminated unions.
- `assertNever` in `default` gives exhaustiveness checking.
