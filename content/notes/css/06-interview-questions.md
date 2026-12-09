# Interview Questions

> **Remember:** CSS interviews cover **specificity**, the **box model**, **layout (Flexbox/Grid)**, **positioning**, **responsive design** and **performance**.

### How does the cascade decide which rule wins?
Importance and origin first, then cascade layers, then **specificity**, then **source order** (later wins). → [Selectors & the Cascade](/notes/css/selectors-and-cascade)

### How is specificity calculated?
(IDs, classes/attributes/pseudo-classes, elements). Inline styles beat selectors, `!important` beats normal rules. One ID beats any number of classes.

### Explain the box model.
Content → padding → border → margin. With `box-sizing: border-box`, `width` includes padding and border, which is easier to reason about. → [Box Model, Display & Position](/notes/css/box-model-display-position)

### What is margin collapsing?
Adjacent vertical margins between block elements merge into the larger one. It doesn't happen in flex or grid containers.

### `display: none` vs `visibility: hidden` vs `opacity: 0`?
`none` removes the element from layout and the accessibility tree; `visibility: hidden` keeps its space but hides it; `opacity: 0` is invisible but still takes space and can be clicked.

### Explain `position` values.
`static` (default), `relative` (offset from its normal place), `absolute` (relative to the nearest positioned ancestor, out of flow), `fixed` (relative to the viewport), `sticky` (sticks once you scroll past a threshold).

### Why doesn't my `z-index` work?
It only applies to positioned (or flex/grid) elements, and only within the same **stacking context** — properties like `opacity` and `transform` create new ones.

### Flexbox vs Grid?
Flexbox is **one-dimensional** (a row or a column); Grid is **two-dimensional** (rows and columns). Grid for page layouts, Flexbox for components. → [Flexbox & Grid](/notes/css/flexbox-and-grid)

### How do you centre an element?
`display: grid; place-items: center` — or Flexbox with `justify-content: center; align-items: center`.

### `rem` vs `em` vs `px`?
`rem` is relative to the root font size (consistent, respects user settings); `em` is relative to the element's font size (compounds when nested); `px` is fixed. → [Responsive Design & Units](/notes/css/responsive-design-and-units)

### What is mobile-first design?
Base styles target small screens; `min-width` media queries add enhancements for larger screens.

### Media queries vs container queries?
Media queries respond to the **viewport**; container queries respond to the size of a **parent container**, making components reusable anywhere.

### What are CSS custom properties?
Variables (`--brand: #6a4cf5`) used with `var()`. Unlike Sass variables, they exist at **runtime**, cascade, and can be changed with JavaScript — perfect for theming.

### How do you make animations performant?
Animate `transform` and `opacity` (compositor-only); avoid animating layout properties like `width` or `top`; respect `prefers-reduced-motion`. → [Transitions, Animations & Modern CSS](/notes/css/transitions-animations-modern-css)

## Quick recap

- Cascade, specificity, box model, margin collapse.
- Positioning and stacking contexts.
- Flexbox (1-D) vs Grid (2-D); centring; units; mobile-first; container queries.
- Custom properties; animate transform/opacity.
