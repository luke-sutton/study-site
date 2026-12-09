# Flexbox & Grid

> **Remember:** **Flexbox** lays things out in **one dimension** (a row *or* a column). **Grid** lays things out in **two dimensions** (rows *and* columns).

## Flexbox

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

### The two axes

- **Main axis** — the direction of `flex-direction` (horizontal for `row`).
- **Cross axis** — perpendicular to it.

When you switch to `flex-direction: column`, `justify-content` controls **vertical** alignment and `align-items` controls **horizontal**.

### Container properties

| Property | Common values | Controls |
|---|---|---|
| `justify-content` | `flex-start`, `center`, `flex-end`, `space-between`, `space-around`, `space-evenly` | Main-axis distribution |
| `align-items` | `stretch` (default), `center`, `flex-start`, `flex-end`, `baseline` | Cross-axis alignment of items |
| `align-content` | same as justify-content | Spacing between **wrapped lines** |
| `flex-wrap` | `nowrap` (default), `wrap` | Whether items wrap |
| `gap` | `1rem`, `1rem 2rem` | Gutters |

### Item properties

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

### Perfect centring

```css
.center { display: flex; justify-content: center; align-items: center; }
/* or with grid: */
.center { display: grid; place-items: center; }
```

## Grid

```css
.page {
  display: grid;
  grid-template-columns: 250px 1fr;        /* fixed sidebar + flexible content */
  grid-template-rows: auto 1fr auto;       /* header, content, footer */
  gap: 1.5rem;
  min-height: 100vh;
}
```

### The `fr` unit and helpers

```css
grid-template-columns: 1fr 2fr;                    /* 1/3 and 2/3 of free space */
grid-template-columns: repeat(3, 1fr);             /* three equal columns */
grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); /* responsive cards, no media queries */
grid-template-columns: minmax(0, 1fr) 300px;       /* content can shrink below its min-content */
```

| | `auto-fill` | `auto-fit` |
|---|---|---|
| With few items | Keeps empty columns | Collapses empty columns so items stretch |

### Placing items

```css
.hero   { grid-column: 1 / -1; }        /* span every column (line 1 to the last line) */
.wide   { grid-column: span 2; }
.tall   { grid-row: 2 / 4; }
```

Grid **lines** are numbered from 1; negative numbers count from the end.

### Named areas

```css
.layout {
  display: grid;
  grid-template-columns: 220px 1fr;
  grid-template-areas:
    "header header"
    "side   main"
    "footer footer";
}
.layout > header { grid-area: header; }
.layout > aside  { grid-area: side; }
.layout > main   { grid-area: main; }
.layout > footer { grid-area: footer; }

@media (max-width: 700px) {
  .layout { grid-template-columns: 1fr; grid-template-areas: "header" "main" "side" "footer"; }
}
```

### Alignment in grid

- `justify-items` / `align-items` — align items inside their cells (row / column axis).
- `justify-content` / `align-content` — align the whole grid inside the container.
- `place-items: center` — shorthand for both.

### Subgrid

`grid-template-columns: subgrid` lets a nested grid line up with its parent's tracks — great for card titles and footers that line up across cards.

## Which one?

| Use Flexbox for | Use Grid for |
|---|---|
| A row of buttons, nav links, tags | Page layouts |
| Centring one thing | Card grids |
| Content-sized items in a line | Aligning in rows **and** columns |
| Unknown number of items that wrap | Overlapping items (same grid area) |

They work great together: a Grid page layout with Flexbox inside the components.

## Quick recap

- Flex: one axis; `justify-content` (main), `align-items` (cross), `gap`, `flex: grow shrink basis`.
- Grid: rows and columns; `fr`, `repeat`, `minmax`, `auto-fill`, named areas.
- `place-items: center` centres anything in grid.
- Add `min-width: 0` when flex/grid children overflow.
