# Transitions, Animations, Transforms & Modern CSS

> **Remember:** Animate **`transform`** and **`opacity`** — they can be handled by the GPU compositor. Animating `width`, `height`, `top` or `left` forces layout on every frame.

## Transforms

```css
.card:hover { transform: translateY(-4px) scale(1.02); }
.icon { transform: rotate(45deg); }
.flip { transform: scaleX(-1); }
.centre { position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); }
```

Transforms don't affect layout — surrounding elements don't move.

## Transitions

Smoothly animate between two states:

```css
.btn {
  background: var(--brand);
  transition: background-color 150ms ease, transform 150ms ease;
}
.btn:hover { background: var(--brand-strong); transform: translateY(-1px); }
```

`transition: property duration timing-function delay`

Timing functions: `ease` (default), `linear`, `ease-in`, `ease-out`, `ease-in-out`, `cubic-bezier(...)`, `steps(n)`.

> **Tip:** Avoid `transition: all` — it can animate things you didn't intend and costs performance.

## Keyframe animations

For animations with several steps or that run on their own:

```css
@keyframes pulse {
  0%   { transform: scale(1); opacity: 1; }
  50%  { transform: scale(1.1); opacity: 0.7; }
  100% { transform: scale(1); opacity: 1; }
}

.badge {
  animation: pulse 1.5s ease-in-out infinite;
  /* name | duration | timing | iteration-count; also: delay, direction, fill-mode */
}
```

| | Transition | Animation |
|---|---|---|
| Trigger | A state change (hover, class toggle) | Runs on its own (or when applied) |
| Steps | Start → end | Any number of keyframes |
| Loops | No | Yes (`infinite`) |

`animation-fill-mode: forwards` keeps the final keyframe's styles after it ends.

### Respect reduced motion

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
}
```

## How browsers render (and why it matters)

**Style → Layout → Paint → Composite**

| Changing… | Triggers |
|---|---|
| `width`, `height`, `margin`, `top`, `font-size` | Layout + paint + composite (expensive) |
| `color`, `background`, `box-shadow` | Paint + composite |
| `transform`, `opacity` | Composite only (cheap) |

`will-change: transform` hints that an element will animate (use sparingly — it uses memory).

## Modern CSS features

### Nesting (native)

```css
.card {
  padding: 1rem;
  & h2 { margin: 0; }
  &:hover { border-color: var(--brand); }
  .dark & { background: #111; }
  @media (min-width: 600px) { padding: 2rem; }
}
```

### `:has()` — the parent selector

```css
.card:has(img) { padding-top: 0; }                 /* cards that contain an image */
form:has(input:invalid) button { opacity: 0.5; }   /* style the button if any input is invalid */
label:has(+ input:focus) { color: var(--brand); }
```

### Logical properties

Work with any writing direction (left-to-right, right-to-left, vertical):

| Physical | Logical |
|---|---|
| `margin-left` / `margin-right` | `margin-inline-start` / `margin-inline-end` |
| `margin-top` / `margin-bottom` | `margin-block-start` / `margin-block-end` |
| `width` / `height` | `inline-size` / `block-size` |
| `left/right/top/bottom: 0` | `inset: 0` |

### Others worth knowing

- `aspect-ratio: 16 / 9`
- `accent-color: var(--brand)` — tint checkboxes, radios and range sliders.
- `scroll-behavior: smooth`, `scroll-snap-type`, `scroll-margin-top` (for sticky headers).
- `text-wrap: balance` (headings) / `pretty` (paragraphs).
- `@supports (display: grid) { }` — feature detection.
- View Transitions API — animated page/state transitions.

## Architecture & tooling

| Approach | Idea |
|---|---|
| **BEM** | Naming convention: `.card`, `.card__title`, `.card--featured` |
| **Utility-first** (Tailwind) | Small single-purpose classes in the HTML: `class="p-4 flex gap-2"` |
| **CSS Modules / scoped CSS** | Class names automatically made unique per component (Vue `<style scoped>`) |
| **Preprocessors** (Sass) | Variables, mixins, nesting, compiled to CSS |
| **PostCSS** | Plugins that transform CSS (autoprefixer adds vendor prefixes) |

## Quick recap

- Animate `transform` and `opacity`; avoid animating layout properties.
- Transitions for state changes; `@keyframes` for multi-step or looping animations.
- Respect `prefers-reduced-motion`.
- Native nesting, `:has()`, logical properties, `aspect-ratio`.
- BEM, utilities or scoped CSS keep large codebases manageable.
