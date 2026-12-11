# Form & Input Validation

> **Remember:** Front-end validation is for the **user**: fast, friendly feedback before they press Submit. It's **not security**, because anyone can skip it and call the API directly, so the server always validates again. Keep rules in **computed** values (or a schema with **Zod**), show errors **after** the user has touched a field, link messages to inputs for screen readers, and display the **server's** validation errors too.

## Two kinds of validation

| | Front end (Vue) | Back end (API) |
|---|---|---|
| Purpose | Help the user fix mistakes quickly | Protect the data and the system |
| Can be skipped? | **Yes**: DevTools, `curl`, an old app version | No |
| Knows about the database? | No | Yes (duplicate email, stock levels) |
| Required? | Nice to have | **Always** |

Write the important rules on the server first (see [Input Validation](/notes/dotnet/input-validation) in .NET), then repeat the simple ones in the browser so users don't wait for a round trip.

## Start with HTML

The browser already understands many rules:

```html
<input v-model="email" type="email" required maxlength="200" />
<input v-model.number="guests" type="number" min="1" max="8" />
<input v-model="postcode" pattern="[A-Za-z0-9 ]{5,8}" />
```

This is free and accessible, but the built-in messages and their styling are hard to control. Most apps add `novalidate` to the `<form>` and show their own messages, while **keeping** attributes such as `type="email"` (they choose the right phone keyboard) and `maxlength`.

## Rules as computed values

For a small form, plain Vue is enough. Each error is a **computed** value, so it updates as the user types.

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

### When to show errors

Showing "Enter a valid email address" while someone is still typing the first letter feels like being told off. A good default:

- validate as the user types, but **show** a field's error only after it loses focus (`blur`) **or** after a submit attempt,
- once an error is showing, **clear it as soon as** the value becomes valid,
- on submit, show **every** error and move focus to the first invalid field.

### Accessible error messages

- Every input has a `<label>`.
- `aria-invalid="true"` tells screen readers the field has a problem.
- `aria-describedby` points at the message, so it's read out with the field.
- Don't rely on **colour** alone: include the text, and perhaps an icon.

See [Accessibility & ARIA](/notes/html/accessibility-and-aria) in HTML for more.

## Showing the server's errors

Some rules can only be checked by the server ("email already registered"). An ASP.NET Core API returns them as **ValidationProblemDetails**:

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

Show `serverErrors.email || show('email')` under the field. Clear a server error when the user edits that field.

## Schemas with Zod

For bigger forms, describe the rules **once** as a schema. **Zod** checks data and gives TypeScript types from the same definition.

```ts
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

const result = bookingSchema.safeParse(form)
if (!result.success) {
  console.log(z.flattenError(result.error).fieldErrors)   // { email: ['Enter a valid email address'] }
}
```

Libraries such as **VeeValidate** connect a schema like this to your inputs: touched state, error messages and submit handling, so you write less of the code above yourself.

> **Tip:** Zod is also handy for checking **API responses** at run time. TypeScript types disappear when the code runs, so a schema is the only way to be sure the JSON really has the shape you expect.

## Good habits

- **Trim** text before checking it, so `"   "` doesn't count as a name.
- Use `v-model.number` for number inputs, or you'll compare strings (`"10" < "9"` is `true`).
- **Disable the submit button** while saving, to stop double submissions, but don't disable it just because the form is invalid: pressing it is how users discover what's missing.
- Keep the user's input when something fails; never clear the form on an error.
- Remember the server has the final say, and handle its 400, 409 and 422 responses.

## Quick recap

- Browser validation is for user experience; the server must validate everything again.
- Native attributes (`type`, `required`, `maxlength`) help; add `novalidate` to show your own messages.
- Computed errors + touched/submitted state: show errors after blur or submit, clear them as soon as they're fixed.
- Accessible errors: labels, `aria-invalid`, `aria-describedby`, not colour alone.
- Map the server's `ValidationProblemDetails` errors to fields (watch the PascalCase keys).
- Zod schemas give rules and types from one definition; VeeValidate wires them to the form.
