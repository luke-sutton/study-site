# Grid

> **Remember:** Grid lays things out in **two dimensions**: rows *and* columns. Define tracks with `grid-template-columns` using `fr`, `repeat()` and `minmax()`, place items by line numbers or named areas, and use Flexbox inside the components.

## A grid container

```css
.page {
  display: grid;
  grid-template-columns: 250px 1fr;        /* fixed sidebar + flexible content */
  grid-template-rows: auto 1fr auto;       /* header, content, footer */
  gap: 1.5rem;
  min-height: 100vh;
}
```

## The `fr` unit and helpers

```css
grid-template-columns: 1fr 2fr;                    /* 1/3 and 2/3 of free space */
grid-template-columns: repeat(3, 1fr);             /* three equal columns */
grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); /* responsive cards, no media queries */
grid-template-columns: minmax(0, 1fr) 300px;       /* content can shrink below its min-content */
```

| | `auto-fill` | `auto-fit` |
|---|---|---|
| With few items | Keeps empty columns | Collapses empty columns so items stretch |

## Placing items

```css
.hero   { grid-column: 1 / -1; }        /* span every column (line 1 to the last line) */
.wide   { grid-column: span 2; }
.tall   { grid-row: 2 / 4; }
```

Grid **lines** are numbered from 1; negative numbers count from the end.

## Named areas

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

## Alignment in grid

- `justify-items` / `align-items` — align items inside their cells (row / column axis).
- `justify-content` / `align-content` — align the whole grid inside the container.
- `place-items: center` — shorthand for both.

## Subgrid

`grid-template-columns: subgrid` lets a nested grid line up with its parent's tracks — great for card titles and footers that line up across cards.

## Flexbox or Grid?

| Use Flexbox for | Use Grid for |
|---|---|
| A row of buttons, nav links, tags | Page layouts |
| Centring one thing | Card grids |
| Content-sized items in a line | Aligning in rows **and** columns |
| Unknown number of items that wrap | Overlapping items (same grid area) |

They work great together: a Grid page layout with Flexbox inside the components.

## Quick recap

- Rows and columns; `fr`, `repeat`, `minmax`, `auto-fill`/`auto-fit` for responsive cards.
- Place with `grid-column: 1 / -1`, `span 2`, or named `grid-template-areas`.
- `place-items: center` centres anything.
- Grid for page layout and card grids; Flexbox for rows of things.
