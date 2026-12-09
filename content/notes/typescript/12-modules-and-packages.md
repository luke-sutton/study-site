# Modules & Packages

> **Remember:** TypeScript uses ES module `import` / `export`. Use `import type` for type-only imports. Packages either ship their own types or have them in `@types/package-name`.

## Exporting and importing types

```ts
// models.ts
export interface User { id: number; name: string }
export type Role = 'admin' | 'user'
export function isAdmin(role: Role) { return role === 'admin' }
```

```ts
// app.ts
import { isAdmin } from './models'
import type { User, Role } from './models'          // erased completely at runtime
import { isAdmin as checkAdmin, type Role as R } from './models'   // inline type modifier
```

`import type` guarantees the import disappears from the JavaScript output — useful with `verbatimModuleSyntax` and for avoiding circular runtime imports.

## Where do types for packages come from?

| Situation | What to do |
|---|---|
| Package ships types (`"types"` in its package.json) | Nothing — just import it |
| Types published separately | `npm i -D @types/lodash` |
| No types anywhere | Write a declaration: `declare module 'old-lib'` |

## Declaration files (.d.ts)

`.d.ts` files describe types without implementations:

```ts
// types/old-lib.d.ts
declare module 'old-lib' {
  export function doThing(input: string): number
}

// global.d.ts — add to global types
declare global {
  interface Window {
    analytics: { track(event: string): void }
  }
}
export {}
```

```ts
// env.d.ts — Vite: type imports of non-code files
/// <reference types="vite/client" />
declare module '*.svg' {
  const src: string
  export default src
}
```

## Path aliases

```json
// tsconfig.json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": { "@/*": ["./src/*"] }
  }
}
```

```ts
import { formatDate } from '@/utils/date'
```

The bundler (Vite) needs a matching alias — `tsconfig` paths only affect type-checking.

## Module-related tsconfig options

| Option | Purpose |
|---|---|
| `module` | Output module format (`ESNext`, `NodeNext`) |
| `moduleResolution` | How imports are found (`bundler` for Vite, `NodeNext` for Node) |
| `esModuleInterop` | Smoother default imports from CommonJS packages |
| `verbatimModuleSyntax` | Keep imports as written; requires `import type` for types |
| `declaration` | Emit `.d.ts` files (for publishing a library) |

## Publishing a typed package

Compile with `"declaration": true`, then point to the types in `package.json`:

```json
{ "main": "dist/index.js", "types": "dist/index.d.ts" }
```

npm, `package.json` and semantic versioning work exactly as in the JavaScript *Modules & Packages* page.

## Quick recap

- ES modules; `import type` for type-only imports.
- Types come bundled, from `@types/*`, or from your own `.d.ts`.
- `declare module` / `declare global` to describe untyped code and globals.
- `paths` aliases need a matching bundler alias.
