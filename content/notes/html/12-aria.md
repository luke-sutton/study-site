# ARIA

> **Remember:** ARIA attributes change what assistive technology **announces**: roles, states and labels. They add **no behaviour**. If a native element does the job, use it instead: no ARIA is better than bad ARIA.

**ARIA** (Accessible Rich Internet Applications) is a set of `role` and `aria-*` attributes for when HTML alone can't describe a custom widget.

## The first rule of ARIA

> **Tip:** If a native HTML element does the job, **use it instead of ARIA**. `<button>` beats `<div role="button" tabindex="0">` plus key handlers.

"No ARIA is better than bad ARIA" — wrong roles actively mislead users.

## Roles, states and properties

```html
<!-- Roles: what something is -->
<div role="alert">Payment failed</div>
<ul role="tablist">...</ul>

<!-- States: current condition (update with JS) -->
<button aria-expanded="false" aria-controls="menu">Menu</button>
<button aria-pressed="true">Bold</button>
<input aria-invalid="true" />
<li aria-selected="true" role="option">Red</li>

<!-- Properties: relationships and labels -->
<button aria-label="Close dialog">×</button>
<section aria-labelledby="pricing-heading"><h2 id="pricing-heading">Pricing</h2></section>
<input aria-describedby="pw-hint" /> <p id="pw-hint">8+ characters</p>
<span aria-hidden="true">★★★★☆</span><span class="visually-hidden">4 out of 5 stars</span>
```

| Attribute | Use |
|---|---|
| `aria-label` | Gives a name when there's no visible text (icon buttons) |
| `aria-labelledby` | Name comes from another element's text |
| `aria-describedby` | Extra description (hints, errors) |
| `aria-hidden="true"` | Hide decorative content from assistive tech (never on focusable elements) |
| `aria-expanded` | Whether a controlled section is open |
| `aria-current="page"` | The current item in navigation |
| `aria-live="polite"` / `"assertive"` | Announce dynamic changes (search result counts, toasts) |

## Visually hidden text

Text for screen readers only (not `display:none`, which hides it from everyone):

```css
.visually-hidden {
  position: absolute; width: 1px; height: 1px;
  padding: 0; margin: -1px; overflow: hidden;
  clip: rect(0 0 0 0); white-space: nowrap; border: 0;
}
```

## Visually hidden text

Text for screen readers only (not `display:none`, which hides it from everyone):

```css
.visually-hidden {
  position: absolute; width: 1px; height: 1px;
  padding: 0; margin: -1px; overflow: hidden;
  clip: rect(0 0 0 0); white-space: nowrap; border: 0;
}
```

## Quick recap

- First rule: native HTML before ARIA; ARIA adds no keyboard or click behaviour.
- Roles say what it is; states (`aria-expanded`, `aria-pressed`) change with JS; properties label and describe.
- `aria-label` for icon buttons, `aria-describedby` for hints and errors, `aria-live` for updates.
- `aria-hidden` hides decoration (never on focusable elements); `.visually-hidden` for screen-reader-only text.
