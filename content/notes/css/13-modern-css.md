# Modern CSS

> **Remember:** Modern CSS has native **nesting**, the **`:has()`** parent selector, **logical properties** that work in any writing direction, and many small helpers (`aspect-ratio`, `accent-color`, `text-wrap`). Check support on caniuse.com or MDN and use `@supports` when needed.

## Nesting (native)

```css
.card {
  padding: 1rem;
  & h2 { margin: 0; }
  &:hover { border-color: var(--brand); }
  .dark & { background: #111; }
  @media (min-width: 600px) { padding: 2rem; }
}
```

## `:has()` — the parent selector

```css
.card:has(img) { padding-top: 0; }                 /* cards that contain an image */
form:has(input:invalid) button { opacity: 0.5; }   /* style the button if any input is invalid */
label:has(+ input:focus) { color: var(--brand); }
```

## Logical properties

Work with any writing direction (left-to-right, right-to-left, vertical):

| Physical | Logical |
|---|---|
| `margin-left` / `margin-right` | `margin-inline-start` / `margin-inline-end` |
| `margin-top` / `margin-bottom` | `margin-block-start` / `margin-block-end` |
| `width` / `height` | `inline-size` / `block-size` |
| `left/right/top/bottom: 0` | `inset: 0` |

## Others worth knowing

- `aspect-ratio: 16 / 9`
- `accent-color: var(--brand)` — tint checkboxes, radios and range sliders.
- `scroll-behavior: smooth`, `scroll-snap-type`, `scroll-margin-top` (for sticky headers).
- `text-wrap: balance` (headings) / `pretty` (paragraphs).
- `@supports (display: grid) { }` — feature detection.
- View Transitions API — animated page/state transitions.

## Quick recap

- Native nesting with `&`; `:has()` styles parents based on their contents.
- Logical properties (`margin-inline`, `inset`) work in any writing direction.
- `aspect-ratio`, `accent-color`, `text-wrap: balance`, scroll snapping, `@supports`.
