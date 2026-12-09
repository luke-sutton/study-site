# Interview Questions

> **Remember:** TypeScript interviews focus on **why types help**, the difference between **compile time and runtime**, and everyday features: unions, generics, `unknown` vs `any`, and utility types.

## Fundamentals

### What is TypeScript and why use it?
A superset of JavaScript that adds **static types**, checked at compile time and **erased** at runtime. It catches bugs earlier, improves autocomplete and refactoring, and documents code. → [Getting Started](/notes/typescript/getting-started)

### Do TypeScript types exist at runtime?
No — they're removed during compilation. Data from APIs or users must still be **validated at runtime** (e.g. with Zod).

### `any` vs `unknown`?
`any` switches type checking off. `unknown` accepts anything but forces you to **narrow** it (with `typeof`, `instanceof`, etc.) before using it — the safe choice for "I don't know yet". → [Variables & Data Types](/notes/typescript/variables-and-data-types)

### What are `void` and `never`?
`void` = a function returns nothing useful. `never` = a value that can't exist: a function that always throws, or the leftover type after every union case is handled.

### `interface` vs `type`?
Both describe object shapes. `type` can also name unions, tuples and primitives; `interface` supports `extends` and **declaration merging**. Common convention: interfaces for objects, types for everything else. → [Interfaces & Type Aliases](/notes/typescript/interfaces-and-type-aliases)

### What is structural typing?
Compatibility is based on **shape**, not declared names — any object with the required properties fits the type.

## Working with types

### What is type narrowing?
TypeScript using checks like `typeof`, `instanceof`, `in` and equality to work out a more specific type inside a branch. → [Unions & Narrowing](/notes/typescript/unions-and-narrowing)

### What is a discriminated union?
A union whose members share a literal property (e.g. `status: 'success' | 'error'`). Switching on it narrows to the right member — great for modelling state. Add `assertNever` in `default` for exhaustiveness.

### What are generics?
Type parameters (`<T>`) that let a function or type work with many types while keeping inputs and outputs connected, e.g. `function first<T>(items: T[]): T | undefined`. → [Generics](/notes/typescript/generics)

### Name some utility types.
`Partial`, `Required`, `Readonly`, `Pick`, `Omit`, `Record`, `ReturnType`, `Parameters`, `Awaited`, `NonNullable`. E.g. `Omit<User, 'password'>` for a public user type. → [Utility & Advanced Types](/notes/typescript/utility-and-advanced-types)

### What does `keyof` do?
Produces a union of an object type's keys: `keyof { a: 1; b: 2 }` → `'a' | 'b'`. Combined with generics it enables type-safe property access: `getProp<T, K extends keyof T>(obj: T, key: K): T[K]`.

### What's the risk of `as` and `!`?
They tell the compiler to trust you with **no runtime check**. Prefer real checks or type guards; use `satisfies` to check a value without changing its type.

## Practical

### How do you type a function that fetches JSON?
`async function getJson<T>(url: string): Promise<T>` — but remember the `T` is an assumption, not a check. → [Asynchronous Programming](/notes/typescript/asynchronous-programming)

### Why is the `catch` variable `unknown`?
Anything can be thrown in JavaScript, so TypeScript can't assume it's an `Error`. Narrow with `if (err instanceof Error)`. → [Error Handling](/notes/typescript/error-handling)

### What does `strict` mode enable?
A group of checks including `strictNullChecks` (null must be handled) and `noImplicitAny`. Always enable it on new projects.

## Quick recap

- Types are compile-time only; validate untrusted data.
- `unknown` over `any`; narrowing; discriminated unions.
- Generics, `keyof`, utility types; avoid unnecessary `as`/`!`.
