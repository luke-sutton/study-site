# Transitions & Animations

> **Remember:** Animate **`transform`** and **`opacity`**: they can be handled by the GPU compositor. Animating `width`, `height`, `top` or `left` forces layout on every frame. Use transitions for state changes, `@keyframes` for multi-step animations, and respect `prefers-reduced-motion`.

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

## Quick recap

- `transform` moves, scales and rotates without affecting layout.
- `transition: property duration timing` for state changes; avoid `transition: all`.
- `@keyframes` + `animation` for multi-step or looping animations.
- Animate `transform`/`opacity`; respect `prefers-reduced-motion`.
