# Getting Started

> **Remember:** TypeScript is **JavaScript plus static types**. You write `.ts` files, the compiler checks them, and the types are **erased** — browsers and Node.js run plain JavaScript. All JavaScript syntax (loops, functions, classes) works the same; these notes focus on how to **type** it.

## Why TypeScript?

- **Catch bugs before running** — typos, wrong arguments, missing properties, possible `null`s.
- **Better editor help** — autocomplete, go-to-definition, safe renames.
- **Self-documenting** — signatures say what functions expect and return.
- **Safer refactoring** — change a type and the compiler lists everything affected.

## Setting up

```bash
npm install -D typescript
npx tsc --init                 # creates tsconfig.json
npx tsc                        # type-check and compile to JS
npx tsc --noEmit               # type-check only
npx tsx app.ts                 # run a .ts file directly (dev)
node app.ts                    # recent Node.js versions can strip types natively
```

Most front-end projects (Vite, Vue, React) already have TypeScript configured.

## Your first program

```ts
// app.ts
function greet(name: string): string {
  return `Hello, ${name}!`
}

console.log(greet('World'))
console.log(greet(42))   // ❌ Error: Argument of type 'number' is not assignable to parameter of type 'string'.
```

## How it runs

```text
app.ts --(tsc / Vite / esbuild)--> app.js --> browser / Node.js
```

- `tsc` type-checks **and** emits JavaScript.
- Build tools like Vite and esbuild just **strip** the types (fast) — run `tsc --noEmit` or `vue-tsc` separately to check them.

> **Gotcha:** Types give **no runtime protection**. Data from an API or user input can be anything — validate it at the boundary (e.g. with Zod).

## tsconfig.json essentials

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "outDir": "dist"
  },
  "include": ["src"]
}
```

`"strict": true` turns on the important checks:

- `strictNullChecks` — `null` / `undefined` must be handled explicitly.
- `noImplicitAny` — error when a type can't be inferred.
- `strictFunctionTypes`, `strictPropertyInitialization` and more.

> **Tip:** Always use `strict: true` on new projects.

## Reading errors

TypeScript errors have a code, e.g. `TS2345`. Read them bottom-up for nested types — the last line usually names the exact property that doesn't match.

## Quick recap

- `.ts` files → checked by `tsc` → plain `.js` with types removed.
- `tsc --noEmit` to type-check; `tsx` to run during development.
- Turn on `strict`.
- Types don't validate data at runtime.
