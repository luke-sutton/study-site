# Modules & Packages

> **Remember:** Each file is a **module** with its own scope. `export` what other files need, `import` what you use. **npm** installs third-party packages listed in `package.json`.

## Exporting

```js
// math.js
export const PI = 3.14159                       // named export
export function add(a, b) { return a + b }      // named export
export default function multiply(a, b) {        // one default export per file
  return a * b
}
```

## Importing

```js
import multiply, { add, PI } from './math.js'   // default + named
import { add as sum } from './math.js'          // rename
import * as math from './math.js'               // everything as an object
import './styles.css'                           // side-effect import (bundlers)

const { heavyChart } = await import('./chart.js')   // dynamic import — lazy load
```

| | Named export | Default export |
|---|---|---|
| Per file | Many | One |
| Import syntax | `import { add } from` | `import anything from` |
| Rename on import | `{ add as sum }` | Any name you like |

> **Tip:** Many teams prefer named exports — editors auto-import them reliably and names stay consistent.

## Module facts

- Modules are **strict mode** automatically.
- Top-level variables are **private to the module** — no accidental globals.
- Imports are **hoisted** and are **live bindings** (read-only views of the exported variable).
- A module's code runs **once**, the first time it's imported.
- In the browser: `<script type="module" src="main.js">` (deferred by default).

## CommonJS (older Node.js style)

```js
const fs = require('fs')          // import
module.exports = { add }          // export
```

New Node.js projects can use ES modules by setting `"type": "module"` in `package.json` or using `.mjs` files.

## npm and package.json

```bash
npm init -y                 # create package.json
npm install lodash          # add a dependency
npm install -D vitest       # add a dev dependency (tools, tests)
npm uninstall lodash
npm run dev                 # run a script from package.json
npx some-tool               # run a package's CLI without installing globally
npm ci                      # clean install exactly from the lock file (CI servers)
```

```json
{
  "name": "my-app",
  "type": "module",
  "scripts": { "dev": "vite", "test": "vitest" },
  "dependencies": { "lodash": "^4.17.21" },
  "devDependencies": { "vitest": "^2.0.0" }
}
```

| File / folder | Purpose |
|---|---|
| `package.json` | Project info, scripts, dependency ranges |
| `package-lock.json` | Exact installed versions — **commit it** |
| `node_modules/` | Installed packages — **don't commit it** |

### Semantic versioning

`MAJOR.MINOR.PATCH` — e.g. `4.17.21`.

| Range | Allows |
|---|---|
| `^4.17.21` | Minor + patch updates (`4.x.x`) — npm's default |
| `~4.17.21` | Patch updates only (`4.17.x`) |
| `4.17.21` | Exactly that version |

Major version bumps signal **breaking changes**.

## Bundlers

Browsers can load ES modules directly, but production apps use a **bundler** (Vite, esbuild, webpack) to combine files, remove unused code (**tree shaking**), minify, and split code into lazy-loaded chunks.

## Quick recap

- `export` / `import`; named vs default exports.
- Modules have their own scope and run once.
- `require` / `module.exports` is the older CommonJS style.
- `npm install`, `-D` for dev tools; commit the lock file, not `node_modules`.
- `^` allows minor updates; major versions can break things.
