# Forms & Validation

> **Remember:** `v-model` keeps an input and a variable in sync (`.number`, `.trim`, `.lazy` adjust it). Submit with `@submit.prevent`, disable the button while saving, and keep each field's error in a `computed`. Show errors after the user leaves a field or presses Submit, and show the **server's** errors too: browser validation is for the user, not security, so the server always checks again.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Link an input to a variable | `<input v-model="name" />` |
| Get a number, not a string | `v-model.number="guests"` (automatic for `type="number"`) |
| Trim spaces | `v-model.trim="name"` |
| Update only when the user leaves the field | `v-model.lazy="name"` |
| Checkbox / radio / select | `v-model` works on all of them (see below) |
| Keep a whole form in one variable | `const form = reactive({ name: '', email: '' })`, `v-model="form.name"` |
| Handle Submit | `<form novalidate @submit.prevent="submit">` |
| Stop double submissions | `:disabled="saving"` on the button while the request runs |
| Check a field | `const errors = computed(() => ({ name: form.name ? '' : 'Enter your name' }))` |
| Show errors at the right moment | Track `touched` (on `blur`) and `submitted`; show if either is true |
| Make errors accessible | `<label for>`, `aria-invalid`, `aria-describedby` → the message |
| Show the API's 400 errors | Map `ValidationProblemDetails.errors` to fields (camelCase the keys) |
| Big forms with many rules | A **Zod** schema (`safeParse`), optionally with **VeeValidate** |
| Reset the form | `Object.assign(form, structuredClone(initial))` |

## Link an input to a variable

**`v-model`** keeps an input and a variable in sync both ways: typing updates the variable, and changing the variable updates the input.

```vue
<script setup lang="ts">
import { ref } from 'vue'

const title = ref('')
const guests = ref(1)
const notes = ref('')
</script>

<template>
  <label>Meeting title <input v-model.trim="title" /></label>
  <label>Guests <input v-model.number="guests" type="number" min="1" /></label>
  <label>Notes <textarea v-model="notes"></textarea></label>
  <p>{{ title || 'Untitled' }} for {{ guests }}</p>
</template>
```

| Modifier | Does |
|---|---|
| `.trim` | Removes spaces from both ends |
| `.number` | Converts the text to a number (if it can) |
| `.lazy` | Updates on `change` (when the field loses focus) instead of on every key press |

> **Gotcha:** Inputs hold **text**. A plain `<input v-model="x">` always gives a string, even if you type `5`, and `"10" < "9"` is `true`. Vue converts `type="number"` inputs for you; add `.number` anywhere else you need a number.

## Use checkboxes, radio buttons and selects

`v-model` picks the right property and event for each kind of input:

```vue
<script setup lang="ts">
import { ref } from 'vue'

const agreed = ref(false)                  // one checkbox → boolean
const extras = ref<string[]>([])           // several checkboxes → array of values
const layout = ref('boardroom')            // radio buttons → the chosen value
const roomId = ref<number | null>(null)    // select → the chosen option's value
const rooms = [{ id: 1, name: 'Oak Room' }, { id: 2, name: 'Pine Room' }]
</script>

<template>
  <label><input v-model="agreed" type="checkbox" /> I agree to the terms</label>

  <label><input v-model="extras" type="checkbox" value="projector" /> Projector</label>
  <label><input v-model="extras" type="checkbox" value="catering" /> Catering</label>

  <label><input v-model="layout" type="radio" value="boardroom" /> Boardroom</label>
  <label><input v-model="layout" type="radio" value="theatre" /> Theatre</label>

  <select v-model="roomId">
    <option :value="null" disabled>Choose a room</option>
    <option v-for="room in rooms" :key="room.id" :value="room.id">{{ room.name }}</option>
  </select>
</template>
```

Use `:value` (with a colon) on options to get a number or object instead of a string.

## Keep a whole form in one variable

For a form with several fields, keep them together in a **`reactive`** object (or a `ref` of an object). It's easier to send, reset and validate:

```ts
import { reactive } from 'vue'

const form = reactive({
  name: '',
  email: '',
  guests: 1,
})
```

```vue
<input v-model.trim="form.name" />
<input v-model.trim="form.email" type="email" />
<input v-model.number="form.guests" type="number" />
```

## Submit the form

Listen for **`submit`** on the `<form>` (not `click` on the button), so pressing Enter works too. `.prevent` stops the browser reloading the page:

```vue
<script setup lang="ts">
import { reactive, ref } from 'vue'

const form = reactive({ name: '', email: '', guests: 1 })
const saving = ref(false)
const saved = ref(false)

async function submit() {
  saving.value = true
  try {
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    saved.value = true
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <form novalidate @submit.prevent="submit">
    <!-- fields -->
    <button type="submit" :disabled="saving">{{ saving ? 'Saving…' : 'Book' }}</button>
  </form>
</template>
```

**Disable the button while saving**, to stop double submissions. Don't disable it just because the form is invalid: pressing it is how users find out what's missing.

> **Tip:** Keep the user's input when something fails. Never clear the form on an error.

## Check fields as the user types

For a small form, plain Vue is enough. Each error is a **computed** value, so it updates as the user types:

```vue
<script setup lang="ts">
import { computed, reactive, ref } from 'vue'

const form = reactive({ name: '', email: '', guests: 1 })
const touched = reactive({ name: false, email: false, guests: false })
const submitted = ref(false)

const errors = computed(() => ({
  name: !form.name.trim() ? 'Enter your name' : form.name.length > 100 ? 'Use 100 characters or fewer' : '',
  email: !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) ? 'Enter a valid email address' : '',
  guests: form.guests < 1 || form.guests > 8 ? 'Choose between 1 and 8 guests' : '',
}))

const isValid = computed(() => Object.values(errors.value).every((e) => !e))

// Only show a field's error once the user has left it, or tried to submit
const show = (field: keyof typeof errors.value) =>
  (touched[field] || submitted.value) && errors.value[field]

async function submit() {
  submitted.value = true
  if (!isValid.value) return
  await createBooking(form)
}
</script>

<template>
  <form novalidate @submit.prevent="submit">
    <label for="name">Name</label>
    <input
      id="name"
      v-model="form.name"
      :aria-invalid="!!show('name')"
      aria-describedby="name-error"
      @blur="touched.name = true"
    />
    <p id="name-error" class="error">{{ show('name') }}</p>

    <!-- email and guests follow the same pattern -->

    <button type="submit">Book</button>
  </form>
</template>
```

`novalidate` turns off the browser's own pop-up messages so yours are shown instead. Keep attributes such as `type="email"` and `maxlength` anyway: they choose the right phone keyboard and stop over-long input.

## Show errors at the right moment

Showing "Enter a valid email address" while someone is still typing the first letter feels like being told off. A good default, which the code above follows:

- check as the user types, but **show** a field's error only after it loses focus (`blur`) **or** after a submit attempt,
- once an error is showing, **clear it as soon as** the value becomes valid,
- on submit, show **every** error and move focus to the first invalid field.

```ts
// after a failed submit
document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
```

## Make error messages accessible

- Every input has a `<label>` (wrapping it, or with `for` matching the input's `id`).
- `aria-invalid="true"` tells screen readers the field has a problem.
- `aria-describedby` points at the message, so it's read out with the field.
- Don't rely on **colour** alone: include the text, and perhaps an icon.

See [ARIA](/notes/html/aria) in HTML for more.

## Show the server's validation errors

Some rules can only be checked by the server ("email already registered"). An ASP.NET Core API returns them as **ValidationProblemDetails** with status 400:

```json
{
  "status": 400,
  "title": "One or more validation errors occurred.",
  "errors": {
    "Email": ["That email is already registered."],
    "Guests": ["Choose between 1 and 8 guests."]
  }
}
```

Turn that into per-field messages. .NET often sends **PascalCase** keys (`Email`), while your form uses **camelCase** (`email`), so normalise them:

```ts
// src/services/fieldErrors.ts
export function toFieldErrors(problem: { errors?: Record<string, string[]> }): Record<string, string> {
  const result: Record<string, string> = {}
  for (const [key, messages] of Object.entries(problem.errors ?? {})) {
    const field = key.charAt(0).toLowerCase() + key.slice(1)
    result[field] = messages[0] ?? ''
  }
  return result
}

toFieldErrors({ errors: { Email: ['That email is already registered.'] } })
// { email: 'That email is already registered.' }
```

```ts
const serverErrors = ref<Record<string, string>>({})

async function submit() {
  submitted.value = true
  serverErrors.value = {}
  if (!isValid.value) return
  const res = await fetch('/api/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(form),
  })
  if (res.status === 400) {
    serverErrors.value = toFieldErrors(await res.json())
    return
  }
  // …success
}
```

Show `serverErrors.email || show('email')` under the field, and clear a server error when the user edits that field. Handle the other "your request was wrong" answers too: 409 (conflict) and 422.

## Check a big form with a schema

For bigger forms, describe the rules **once** as a schema. **Zod** checks data and gives you the TypeScript type from the same definition:

```bash
npm install zod
```

```ts
// src/schemas/booking.ts
import { z } from 'zod'

export const bookingSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter your name').max(100),
    email: z.email('Enter a valid email address'),
    guests: z.number().int().min(1).max(8),
    checkIn: z.iso.date(),
    checkOut: z.iso.date(),
  })
  .refine((b) => b.checkOut > b.checkIn, {
    message: 'Check-out must be after check-in',
    path: ['checkOut'],
  })

export type Booking = z.infer<typeof bookingSchema>   // the TypeScript type, for free
```

```ts
const result = bookingSchema.safeParse(form)
if (!result.success) {
  const fieldErrors = z.flattenError(result.error).fieldErrors   // { email: ['Enter a valid email address'] }
}
```

Libraries such as **VeeValidate** connect a schema like this to your inputs (touched state, error messages, submit handling), so you write less of the code above yourself.

## Reset the form

Keep the starting values in one place and copy them back:

```ts
const initial = { name: '', email: '', guests: 1 }
const form = reactive(structuredClone(initial))

function reset() {
  Object.assign(form, structuredClone(initial))
  Object.assign(touched, { name: false, email: false, guests: false })
  submitted.value = false
}
```

Don't write `form = reactive(…)` again: the template is still watching the old object. Change the properties of the one you have.

## How it works

### Front-end and back-end validation

| | Front end (Vue) | Back end (API) |
|---|---|---|
| Purpose | Help the user fix mistakes quickly | Protect the data and the system |
| Can be skipped? | **Yes**: DevTools, `curl`, an old app version | No |
| Knows about the database? | No | Yes (duplicate email, stock levels) |
| Required? | Nice to have | **Always** |

Write the important rules on the server first (see [Input Validation](/notes/dotnet-api/input-validation) in .NET), then repeat the simple ones in the browser so users don't wait for a round trip.

### What `v-model` does

On a text input, `v-model="name"` is shorthand for a value binding plus an event listener:

```vue
<input :value="name" @input="name = ($event.target as HTMLInputElement).value" />
```

On checkboxes and radios it uses `checked` and the `change` event; on `<select>`, `value` and `change`. On a component it's the `modelValue` prop plus the `update:modelValue` event ([Components](/notes/vue/components#use-v-model-on-your-own-component)).

### Good habits

- **Trim** text before checking it, so `"   "` doesn't count as a name.
- Validate numbers as numbers (`.number`).
- Remember the server has the final say, and handle its 400, 409 and 422 responses.

## Quick recap

- `v-model` on inputs, textareas, checkboxes (boolean or array), radios and selects; `.trim`, `.number`, `.lazy`.
- Keep the form in one `reactive` object; submit with `<form novalidate @submit.prevent>`; disable the button while saving.
- Errors are `computed`; show them after blur or submit, and clear them as soon as they're fixed.
- Accessible errors: labels, `aria-invalid`, `aria-describedby`, not colour alone.
- Map the server's `ValidationProblemDetails` errors to fields (watch the PascalCase keys).
- Zod schemas give rules and types from one definition; VeeValidate wires them to the form.
- Browser validation is for user experience; the server must validate everything again.
