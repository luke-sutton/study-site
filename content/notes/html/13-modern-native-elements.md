# Modern Native Elements

> **Remember:** HTML now has built-in components that used to need JavaScript libraries: `<dialog>` for modals, `<details>` for disclosure, the **Popover API** for menus and tooltips, and `<template>` for reusable markup. They come with keyboard and accessibility support built in.

## `<dialog>`

```html
<dialog id="confirm">
  <form method="dialog">
    <p>Delete this item?</p>
    <button value="cancel">Cancel</button>
    <button value="ok">Delete</button>
  </form>
</dialog>
<script>
  document.getElementById('confirm').showModal()   // modal: traps focus, Esc closes, adds ::backdrop
</script>
```

## `<details>` and `<summary>`

A disclosure widget with **no JavaScript**:

```html
<details>
  <summary>Shipping information</summary>
  <p>We ship within 2 working days.</p>
</details>
```

### Starting open

Add the `open` attribute to show the content **expanded when the page loads**. The user can still close it, and the browser adds or removes `open` as they toggle it, so you can style `details[open]` in CSS.

```html
<details open>
  <summary>Delivery</summary>
  <p>Free over £50.</p>
</details>
```

## Popover API

```html
<button popovertarget="tips">Show tips</button>
<div id="tips" popover>Light-dismiss popover — closes on Esc or outside click.</div>
```

## `<template>` and `<slot>`

`<template>` holds markup that isn't rendered until JavaScript clones it. Together with `<slot>`, it's used by **Web Components** (custom elements with a shadow DOM).

## Quick recap

- `<dialog>` + `showModal()` for modals with focus trapping and Esc.
- `<details>`/`<summary>` for no-JS show/hide; `open` starts it expanded.
- `popover` + `popovertarget` for light-dismiss popups.
- `<template>` holds inert markup for JavaScript and Web Components.
