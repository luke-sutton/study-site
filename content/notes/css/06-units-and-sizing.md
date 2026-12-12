# Units & Sizing

> **Remember:** Use **relative units** so designs scale: `rem` for font sizes and spacing, `%` and `fr` for widths, `ch` for line length, `dvh` for full-height sections on mobile. `clamp()`, `min()` and `max()` make sizes fluid without media queries.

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

## Fluid sizing with `clamp()`

```css
h1 { font-size: clamp(1.75rem, 1rem + 3vw, 3rem); }   /* min, preferred, max */
.section { padding-block: clamp(2rem, 6vw, 6rem); }
.container { width: min(100% - 2rem, 1100px); margin-inline: auto; }
```

`min()`, `max()` and `clamp()` often replace several media queries.

## Calculations with `calc()`

```css
.sidebar-layout { width: calc(100% - 250px); }
.gap { margin-top: calc(var(--space) * 2); }   /* spaces around + and - are required */
```

## Quick recap

- `rem` for type and spacing (respects user font settings); `em` compounds.
- `%` relative to the parent; `vw`/`vh`/`dvh` to the viewport; `ch` for line length.
- `clamp(min, preferred, max)` for fluid type and spacing; `min()` for capped widths.
- `calc()` mixes units.
