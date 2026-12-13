# Form Controls & Validation

> **Remember:** Pick the input `type` that matches the data: you get the right mobile keyboard and free validation. Built-in rules (`required`, `minlength`, `pattern`) help users, but **always validate again on the server**. Show errors as text linked to the field.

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

### What a select and a textarea submit

- An `<option>` with a `value` submits that value (`country=gb`). With **no `value`**, it submits its **text**: `<option>United Kingdom</option>` sends `country=United+Kingdom`.
- A `<textarea>` has **no `value` attribute**. Its starting text goes between the tags; `value="…"` is ignored and the box starts empty.

```html
<textarea name="bio" value="Hi there"></textarea> <!-- empty -->
<textarea name="bio">Hi there</textarea>          <!-- shows "Hi there" -->
```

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

## Built-in validation

| Attribute | Rule |
|---|---|
| `required` | Must have a value |
| `minlength` / `maxlength` | Text length |
| `min` / `max` / `step` | Numbers and dates |
| `pattern="[A-Z]{3}"` | Must match a regular expression (the **whole** value) |
| `type="email"` / `url` | Format check |

### How `pattern` matches

`pattern` must match the **whole** value, as if it were wrapped in `^(?:…)$`. With `pattern="[0-9]{3}"`, `123` is valid but `1234` is invalid, even though it starts with three digits. An empty field isn't checked against `pattern` at all; add `required` if it must be filled in.

CSS hooks: `:valid`, `:invalid`, `:required`, `:user-invalid` (only after the user has interacted).

JavaScript: `input.checkValidity()`, `input.setCustomValidity('Message')`, `form.reportValidity()`.

## Accessible errors

- Show errors as **text** next to the field, not just a red border.
- Link it: `aria-describedby="email-error"` and mark the field `aria-invalid="true"`.
- On submit, move focus to the first error or an error summary.

## Quick recap

- `email`, `tel`, `url`, `number`, `date`, `checkbox`, `radio`, `file`… each brings keyboards and checks.
- Use `inputmode` + `type="text"` for card numbers and postcodes.
- `disabled` fields aren't submitted; `readonly` ones are.
- `required`, `minlength`, `min`/`max`, `pattern` (matches the whole value); `:user-invalid` for styling.
- An `<option>` without `value` submits its text; a `<textarea>`'s text goes between its tags.
- Errors as text with `aria-describedby` and `aria-invalid`; validate on the server too.
