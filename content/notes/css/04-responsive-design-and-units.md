# Responsive Design, Units & Colour

> **Remember:** Design **mobile-first**: write base styles for small screens, then use `min-width` media queries to enhance for bigger ones. Use **relative units** so things scale.

## Units

| Unit | Relative to | Good for |
|---|---|---|
| `px` | Fixed CSS pixel | Borders, small details |
| `rem` | The **root** (`html`) font size (usually 16px) | Font sizes, spacing — consistent and respects user settings |
| `em` | The element's own font size | Padding that scales with a button's text |
| `%` | The parent | Widths |
| `vw` / `vh` | 1% of viewport width / height | Full-screen sections |
| `dvh` / `svh` / `lvh` | Dynamic / small / large viewport height | Mobile, where browser toolbars appear and disappear |
| `ch` | Width of the "0" character | Readable line length: `max-width: 65ch` |
| `fr` | Share of free space in grid | Grid tracks |
| `cqi` | 1% of the container's inline size | Container queries |

> **Tip:** Use `rem` for font sizes, not `px`. If a user sets a larger default font in their browser, `rem` scales with it; `px` doesn't.

> **Gotcha:** `em` compounds: a `1.2em` list inside a `1.2em` list is 1.44× the size.

## Media queries

```css
/* Mobile-first */
.grid { display: grid; grid-template-columns: 1fr; gap: 1rem; }

@media (min-width: 640px)  { .grid { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 1024px) { .grid { grid-template-columns: repeat(3, 1fr); } }

/* Range syntax */
@media (400px <= width <= 800px) { }

/* User preferences */
@media (prefers-color-scheme: dark) { }
@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }
@media (hover: hover) and (pointer: fine) { /* mouse users */ }
@media print { nav { display: none; } }
```

Choose **breakpoints where your content breaks**, not for specific devices.

## Container queries

Style a component based on the size of **its container**, not the viewport — so the same card works in a sidebar and in the main column:

```css
.card-wrapper { container-type: inline-size; container-name: card; }

.card { display: grid; gap: 0.5rem; }
@container card (min-width: 400px) {
  .card { grid-template-columns: 150px 1fr; }
}
```

## Fluid sizing with `clamp()`

```css
h1 { font-size: clamp(1.75rem, 1rem + 3vw, 3rem); }   /* min, preferred, max */
.section { padding-block: clamp(2rem, 6vw, 6rem); }
.container { width: min(100% - 2rem, 1100px); margin-inline: auto; }
```

`min()`, `max()` and `clamp()` often replace several media queries.

## Responsive images & media

```css
img, video { max-width: 100%; height: auto; display: block; }
.thumb { aspect-ratio: 16 / 9; object-fit: cover; }   /* crop to fill without distortion */
```

## Colour

```css
color: #6a4cf5;                 /* hex */
color: rgb(106 76 245 / 0.8);   /* modern space-separated syntax with alpha */
color: hsl(250 89% 63%);        /* hue, saturation, lightness — easy to tweak */
color: oklch(60% 0.2 285);      /* perceptually uniform: equal lightness looks equal */
background: color-mix(in srgb, var(--brand) 20%, transparent);
color: currentColor;            /* the element's text colour, e.g. for SVG icons */
```

## Custom properties (CSS variables)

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

## Typography essentials

```css
body {
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;  /* font stack with fallbacks */
  font-size: 1rem;
  line-height: 1.6;          /* unitless: scales with font size */
}
@font-face {
  font-family: 'Inter';
  src: url('/fonts/inter.woff2') format('woff2');
  font-display: swap;        /* show fallback text while the font loads */
}
```

## Quick recap

- Mobile-first with `min-width` queries; breakpoints where content breaks.
- `rem` for type and spacing; `ch` for line length; `dvh` on mobile.
- Container queries for reusable components.
- `clamp()` / `min()` for fluid sizing.
- Custom properties for theming; they work at runtime, unlike Sass variables.
