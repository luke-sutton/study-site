# What TypeScript Is (and Isn't)

> **Remember:** TypeScript is JavaScript **plus a type system that only exists at compile time**. All types are erased — the browser runs plain JavaScript.

## Why use it?

- **Catch bugs before running code** — typos, wrong arguments, missing properties.
- **Better editor help** — autocomplete, go-to-definition, safe renames.
- **Self-documenting code** — function signatures explain what they expect.
- **Safer refactoring** — change a type and the compiler lists everything that broke.

## How it runs

```text
app.ts  --(tsc / Vite / esbuild)-->  app.js  -->  browser / Node
```

- `tsc` checks types **and** outputs JS.
- Tools like Vite/esbuild usually just **strip** types (fast) and run `tsc --noEmit` / `vue-tsc` separately for checking.

> **Gotcha:** Types give **no runtime protection**. Data from an API could be anything — validate it (e.g. with Zod) if it matters.

## Basic annotations

```ts
let name: string = 'Ann'
let age: number = 30
let active: boolean = true
let ids: number[] = [1, 2, 3]          // or Array<number>
let pair: [string, number] = ['a', 1]   // tuple: fixed length & types

function add(a: number, b: number): number {
  return a + b
}

const greet = (name: string, greeting?: string): string =>   // ? = optional
  `${greeting ?? 'Hi'} ${name}`
```

## Type inference

You don't have to annotate everything — TS **infers** types from values.

```ts
let count = 0          // inferred: number
const label = 'hi'     // inferred: 'hi' (a literal type, because const)
const nums = [1, 2]    // inferred: number[]
```

> **Tip:** Annotate function **parameters** and **public return types**; let TS infer local variables.

## Special types

| Type | Meaning |
|---|---|
| `any` | Turns type checking **off**. Avoid. |
| `unknown` | "Could be anything" — but you must check before using it. Safe `any`. |
| `void` | Function returns nothing useful. |
| `never` | Can never happen (function always throws, or exhausted union). |
| `null` / `undefined` | Their own types when `strictNullChecks` is on. |
| `object` | Any non-primitive. |

```ts
function parse(json: string): unknown {
  return JSON.parse(json)
}
const data = parse('{"a":1}')
data.a              // Error: 'data' is of type 'unknown'
if (typeof data === 'object' && data !== null && 'a' in data) {
  data.a            // OK after narrowing
}
```

## tsconfig.json essentials

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "outDir": "dist"
  }
}
```

`"strict": true` turns on a family of checks, the most important being:

- `strictNullChecks` — `null`/`undefined` aren't allowed unless you say so.
- `noImplicitAny` — error when TS can't infer a type and would fall back to `any`.

> **Tip:** Always use `strict: true` on new projects.

## Quick recap

- TS = JS + compile-time types. Types are erased at runtime.
- Inference handles most local variables.
- Prefer `unknown` over `any`.
- Turn on `strict`.
