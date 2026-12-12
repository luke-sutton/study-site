# Colours & Typography

> **Remember:** Write colours as hex, `rgb()`, `hsl()` or `oklch()`. Use a font stack with fallbacks, `rem` font sizes, and a unitless `line-height` around 1.5. Keep lines to about 65 characters, and check text contrast.

## Colour

```css
color: #6a4cf5;                 /* hex */
color: rgb(106 76 245 / 0.8);   /* modern space-separated syntax with alpha */
color: hsl(250 89% 63%);        /* hue, saturation, lightness — easy to tweak */
color: oklch(60% 0.2 285);      /* perceptually uniform: equal lightness looks equal */
background: color-mix(in srgb, var(--brand) 20%, transparent);
color: currentColor;            /* the element's text colour, e.g. for SVG icons */
```

### Backgrounds

```css
.hero {
  background-color: #0f1117;
  background-image: linear-gradient(135deg, #6a4cf5, #2bb3c0);
  background-image: url('/img/hero.jpg');
  background-size: cover;        /* fill, cropping if needed */
  background-position: center;
}
```

> **Tip:** Check contrast with DevTools (it shows the ratio in the colour picker). WCAG AA needs **4.5:1** for normal text.

## Text properties

| Property | Example | Does |
|---|---|---|
| `font-family` | `system-ui, sans-serif` | Typeface, with fallbacks |
| `font-size` | `1.125rem` | Size |
| `font-weight` | `400`, `700`, `bold` | Thickness |
| `font-style` | `italic` | Italic |
| `line-height` | `1.6` | Space between lines |
| `text-align` | `left`, `center`, `right` | Alignment |
| `text-decoration` | `none`, `underline` | Underlines (e.g. links) |
| `text-transform` | `uppercase` | Change case for display |
| `letter-spacing` | `0.05em` | Space between letters |
| `color` | `#222` | Text colour |

## Fonts

```css
body {
  font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;  /* font stack with fallbacks */
  font-size: 1rem;
  line-height: 1.6;          /* unitless: scales with font size */
}
@font-face {
  font-family: 'Inter';
  src: url('/fonts/inter.woff2') format('woff2');
  font-display: swap;        /* show fallback text while the font loads */
}
```

- **Web fonts** (`@font-face` or a service like Google Fonts) look consistent but cost a download. `woff2` is the format to use.
- `system-ui` uses the operating system's font: zero download, looks native.
- Readable line length: `max-width: 65ch` on paragraphs.

## Quick recap

- Hex, `rgb()`, `hsl()`, `oklch()`; `/ alpha` for transparency; `currentColor`.
- Gradients and images with `background-*`; check contrast (4.5:1).
- Font stack with fallbacks; `rem` sizes; unitless `line-height`.
- `@font-face` with `woff2` and `font-display: swap`.
