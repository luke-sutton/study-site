# The Box Model

> **Remember:** Every element is a box: **content → padding → border → margin**. Set `box-sizing: border-box` so `width` includes padding and border.

## The four layers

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

## Shorthands

```css
margin: 10px;                /* all sides */
margin: 10px 20px;           /* vertical | horizontal */
margin: 10px 20px 30px 40px; /* top | right | bottom | left (clockwise) */
margin-inline: auto;         /* logical: left + right in left-to-right languages */
padding-block: 1rem;         /* logical: top + bottom */
```

`margin: 0 auto` (or `margin-inline: auto`) centres a block with a set width.

## Margin collapsing

Vertical margins between adjacent **block** elements collapse into the larger of the two (20px + 30px = 30px gap). They don't collapse inside **flex** or **grid** containers, or with padding/borders in between.

## Sizing

```css
img { max-width: 100%; height: auto; }     /* responsive images */
.card { min-height: 200px; max-width: 60ch; }
.square { aspect-ratio: 1; }
.fit { width: fit-content; }
```

## Overflow

```css
.box { overflow: hidden; }    /* clip */
.box { overflow: auto; }      /* scrollbars only when needed */
.box { overflow-x: auto; }    /* horizontal scroll, e.g. wide tables */
.text { text-overflow: ellipsis; white-space: nowrap; overflow: hidden; } /* "Long text…" */
```

## Borders and rounded corners

```css
.card {
  border: 1px solid #ddd;           /* width | style | colour */
  border-radius: 12px;              /* rounded corners; 50% makes a circle */
  outline: 2px solid transparent;   /* outlines don't take up space */
  box-shadow: 0 2px 8px rgb(0 0 0 / 0.15);   /* x | y | blur | colour */
}
```

## Quick recap

- Content, padding, border, margin; use `border-box` everywhere.
- Shorthands go clockwise: top, right, bottom, left; logical `margin-inline`/`padding-block`.
- `margin-inline: auto` centres a block with a width.
- Vertical margins collapse between blocks (not in flex/grid).
- `max-width: 100%` for images; `aspect-ratio`; `overflow` to clip or scroll.
