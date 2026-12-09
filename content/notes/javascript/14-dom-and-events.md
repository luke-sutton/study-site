# The DOM & Events

> **Remember:** The **DOM** is the browser's tree of objects for your HTML. Select elements, change them with `textContent` / `classList`, and react to users with `addEventListener`.

## Selecting elements

```js
document.getElementById('app')
document.querySelector('.card')            // first match (any CSS selector)
document.querySelectorAll('li.item')       // all matches (static NodeList)
card.closest('.list')                      // nearest matching ancestor
card.querySelector('h2')                   // search inside an element
```

## Changing elements

```js
el.textContent = 'Safe text'               // plain text — safe with user input
el.innerHTML = '<b>Bold</b>'               // parses HTML — XSS risk with user input!
el.classList.add('active')                 // .remove .toggle .contains
el.setAttribute('aria-expanded', 'true')
el.dataset.userId                          // reads data-user-id="..."
el.style.color = 'red'                     // inline style (prefer classes)
el.hidden = true
```

> **Warning:** Never put user input into `innerHTML`. Use `textContent`.

## Creating and removing

```js
const li = document.createElement('li')
li.textContent = 'New item'
list.append(li)              // also: prepend, before, after
li.remove()
list.replaceChildren()       // clear all children
```

## Events

```js
button.addEventListener('click', (event) => {
  console.log(event.target)           // the element actually clicked
  console.log(event.currentTarget)    // the element the listener is on
})

form.addEventListener('submit', (e) => {
  e.preventDefault()                  // stop the page reloading
  const data = new FormData(form)
  console.log(Object.fromEntries(data))
})

input.addEventListener('input', e => console.log(e.target.value))
document.addEventListener('keydown', e => { if (e.key === 'Escape') close() })
```

Common events: `click`, `input`, `change`, `submit`, `keydown`, `focus`, `blur`, `scroll`, `load`, `DOMContentLoaded`.

### Removing listeners

```js
const onScroll = () => {}
window.addEventListener('scroll', onScroll)
window.removeEventListener('scroll', onScroll)   // same function reference
el.addEventListener('click', handler, { once: true })   // auto-removes
```

## Event propagation

Events travel **down** from `window` to the target (*capture*), then **back up** (*bubble*). Listeners run during bubbling by default.

- `event.stopPropagation()` — stop it travelling further.
- `event.preventDefault()` — cancel the browser's default action (link navigation, form submit).

### Event delegation

One listener on a parent handles all children — including ones added later:

```js
list.addEventListener('click', (e) => {
  const item = e.target.closest('li')
  if (item) console.log('Clicked', item.dataset.id)
})
```

## Browser storage

```js
localStorage.setItem('theme', 'dark')           // strings only, survives restarts
localStorage.getItem('theme')
localStorage.setItem('user', JSON.stringify(user))
sessionStorage.setItem('step', '2')              // cleared when the tab closes
```

## Quick recap

- `querySelector` / `querySelectorAll` to find; `textContent`, `classList`, `dataset` to change.
- `addEventListener`; `preventDefault` for forms and links.
- Events bubble — use delegation for lists.
- `localStorage` stores strings; JSON for objects.
