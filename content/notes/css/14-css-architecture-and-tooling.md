# CSS Architecture & Tooling

> **Remember:** In a big codebase the hard part is keeping CSS **predictable**. Pick a strategy (BEM naming, utility classes or component-scoped styles), keep specificity low, and let tools (PostCSS, Sass, linters) handle the repetitive work.

## Approaches

| Approach | Idea |
|---|---|
| **BEM** | Naming convention: `.card`, `.card__title`, `.card--featured` |
| **Utility-first** (Tailwind) | Small single-purpose classes in the HTML: `class="p-4 flex gap-2"` |
| **CSS Modules / scoped CSS** | Class names automatically made unique per component (Vue `<style scoped>`) |
| **Preprocessors** (Sass) | Variables, mixins, nesting, compiled to CSS |
| **PostCSS** | Plugins that transform CSS (autoprefixer adds vendor prefixes) |

## BEM in practice

```html
<article class="card card--featured">
  <h2 class="card__title">Trail Runner 2</h2>
  <button class="card__button">Add to basket</button>
</article>
```

- **Block** (`card`): a standalone component.
- **Element** (`card__title`): a part of the block.
- **Modifier** (`card--featured`): a variation.

Every selector is a single class, so specificity stays flat.

## Utility-first in practice

```html
<article class="rounded-lg border p-4 flex flex-col gap-2">
  <h2 class="text-lg font-bold">Trail Runner 2</h2>
</article>
```

Fast to build with and no naming, but long class lists in the HTML. Components (Vue, React) keep the repetition in one place.

## Scoped styles in components

```vue
<style scoped>
.title { color: var(--brand); }   /* only affects this component's elements */
</style>
```

See [Components](/notes/vue/components) in the Vue notes.

## Habits that keep CSS healthy

- One way of naming things, used everywhere.
- Design tokens in custom properties instead of magic numbers.
- Low, flat specificity; no ids; `!important` only for utilities.
- Delete unused CSS (component-scoped styles make this easy).
- Lint with **Stylelint**; format with Prettier.

## Quick recap

- BEM (`block__element--modifier`), utility-first (Tailwind) or scoped component styles.
- Sass adds build-time features; PostCSS plugins (autoprefixer) transform CSS.
- Tokens, flat specificity and linting keep large stylesheets manageable.
