# DOM, Events, Modules & Errors

> **Remember:** The **DOM** is the browser's tree of objects representing your HTML. JavaScript reads and changes that tree.

## Selecting elements

```js
document.getElementById('app')
document.querySelector('.card')        // first match (CSS selector)
document.querySelectorAll('li.item')   // static NodeList of all matches
el.closest('.card')                    // nearest ancestor matching selector
```

## Changing elements

```js
el.textContent = 'Safe text'        // treats input as plain text
el.innerHTML = '<b>Bold</b>'        // parses HTML — XSS risk with user input!
el.classList.add('active')          // .remove .toggle .contains
el.setAttribute('aria-expanded', 'true')
el.dataset.userId                   // reads data-user-id
el.style.color = 'red'

const li = document.createElement('li')
li.textContent = 'New'
list.append(li)
li.remove()
```

> **Warning:** Never put user input into `innerHTML`. Use `textContent` to avoid cross-site scripting (XSS).

## Events

```js
button.addEventListener('click', (event) => {
  event.preventDefault()   // stop default action (e.g. form submit, link nav)
  event.stopPropagation()  // stop bubbling to parents
  console.log(event.target, event.currentTarget)
})
```

- `event.target` — the element that was actually clicked.
- `event.currentTarget` — the element the listener is attached to.

### Propagation: capture → target → bubble

Events travel **down** from `window` to the target (capture phase), then **back up** (bubble phase). Listeners run in the bubble phase by default.

### Event delegation

Attach **one** listener to a parent instead of one per child. Works for elements added later too.

```js
list.addEventListener('click', (e) => {
  const item = e.target.closest('li')
  if (item) console.log('Clicked', item.dataset.id)
})
```

## Modules (ES Modules)

```js
// math.js
export const PI = 3.14
export function add(a, b) { return a + b }
export default function multiply(a, b) { return a * b }

// app.js
import multiply, { add, PI as pi } from './math.js'
import * as math from './math.js'
const { heavy } = await import('./heavy.js') // dynamic import (lazy load)
```

- Modules are in **strict mode** automatically.
- Each module has its **own scope** — no accidental globals.
- Imports are **live bindings** and are hoisted.
- In the browser: `<script type="module" src="app.js">` (deferred by default).

CommonJS (older Node.js): `const x = require('x')` / `module.exports = ...`.

## Errors

```js
try {
  JSON.parse('not json')
} catch (err) {
  console.error(err.name, err.message)  // SyntaxError ...
} finally {
  cleanUp()
}

class ValidationError extends Error {
  constructor(field, message) {
    super(message)
    this.name = 'ValidationError'
    this.field = field
  }
}
throw new ValidationError('email', 'Email is required')
```

Built-in errors: `Error`, `TypeError`, `ReferenceError`, `SyntaxError`, `RangeError`.

## Storage in the browser

| | Lifetime | Size | Sent to server? |
|---|---|---|---|
| `localStorage` | Until cleared | ~5 MB | No |
| `sessionStorage` | Until tab closes | ~5 MB | No |
| Cookies | Configurable | ~4 KB | **Yes**, every request |
| IndexedDB | Until cleared | Large | No |

```js
localStorage.setItem('theme', 'dark')       // strings only
localStorage.setItem('user', JSON.stringify(user))
JSON.parse(localStorage.getItem('user'))
```

## Strict mode

`'use strict'` (automatic in modules and classes) turns silent mistakes into errors: assigning to undeclared variables throws, `this` in plain functions is `undefined`, duplicate parameter names are banned.

## Quick recap

- `querySelector` + `textContent` + `classList` cover most DOM work.
- Events bubble up; use delegation for lists.
- ES modules: `export` / `import`, own scope, strict.
- Throw `Error` objects (or subclasses), catch with `try/catch`.
