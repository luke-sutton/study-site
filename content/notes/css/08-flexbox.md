# Flexbox

> **Remember:** Flexbox lays items out in **one dimension**: a row *or* a column. `justify-content` aligns along the **main axis**, `align-items` along the **cross axis**, `gap` spaces items, and `flex: grow shrink basis` decides how items share space.

## A flex container

```css
.toolbar {
  display: flex;
  flex-direction: row;            /* row | row-reverse | column | column-reverse */
  justify-content: space-between; /* MAIN axis */
  align-items: center;            /* CROSS axis */
  flex-wrap: wrap;                /* allow wrapping onto new lines */
  gap: 1rem;                      /* space between items */
}
```

## The two axes

- **Main axis** — the direction of `flex-direction` (horizontal for `row`).
- **Cross axis** — perpendicular to it.

When you switch to `flex-direction: column`, `justify-content` controls **vertical** alignment and `align-items` controls **horizontal**.

## Container properties

| Property | Common values | Controls |
|---|---|---|
| `justify-content` | `flex-start`, `center`, `flex-end`, `space-between`, `space-around`, `space-evenly` | Main-axis distribution |
| `align-items` | `stretch` (default), `center`, `flex-start`, `flex-end`, `baseline` | Cross-axis alignment of items |
| `align-content` | same as justify-content | Spacing between **wrapped lines** |
| `flex-wrap` | `nowrap` (default), `wrap` | Whether items wrap |
| `gap` | `1rem`, `1rem 2rem` | Gutters |

## Item properties

```css
.item { flex: 1; }               /* grow to fill space equally */
.sidebar { flex: 0 0 250px; }    /* don't grow, don't shrink, start at 250px */
.push-right { margin-left: auto; } /* push this and following items to the right */
.special { align-self: flex-end; order: -1; }
```

`flex` is shorthand for **`flex-grow flex-shrink flex-basis`**:

| Shorthand | Means |
|---|---|
| `flex: 1` | `1 1 0%` — grow and share space equally |
| `flex: auto` | `1 1 auto` — grow, starting from content size |
| `flex: none` | `0 0 auto` — fixed at content size |
| `flex: 0 0 200px` | Exactly 200px |

> **Gotcha:** Flex items have `min-width: auto`, so long words or wide children can overflow. Add `min-width: 0` to the item to let it shrink.

### Changing the order

`order` moves an item visually: items are laid out from the lowest `order` to the highest (the default is `0`, so `order: -1` moves an item to the front).

```css
.featured { order: -1; }   /* shown first */
```

It changes **only what you see**. The DOM order stays the same, and that's the order the **Tab key** and **screen readers** follow. If the visual order and the DOM order differ, keyboard focus jumps around the page and screen-reader users hear the content in a different order from sighted users. Grid placement (`grid-row`, `grid-area`) has the same risk.

> **Warning:** Use `order` for small visual tweaks only. If the order matters, change it in the HTML.

## Perfect centring

```css
.center { display: flex; justify-content: center; align-items: center; }
/* or with grid: */
.center { display: grid; place-items: center; }
```

## Common patterns

```css
/* Nav bar: logo left, links right */
.nav { display: flex; align-items: center; gap: 1rem; }
.nav .logo { margin-right: auto; }

/* Stack with consistent spacing */
.stack { display: flex; flex-direction: column; gap: 0.75rem; }

/* Tags that wrap onto new lines */
.tags { display: flex; flex-wrap: wrap; gap: 0.5rem; }
```

## Quick recap

- One axis; `flex-direction` sets the main axis.
- `justify-content` (main), `align-items` (cross), `gap`, `flex-wrap`.
- `flex: 1` shares space; `flex: 0 0 250px` fixes a size; `margin-left: auto` pushes right.
- `min-width: 0` stops long content overflowing.
- `order` changes visual order only; focus and screen readers follow the DOM.
