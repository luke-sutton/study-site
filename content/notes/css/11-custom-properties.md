# Custom Properties

> **Remember:** Custom properties (`--brand: #6a4cf5;`, used with `var(--brand)`) are CSS variables that **cascade, inherit and can change at runtime**. Define design tokens on `:root` and override them for themes such as dark mode.

## Defining and using them

```css
:root {
  --brand: #6a4cf5;
  --space: 1rem;
  --radius: 10px;
}
[data-theme="dark"] {
  --brand: #8b6dff;
}
.btn {
  background: var(--brand);
  padding: var(--space) calc(var(--space) * 2);
  border-radius: var(--radius, 6px);   /* fallback value */
}
```

- They **cascade and inherit** like normal properties, so you can override them per component or theme.
- They can be changed at runtime with JavaScript: `el.style.setProperty('--brand', 'red')`.
- This study site's light/dark mode is just a different set of variables.

| | Sass variables (`$brand`) | CSS custom properties (`--brand`) |
|---|---|---|
| Exist at | Build time only | Runtime, in the browser |
| Can change per element / theme | No | Yes |
| Can be changed by JS | No | Yes |

## Dark mode

```css
:root {
  --bg: #ffffff;
  --text: #1a1a1a;
  color-scheme: light dark;              /* form controls and scrollbars follow */
}
@media (prefers-color-scheme: dark) {
  :root { --bg: #0f1117; --text: #e8e8e8; }
}
[data-theme="dark"] { --bg: #0f1117; --text: #e8e8e8; }   /* manual toggle wins */

body { background: var(--bg); color: var(--text); }
```

A toggle button sets `document.documentElement.dataset.theme = 'dark'` and saves the choice in `localStorage`.

## Design tokens

Keep a small set of named values and use them everywhere:

```css
:root {
  --space-1: 0.25rem; --space-2: 0.5rem; --space-3: 1rem; --space-4: 2rem;
  --font-size-sm: 0.875rem; --font-size-lg: 1.25rem;
  --radius: 10px;
  --shadow: 0 2px 8px rgb(0 0 0 / 0.15);
}
```

Consistent spacing and colours come for free, and a redesign means changing a few values.

## Quick recap

- `--name: value` to define, `var(--name, fallback)` to use.
- They cascade and inherit, so override them per component or theme.
- Change them from JavaScript with `style.setProperty`.
- Dark mode = a different set of values (`prefers-color-scheme` or `[data-theme]`).
