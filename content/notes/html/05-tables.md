# Tables

> **Remember:** Tables are for **tabular data** (rows and columns of related values), never for page layout. Give them a `<caption>`, use `<th>` with `scope` for headers, and group rows with `<thead>`, `<tbody>` and `<tfoot>`.

## A complete table

```html
<table>
  <caption>Quarterly sales</caption>
  <thead>
    <tr>
      <th scope="col">Region</th>
      <th scope="col">Q1</th>
      <th scope="col">Q2</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">North</th>
      <td>£12k</td>
      <td>£15k</td>
    </tr>
    <tr>
      <th scope="row">South</th>
      <td colspan="2">No data</td>
    </tr>
  </tbody>
  <tfoot>...</tfoot>
</table>
```

- `<th>` for headers, `<td>` for data. `scope="col"` / `scope="row"` tell screen readers what each header labels.
- `<caption>` is the table's title.
- `colspan` / `rowspan` merge cells.
- **Never use tables for layout** — use CSS Grid/Flexbox.

## Making tables work on small screens

Wide tables don't fit on phones. Wrap the table in a scrolling container rather than squashing it:

```html
<div class="table-scroll" tabindex="0" role="region" aria-label="Quarterly sales">
  <table>…</table>
</div>
```

```css
.table-scroll { overflow-x: auto; }
```

`tabindex="0"` lets keyboard users scroll it, and the label tells screen-reader users what the region is.

## Quick recap

- Tables for data only; layout belongs to CSS Grid and Flexbox.
- `<caption>` titles the table; `<th scope="col|row">` labels headers.
- `<thead>`, `<tbody>`, `<tfoot>` group rows; `colspan`/`rowspan` merge cells.
- Wrap wide tables in a horizontally scrolling region.
