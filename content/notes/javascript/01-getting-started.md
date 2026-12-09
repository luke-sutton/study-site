# Getting Started

> **Remember:** JavaScript runs in **browsers** (to make pages interactive) and on servers with **Node.js**. It's dynamically typed, single-threaded, and every statement you need to start with fits on one page.

## Where JavaScript runs

| Environment | How to run code |
|---|---|
| Browser | `<script src="app.js" defer></script>` in HTML, or the DevTools **Console** (F12) |
| Node.js | `node app.js` in a terminal |
| Quick experiments | Browser console, or `node` on its own for a REPL |

## Your first program

```js
// app.js
const name = 'World'
console.log(`Hello, ${name}!`)
```

```bash
node app.js        # Hello, World!
```

## Syntax basics

```js
// Single-line comment
/* Multi-line
   comment */

let count = 0;          // semicolons are optional (Automatic Semicolon Insertion)
count = count + 1

if (count > 0) {        // blocks use curly braces
  console.log('positive')
}
```

| Rule | Detail |
|---|---|
| Case-sensitive | `name` and `Name` are different variables |
| Blocks | `{ }` — indentation is for humans only |
| Statements | End with `;` or a new line (pick a style and use a formatter like Prettier) |
| Naming | `camelCase` for variables/functions, `PascalCase` for classes, `UPPER_SNAKE_CASE` for constants |
| Strings | `'single'`, `"double"` or `` `template` `` quotes |

## Printing output

```js
console.log('Plain message', 42, { a: 1 })   // any number of values
console.error('Something went wrong')
console.warn('Careful')
console.table([{ id: 1, name: 'Ann' }])       // tabular display
```

## Reading input

- **Browser:** form inputs and events (see *DOM & Events*), or `prompt('Your name?')` for quick tests.
- **Node.js:** command-line arguments with `process.argv`, or the `readline` module.

## Strict mode

Modern code (ES modules and classes) runs in **strict mode** automatically. In old-style scripts add `'use strict'` at the top — it turns silent mistakes (like assigning to an undeclared variable) into errors.

## Tooling you'll meet

| Tool | Purpose |
|---|---|
| **npm** | Installs packages and runs scripts (`package.json`) |
| **Vite** | Dev server and bundler for front-end apps |
| **ESLint** | Finds bugs and style issues |
| **Prettier** | Formats code automatically |
| **TypeScript** | Adds static types (see the TypeScript notes) |

## Quick recap

- Run JS in the browser console or with `node file.js`.
- `{ }` blocks, `//` comments, `camelCase` names.
- `console.log` for output.
- Modules and classes are strict mode automatically.
