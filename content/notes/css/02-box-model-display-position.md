# Box Model, Display & Positioning

> **Remember:** Every element is a box: **content → padding → border → margin**. Set `box-sizing: border-box` so `width` includes padding and border.

## The box model

```text
┌──────────── margin ────────────┐
│ ┌────────── border ──────────┐ │
│ │ ┌──────── padding ───────┐ │ │
│ │ │        content         │ │ │
│ │ └────────────────────────┘ │ │
│ └────────────────────────────┘ │
└────────────────────────────────┘
```

| Part | Notes |
|---|---|
| Content | Sized by `width` / `height` |
| Padding | Space inside the border; takes the background colour |
| Border | The edge |
| Margin | Space outside, always transparent; can be negative |

```css
*, *::before, *::after { box-sizing: border-box; }
```

| `box-sizing` | `width: 200px; padding: 20px; border: 1px` renders as |
|---|---|
| `content-box` (default) | 242px wide |
| `border-box` | 200px wide (content shrinks to 158px) |

### Shorthands

```css
margin: 10px;                /* all sides */
margin: 10px 20px;           /* vertical | horizontal */
margin: 10px 20px 30px 40px; /* top | right | bottom | left (clockwise) */
margin-inline: auto;         /* logical: left + right in left-to-right languages */
padding-block: 1rem;         /* logical: top + bottom */
```

`margin: 0 auto` (or `margin-inline: auto`) centres a block with a set width.

### Margin collapsing

Vertical margins between adjacent **block** elements collapse into the larger of the two (20px + 30px = 30px gap). They don't collapse inside **flex** or **grid** containers, or with padding/borders in between.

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

## Overflow

```css
.box { overflow: hidden; }    /* clip */
.box { overflow: auto; }      /* scrollbars only when needed */
.box { overflow-x: auto; }    /* horizontal scroll, e.g. wide tables */
.text { text-overflow: ellipsis; white-space: nowrap; overflow: hidden; } /* "Long text…" */
```

## Sizing

```css
img { max-width: 100%; height: auto; }     /* responsive images */
.card { min-height: 200px; max-width: 60ch; }
.square { aspect-ratio: 1; }
.fit { width: fit-content; }
```

## Quick recap

- Content, padding, border, margin; use `border-box`.
- Vertical margins collapse between blocks (not in flex/grid).
- Inline ignores width/height; use inline-block, flex or grid.
- `absolute` is relative to the nearest positioned ancestor.
- `z-index` only works within a stacking context; `opacity`/`transform` create new ones.
