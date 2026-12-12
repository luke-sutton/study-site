# Responsive Design

> **Remember:** Design **mobile-first**: write base styles for small screens, then use `min-width` media queries to enhance for bigger ones. Put breakpoints where your content breaks. Use **container queries** for components that live in different-sized spaces.

## The viewport meta tag

Responsive CSS only works if the page has this in its `<head>`:

```html
<meta name="viewport" content="width=device-width, initial-scale=1" />
```

Without it, phones pretend to be 980px wide and shrink the whole page.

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

## Responsive images & media

```css
img, video { max-width: 100%; height: auto; display: block; }
.thumb { aspect-ratio: 16 / 9; object-fit: cover; }   /* crop to fill without distortion */
```

## Testing

Use DevTools' **device toolbar** (Ctrl+Shift+M / Cmd+Shift+M) to try different widths, and check at least 320px, 390px, tablet and desktop. Also try zooming to 200%.

## Quick recap

- Viewport meta tag first; mobile-first with `min-width` queries.
- Breakpoints where content breaks; `prefers-color-scheme`, `prefers-reduced-motion`, `hover`.
- Container queries let components respond to their own space.
- `max-width: 100%` and `object-fit: cover` for media.
