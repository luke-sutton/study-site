# Forms

> **Remember:** Every input needs a **label**, a **name** (what gets submitted) and the **right `type`**. Use `method="get"` for searches and `method="post"` for anything that changes data. Buttons inside a form submit it unless you say `type="button"`.

## A complete form

```html
<form action="/signup" method="post" novalidate>
  <label for="email">Email</label>
  <input id="email" name="email" type="email" required autocomplete="email" />

  <label for="pw">Password</label>
  <input id="pw" name="password" type="password" minlength="8" required
         autocomplete="new-password" aria-describedby="pw-help" />
  <p id="pw-help">At least 8 characters.</p>

  <fieldset>
    <legend>Plan</legend>
    <label><input type="radio" name="plan" value="free" checked /> Free</label>
    <label><input type="radio" name="plan" value="pro" /> Pro</label>
  </fieldset>

  <label><input type="checkbox" name="terms" required /> I agree to the terms</label>

  <button type="submit">Create account</button>
</form>
```

## The `<form>` element

| Attribute | Purpose |
|---|---|
| `action` | URL to send the data to (defaults to the current page) |
| `method` | `get` (data in the URL query string — searches/filters) or `post` (data in the body — anything that changes data or is sensitive) |
| `enctype="multipart/form-data"` | Required for **file uploads** |
| `novalidate` | Turn off built-in browser validation (e.g. when using custom JS validation) |
| `autocomplete="off"` | Hint to disable autofill |

> **Gotcha:** A form with **no `method`** sends **GET**, so every field ends up in the URL. Always write `method="post"` for logins and anything that changes data.

## Labels

```html
<!-- Explicit: for matches the input's id -->
<label for="name">Name</label>
<input id="name" name="name" />

<!-- Implicit: wrap the input -->
<label>Name <input name="name" /></label>
```

Labels make the click target bigger and tell screen readers what the field is. **Placeholder text is not a label** — it disappears when you type and often has poor contrast.

## Buttons

```html
<button type="submit">Save</button>    <!-- default type inside a form! -->
<button type="button">Preview</button> <!-- does nothing unless you add JS -->
<button type="reset">Clear</button>    <!-- resets all fields — rarely a good idea -->
```

> **Gotcha:** A `<button>` inside a form defaults to `type="submit"`. Any button that shouldn't submit needs `type="button"`.

## Grouping

`<fieldset>` + `<legend>` group related controls — especially radio buttons and checkboxes — so screen readers announce the group's question ("Plan: Free, radio button").

## What gets submitted

For the form above, a POST sends a body like:

```text
email=ann%40example.com&password=hunter22&plan=free&terms=on
```

- Each field with a `name` sends `name=value`.
- Unchecked checkboxes and radios send **nothing**.
- With `method="get"` the same pairs go in the URL: `/search?q=shoes&size=9`.

## Quick recap

- `<form action method>`; GET for searches, POST for changes; `multipart/form-data` for files.
- No `method` means GET.
- Every field: `<label for>` + `id`, a `name`, the right `type`.
- Placeholders aren't labels.
- Buttons default to `submit`; use `type="button"` otherwise.
- `<fieldset>` + `<legend>` group related controls.
