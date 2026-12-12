# Templates & Directives

> **Remember:** Templates are HTML plus Vue syntax: `{{ }}` shows values, `:attr` binds attributes, `@event` listens to events, `v-if`/`v-for` control structure and `v-model` keeps form inputs in sync with state. Always give `v-for` items a unique `:key`.

## Template syntax

| Syntax | Meaning |
|---|---|
| `{{ expr }}` | Text interpolation (HTML-escaped) |
| `v-bind:href="url"` / `:href="url"` | Bind an attribute to an expression |
| `v-on:click="fn"` / `@click="fn"` | Listen to an event |
| `v-model="name"` | Two-way binding for form inputs |
| `v-if` / `v-else-if` / `v-else` | Conditionally render (adds/removes from DOM) |
| `v-show` | Toggle visibility with CSS `display` |
| `v-for="item in items" :key="item.id"` | Render a list |
| `v-html="raw"` | Render raw HTML (XSS risk!) |
| `v-slot` / `#name` | Use a named slot |

## Conditionals: `v-if` vs `v-show`

```vue
<p v-if="loggedIn">Welcome back</p>
<p v-else>Please log in</p>

<div v-show="isOpen">Menu</div>
```

| | `v-if` | `v-show` |
|---|---|---|
| How | Creates/destroys elements | Toggles `display: none` |
| Initial cost | Cheap if false | Always renders |
| Toggle cost | Expensive | Cheap |
| Use when | Rarely changes | Toggles often |

## Lists with `v-for`

```vue
<li v-for="(todo, index) in todos" :key="todo.id">
  {{ index + 1 }}. {{ todo.text }}
</li>
```

> **Warning:** Always give `v-for` items a stable, unique `:key` (like an id). Using the index as key causes bugs when items are reordered or removed.

Don't use `v-if` and `v-for` on the same element — filter with a `computed` property instead.

## Event handling

```vue
<button @click="save">Save</button>
<button @click="remove(item.id)">Delete</button>
<form @submit.prevent="submit">...</form>       <!-- .prevent = preventDefault() -->
<input @keyup.enter="search" />                 <!-- key modifier -->
<div @click.self="close">...</div>              <!-- only if clicked directly -->
```

Modifiers: `.prevent`, `.stop`, `.once`, `.self`, `.capture`, key modifiers like `.enter` / `.esc`.

## Forms with `v-model`

```vue
<input v-model="name" />
<input v-model.number="age" type="number" />  <!-- cast to number -->
<input v-model.trim="email" />                 <!-- trim whitespace -->
<input type="checkbox" v-model="agreed" />
<select v-model="colour"><option>red</option></select>
```

`v-model` on an input is shorthand for `:value="name" @input="name = $event.target.value"`.

## Class and style bindings

```vue
<div :class="{ active: isActive, 'text-danger': hasError }"></div>
<div :class="[baseClass, isActive ? 'on' : 'off']"></div>
<div :style="{ color: textColour, fontSize: size + 'px' }"></div>
```

## Quick recap

- `{{ }}` for text (escaped), `:prop` to bind, `@event` to listen, `v-model` for two-way binding.
- `v-if` adds/removes elements; `v-show` toggles CSS `display`.
- `v-for` needs a unique `:key`; don't combine it with `v-if` on the same element.
- `:class` and `:style` accept objects and arrays.
