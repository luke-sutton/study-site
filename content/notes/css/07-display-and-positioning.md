# Display & Positioning

> **Remember:** `display` decides how a box behaves (`block`, `inline`, `flex`, `grid`, `none`). `position` takes it out of the normal flow: `absolute` is relative to the nearest **positioned** ancestor, `fixed` to the viewport, `sticky` sticks while scrolling. `z-index` only works within a stacking context.

## Normal flow

Without any layout CSS, block boxes stack top to bottom and inline boxes flow left to right like words in a sentence. That's **normal flow**. `display` changes how a box takes part in it, and `position` can take a box out of it.

## Display

| `display` | Behaviour |
|---|---|
| `block` | Starts on a new line, fills the width; respects width/height/margins |
| `inline` | Flows in text; **ignores** width/height and vertical margins |
| `inline-block` | Flows in text but respects width/height |
| `flex` / `inline-flex` | Flexbox container (1-D) |
| `grid` / `inline-grid` | Grid container (2-D) |
| `none` | Removed from layout and the accessibility tree |
| `contents` | The box disappears; its children act as if they were its parent's children |

### The gap under an image

An `<img>` is **inline** by default, so it sits on the text **baseline** like a letter. The line keeps a little space below the baseline for descenders (the tails of g, p and y), which shows up as a few pixels of gap under the image.

```css
img {
  display: block;          /* no longer part of a line of text */
  /* or: vertical-align: middle; to keep it inline */
}
```

Many CSS resets include `img { display: block; max-width: 100%; }` for this reason.

### Hiding things

| Technique | Takes up space? | Clickable? | Read by screen readers? |
|---|---|---|---|
| `display: none` | No | No | No |
| `visibility: hidden` | **Yes** | No | No |
| `opacity: 0` | Yes | **Yes** | Yes |
| `.visually-hidden` utility | No | No | **Yes** |

## Positioning

| `position` | Positioned relative to | Stays in normal flow? |
|---|---|---|
| `static` (default) | — `top`/`left` ignored | Yes |
| `relative` | Its own normal position | Yes (original space kept) |
| `absolute` | The nearest **positioned** ancestor (anything not `static`) | No |
| `fixed` | The viewport (stays put when scrolling) | No |
| `sticky` | Acts relative until a scroll threshold, then sticks within its container | Yes |

```css
.card { position: relative; }               /* becomes the anchor */
.card .badge { position: absolute; top: 8px; right: 8px; }

.header { position: sticky; top: 0; }       /* sticky needs a top/bottom value */

.overlay { position: fixed; inset: 0; }     /* inset: 0 = top/right/bottom/left 0 */
```

> **Gotcha:** `position: sticky` won't work if an ancestor has `overflow: hidden` / `auto`, or if you forget `top`.

## z-index and stacking contexts

`z-index` controls stacking order, but only for **positioned** elements (or flex/grid items), and only **within the same stacking context**.

A **stacking context** is created by (among others):

- `position` (relative/absolute) **with** a `z-index` other than `auto`
- `position: fixed` or `sticky`
- `opacity` less than 1
- `transform`, `filter`, `perspective`
- `isolation: isolate`

> **Gotcha:** A child with `z-index: 9999` can't escape its parent's stacking context. If the parent is below something, so is the child.

## Quick recap

- Block stacks, inline flows; inline ignores width/height; `inline-block` doesn't.
- The gap under an image is space for descenders; `display: block` removes it.
- `display: none` removes; `visibility: hidden` keeps the space; `.visually-hidden` keeps it for screen readers.
- `relative` nudges and anchors; `absolute` uses the nearest positioned ancestor; `fixed` the viewport; `sticky` needs `top`.
- `z-index` needs a positioned (or flex/grid) element; `opacity`/`transform` create stacking contexts.
