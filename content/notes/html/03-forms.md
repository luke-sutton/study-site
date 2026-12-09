# Forms

> **Remember:** Every input needs a **label**, a **name** (what gets submitted) and the **right `type`**. Browser validation is nice for users — but always validate again on the server.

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

## Labels

```html
<!-- Explicit: for matches the input's id -->
<label for="name">Name</label>
<input id="name" name="name" />

<!-- Implicit: wrap the input -->
<label>Name <input name="name" /></label>
```

Labels make the click target bigger and tell screen readers what the field is. **Placeholder text is not a label** — it disappears when you type and often has poor contrast.

## Input types

| Type | Gives you |
|---|---|
| `text` | Plain text |
| `email` | Email validation + `@` keyboard on mobile |
| `tel` | Phone keypad on mobile (no format validation) |
| `url` | URL validation |
| `number` | Spinner, numeric keyboard, `min`/`max`/`step` |
| `password` | Hidden characters |
| `search` | Search field (often with a clear button) |
| `date`, `time`, `datetime-local`, `month`, `week` | Native pickers |
| `checkbox` | On/off; many can be checked |
| `radio` | One choice from a group sharing the same `name` |
| `range` | Slider |
| `color` | Colour picker |
| `file` | File chooser (`accept="image/*"`, `multiple`) |
| `hidden` | Value submitted but not shown |

> **Tip:** For things like credit-card numbers or postcodes, use `type="text"` with `inputmode="numeric"` — `type="number"` strips leading zeros and adds spinners.

## Other controls

```html
<select name="country">
  <optgroup label="Europe">
    <option value="gb" selected>United Kingdom</option>
    <option value="fr">France</option>
  </optgroup>
</select>

<textarea name="bio" rows="4" maxlength="500"></textarea>

<input list="browsers" name="browser" />
<datalist id="browsers"><option value="Firefox"><option value="Chrome"></datalist>

<output name="total" for="qty price">0</output>
<progress value="70" max="100">70%</progress>
<meter value="0.6" min="0" max="1">60%</meter>
```

## Buttons

```html
<button type="submit">Save</button>    <!-- default type inside a form! -->
<button type="button">Preview</button> <!-- does nothing unless you add JS -->
<button type="reset">Clear</button>    <!-- resets all fields — rarely a good idea -->
```

> **Gotcha:** A `<button>` inside a form defaults to `type="submit"`. Any button that shouldn't submit needs `type="button"`.

## Built-in validation

| Attribute | Rule |
|---|---|
| `required` | Must have a value |
| `minlength` / `maxlength` | Text length |
| `min` / `max` / `step` | Numbers and dates |
| `pattern="[A-Z]{3}"` | Must match a regular expression |
| `type="email"` / `url` | Format check |

CSS hooks: `:valid`, `:invalid`, `:required`, `:user-invalid` (only after the user has interacted).

JavaScript: `input.checkValidity()`, `input.setCustomValidity('Message')`, `form.reportValidity()`.

## Useful input attributes

| Attribute | Purpose |
|---|---|
| `name` | Key used when submitting — **no name, not submitted** |
| `value` | Initial / submitted value |
| `placeholder` | Example hint (not a label) |
| `autocomplete` | Autofill hints: `email`, `name`, `street-address`, `one-time-code`, `current-password`, `new-password` |
| `inputmode` | Which mobile keyboard: `numeric`, `decimal`, `email`, `search` |
| `disabled` | Not editable **and not submitted** |
| `readonly` | Not editable but **is submitted** |
| `autofocus` | Focus on page load (use sparingly) |

## Grouping

`<fieldset>` + `<legend>` group related controls — especially radio buttons and checkboxes — so screen readers announce the group's question ("Plan: Free, radio button").

## Accessible errors

- Show errors as **text** next to the field, not just a red border.
- Link it: `aria-describedby="email-error"` and mark the field `aria-invalid="true"`.
- On submit, move focus to the first error or an error summary.

## Quick recap

- `label` + `name` + correct `type` for every field.
- GET for searches, POST for changes; `multipart/form-data` for files.
- Buttons in forms default to `submit`.
- `disabled` fields aren't submitted; `readonly` ones are.
- Built-in validation helps users — still validate on the server.
