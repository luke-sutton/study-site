# Showing Data

> **Remember:** Templates are HTML plus Vue syntax. `{{ }}` shows a value (escaped), `:attr` binds an attribute, `@event` listens to an event, `v-if`/`v-show` show or hide, and `v-for` repeats an element; always give it a unique `:key`. Filter, sort and format in `computed` values or functions, not in long template expressions.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Show a value | `{{ room.name }}` |
| Set an attribute from a value | `:href="url"`, `:disabled="saving"` (short for `v-bind:`) |
| Show or hide something | `v-if="cond"` / `v-else-if` / `v-else`, or `v-show="cond"` for frequent toggles |
| Show a list | `<li v-for="room in rooms" :key="room.id">` |
| Filter or sort a list | A `computed` that returns the new array; `v-for` over that |
| Show "nothing here" | `v-if="rooms.length"` on the list, `v-else` on the message |
| Add a class when something's true | `:class="{ booked: isBooked }"` |
| Set an inline style | `:style="{ width: percent + '%' }"` |
| Run code on a click | `@click="save"` or `@click="remove(room.id)"` |
| Stop a form reloading the page | `@submit.prevent="save"` |
| Format a date or price | A function using `Intl`: `{{ formatPrice(room.price) }}` |
| Show HTML from a string | `v-html="html"`, only for trusted or sanitised HTML |
| Group elements without a wrapper | `<template v-if>` / `<template v-for>` |
| Swap between components | `<component :is="current" />` |
| Animate something appearing | Wrap it in `<Transition name="fade">` |

## Show a value

**Text interpolation**, `{{ }}`, shows a value as text. Any JavaScript expression works:

```vue
<script setup lang="ts">
const room = { name: 'Oak Room', capacity: 8, tags: ['projector', 'whiteboard'] }
</script>

<template>
  <h1>{{ room.name }}</h1>
  <p>Seats {{ room.capacity }} ({{ room.capacity > 6 ? 'large' : 'small' }})</p>
  <p>{{ room.tags.join(', ') }}</p>
</template>
```

Vue **escapes** the value, so `<b>` in the text is shown as `<b>` rather than becoming bold. That's what keeps user content safe.

> **Tip:** Keep expressions short. If one needs more than a line, move it into a `computed` ([State & Reactivity](/notes/vue/state-and-reactivity)) or a function.

## Set an attribute from a value

`{{ }}` doesn't work inside attributes. Use **`v-bind`**, usually shortened to `:`:

```vue
<a :href="room.bookingUrl">Book</a>
<img :src="room.photoUrl" :alt="room.name" />
<button :disabled="saving">Save</button>
<input :id="`room-${room.id}`" />
```

- A `false`, `null` or `undefined` value **removes** a boolean attribute such as `disabled`.
- If the attribute has the same name as the variable, you can shorten it: `:id="id"` → `:id` (Vue 3.4+).
- `v-bind="attrs"` with no name sets every key of an object as an attribute.

## Show or hide something

**`v-if`** adds or removes the element; **`v-else-if`** and **`v-else`** follow it:

```vue
<p v-if="loading">Loading…</p>
<p v-else-if="error">{{ error }}</p>
<p v-else>{{ rooms.length }} rooms</p>
```

**`v-show`** keeps the element on the page and hides it with CSS (`display: none`). Use it for things that toggle often, such as a dropdown:

```vue
<button @click="open = !open">Menu</button>
<nav v-show="open">…</nav>
```

To show or hide **several** elements together without adding a wrapper `<div>`, put `v-if` on a `<template>` tag; it isn't rendered itself:

```vue
<template v-if="isAdmin">
  <button>Edit</button>
  <button>Delete</button>
</template>
```

> **Gotcha:** `v-else` must be on the element **straight after** the `v-if` one. Anything in between breaks the link.

## Show a list

**`v-for`** repeats an element for each item. Give each one a unique, stable **`:key`**, normally its id:

```vue
<ul>
  <li v-for="room in rooms" :key="room.id">{{ room.name }}</li>
</ul>

<!-- With the position (starts at 0) -->
<li v-for="(room, index) in rooms" :key="room.id">{{ index + 1 }}. {{ room.name }}</li>

<!-- Over an object's properties, or a range of numbers -->
<li v-for="(value, key) in settings" :key="key">{{ key }}: {{ value }}</li>
<span v-for="n in 5" :key="n">★</span>   <!-- 1 to 5 -->
```

> **Warning:** Don't use the **index** as the key for a list that can be reordered, filtered or have items removed. Vue reuses elements by key, so the wrong element keeps its state (an input's text, a checkbox) after a change.

## Filter or sort a list

Work out the list in a **computed** and loop over that. Don't put `v-if` on the same element as `v-for`:

```vue
<script setup lang="ts">
import { computed, ref } from 'vue'

const rooms = ref([
  { id: 1, name: 'Pine Room', capacity: 4 },
  { id: 2, name: 'Oak Room', capacity: 8 },
])
const minSeats = ref(5)

const shown = computed(() =>
  rooms.value
    .filter((r) => r.capacity >= minSeats.value)   // filter returns a new array…
    .sort((a, b) => a.name.localeCompare(b.name)),  // …so sorting it is safe
)
</script>

<template>
  <li v-for="room in shown" :key="room.id">{{ room.name }}</li>
</template>
```

> **Gotcha:** `.sort()` changes the array it's called on. `rooms.value.sort()` inside a computed would reorder your state. Sort a copy: the result of `.filter()`, or `[...rooms.value].sort()`.

## Show a message when a list is empty

```vue
<ul v-if="shown.length">
  <li v-for="room in shown" :key="room.id">{{ room.name }}</li>
</ul>
<p v-else>No rooms match. Try fewer seats.</p>
```

Every list that comes from an API has four states to design: **loading**, **error**, **empty** and **has data**. See [Calling APIs](/notes/vue/calling-apis#call-an-api-and-show-the-result).

## Add or remove a CSS class

A **class binding**, `:class`, adds classes depending on state. In the object form, each class is added when its value is truthy:

```vue
<div class="room" :class="{ booked: isBooked, selected: isSelected }">…</div>
<!-- isBooked true, isSelected false → <div class="room booked"> -->

<!-- Array form: a list of class names, which can include an object -->
<div :class="[size, { active: isActive }]">…</div>
```

A plain `class` and a `:class` on the same element are merged.

## Set inline styles

```vue
<div class="bar" :style="{ width: percent + '%', backgroundColor: colour }"></div>
```

Use camelCase (`backgroundColor`) or quoted kebab-case (`'background-color'`). Prefer classes, and keep `:style` for values that really are calculated, such as a width.

## Run code when the user clicks or types

**`v-on`**, usually shortened to `@`, listens to an event:

```vue
<button @click="save">Save</button>                <!-- call a function -->
<button @click="remove(room.id)">Delete</button>   <!-- pass arguments -->
<button @click="count++">+1</button>              <!-- a short statement -->
<input @input="search = ($event.target as HTMLInputElement).value" />  <!-- $event = the DOM event -->
```

A function given by name (`@click="save"`) receives the event as its first argument.

## Stop a form reloading the page

**Event modifiers** do common jobs for you:

```vue
<form @submit.prevent="save">…</form>     <!-- .prevent = event.preventDefault() -->
<a @click.stop="open">…</a>              <!-- .stop = don't let a parent's click run too -->
<button @click.once="start">Start</button><!-- only the first click -->
<div class="overlay" @click.self="close"> <!-- only clicks on the overlay itself, not inside it -->
<input @keyup.enter="search" />           <!-- only the Enter key -->
<input @keydown.esc="cancel" />
```

Without `.prevent`, submitting a form makes the browser reload the page.

## Format dates and money

Write small functions with the built-in **`Intl`** formatters, and call them from the template:

```ts
// src/services/format.ts
const gbp = new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' })
const longDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long' })

export const formatPrice = (pence: number) => gbp.format(pence / 100)   // 1250 → "£12.50"
export const formatDate = (date: Date) => longDate.format(date)          // "1 March 2026"
```

```vue
<script setup lang="ts">
import { formatDate, formatPrice } from '@/services/format'
</script>

<template>
  <p>{{ formatPrice(booking.pricePence) }} on {{ formatDate(booking.date) }}</p>
</template>
```

Vue 2 had **filters** (`{{ price | currency }}`); Vue 3 removed them, and plain functions do the same job.

## Show HTML from a string

`{{ }}` always shows text. To render a string **as HTML**, such as content from a CMS, use **`v-html`**:

```vue
<div v-html="article.bodyHtml"></div>
```

> **Warning:** `v-html` with content a user could have written is an **XSS** hole: a `<script>` or `onerror` attribute in it can run in other users' browsers. Only use it with trusted HTML, or sanitise it first. See [Sign-in & Security](/notes/vue/sign-in-and-security#show-user-content-safely).

## Show a different component depending on a value

**`<component :is>`** renders whichever component you give it, which suits tabs and dashboards:

```vue
<script setup lang="ts">
import { shallowRef } from 'vue'
import RoomDetails from './RoomDetails.vue'
import RoomBookings from './RoomBookings.vue'

const tabs = { details: RoomDetails, bookings: RoomBookings }
const current = shallowRef(RoomDetails)
</script>

<template>
  <button v-for="(comp, name) in tabs" :key="name" @click="current = comp">{{ name }}</button>
  <component :is="current" />
</template>
```

Store components in a `shallowRef`, not `ref`: Vue doesn't need to make the component itself reactive.

## Animate something appearing

**`<Transition>`** adds CSS classes as its one child enters and leaves, so you can animate a `v-if` or `v-show`:

```vue
<Transition name="fade">
  <p v-if="saved">Saved!</p>
</Transition>

<style>
.fade-enter-active,
.fade-leave-active { transition: opacity 0.3s; }
.fade-enter-from,
.fade-leave-to { opacity: 0; }
</style>
```

**`<TransitionGroup>`** does the same for items in a `v-for` list.

## How it works

### Template syntax

| Syntax | Short form | Meaning |
|---|---|---|
| `{{ expr }}` | | Show a value as text (escaped) |
| `v-bind:href="url"` | `:href="url"` | Bind an attribute or prop to an expression |
| `v-on:click="fn"` | `@click="fn"` | Listen to an event |
| `v-model="name"` | | Two-way binding for inputs ([Forms & Validation](/notes/vue/forms-and-validation)) |
| `v-if` / `v-else-if` / `v-else` | | Add or remove elements |
| `v-show` | | Hide with CSS `display: none` |
| `v-for="item in items" :key="item.id"` | | Repeat an element |
| `v-html="raw"` | | Render a string as HTML (XSS risk) |
| `v-slot:name` | `#name` | Fill a named slot ([Components](/notes/vue/components)) |
| `v-once` | | Render once and never update |

The template is **compiled** into a JavaScript render function at build time. When reactive state it reads changes, Vue re-runs that function and updates only the parts of the page that differ.

### `v-if` or `v-show`?

| | `v-if` | `v-show` |
|---|---|---|
| How | Creates and destroys the element | Toggles `display: none` |
| When false at the start | Costs nothing | Still renders it |
| Toggling | Slower (rebuilds it) | Fast |
| Component state | Reset each time it's shown | Kept |
| Works on `<template>`, with `v-else` | Yes | No |
| Use for | Things that rarely change | Things that toggle often |

### Why `v-for` needs a key

When a list changes, Vue compares old and new items **by key** to decide which elements to keep, move, add or remove. With a stable id, each element follows its item. With the index, "item 2" is whatever is now in position 2, so state such as input text stays in the wrong row.

Don't put `v-if` and `v-for` on the same element: `v-if` runs **first**, so it can't see the loop variable. Filter with a `computed`, or put the `v-if` on a wrapping `<template>`.

## Quick recap

- `{{ }}` shows escaped text; `:attr` binds attributes; `@event` listens; modifiers like `.prevent`, `.stop`, `.enter` save code.
- `v-if`/`v-else` add and remove; `v-show` hides with CSS (better for frequent toggles); `<template v-if>` groups elements.
- `v-for` always needs a stable unique `:key`; filter and sort a copy in a `computed`, not with `v-if` on the same element.
- `:class` and `:style` take objects and arrays and merge with static `class`.
- Format with `Intl` in plain functions (Vue 3 has no filters).
- `v-html` only for trusted or sanitised HTML; `<component :is>` to swap components; `<Transition>` to animate.
