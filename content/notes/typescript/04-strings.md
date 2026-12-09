# Strings

> **Remember:** String methods are exactly JavaScript's (see the JavaScript *Strings* page). TypeScript adds **string literal types** and **template literal types** so you can restrict strings to exact values or patterns.

## Typing strings

```ts
let message: string = 'Hello'
const greeting = `Hi ${name}`      // string
const status = 'ready'             // type is 'ready' (const literal)
```

Every string method is typed: `'abc'.toUpperCase()` returns `string`, `'a,b'.split(',')` returns `string[]`, and calling a method that doesn't exist is an error.

## String literal unions

Restrict a string to known values — TypeScript's lightweight enum:

```ts
type Theme = 'light' | 'dark' | 'system'

function setTheme(theme: Theme) {}
setTheme('dark')      // ✅
setTheme('blue')      // ❌ Argument of type '"blue"' is not assignable to parameter of type 'Theme'
```

You also get autocomplete for the allowed values.

## Template literal types

Build string types from other string types:

```ts
type Size = 'sm' | 'lg'
type Color = 'red' | 'blue'
type ClassName = `${Size}-${Color}`        // 'sm-red' | 'sm-blue' | 'lg-red' | 'lg-blue'

type EventName = `on${Capitalize<'click' | 'hover'>}`   // 'onClick' | 'onHover'
type CssVar = `--${string}`                // any string starting with --
type Px = `${number}px`

let gap: Px = '12px'   // ✅
gap = '12em'           // ❌
```

## Intrinsic string utility types

| Type | Example |
|---|---|
| `Uppercase<'hi'>` | `'HI'` |
| `Lowercase<'HI'>` | `'hi'` |
| `Capitalize<'click'>` | `'Click'` |
| `Uncapitalize<'Click'>` | `'click'` |

## Narrowing strings

```ts
function isTheme(value: string): value is Theme {
  return ['light', 'dark', 'system'].includes(value)
}

const fromUrl = new URLSearchParams(location.search).get('theme')   // string | null
if (fromUrl && isTheme(fromUrl)) setTheme(fromUrl)
```

## Record keyed by string literals

```ts
const labels: Record<Theme, string> = {
  light: 'Light mode',
  dark: 'Dark mode',
  system: 'Match system',   // forgetting one is an error
}
```

## Quick recap

- Methods and behaviour are plain JavaScript.
- Literal unions (`'a' | 'b'`) restrict strings to exact values.
- Template literal types build string patterns.
- `Uppercase`, `Capitalize` and friends transform string types.
