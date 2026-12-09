# Accessibility & ARIA

> **Remember:** Accessible sites work for **everyone** — keyboard users, screen-reader users, people with low vision, and anyone on a small screen in bright sunlight. Start with **semantic HTML**; add ARIA only to fill gaps.

## Who benefits?

- **Blind / low vision** — screen readers (NVDA, JAWS, VoiceOver), zoom, high contrast.
- **Motor impairments** — keyboard only, switch devices, voice control.
- **Deaf / hard of hearing** — captions and transcripts.
- **Cognitive** — clear language, consistent layout, no time pressure.
- **Situational** — broken arm, bright sun, slow connection, noisy room.

## WCAG and POUR

The **Web Content Accessibility Guidelines** (WCAG 2.2) have levels **A**, **AA** (the usual legal/industry target) and **AAA**. They're organised by four principles:

| Principle | Meaning | Examples |
|---|---|---|
| **Perceivable** | Users can perceive the content | Alt text, captions, contrast, don't rely on colour alone |
| **Operable** | Users can operate the interface | Keyboard access, visible focus, no keyboard traps, enough time |
| **Understandable** | Content and UI are clear | Labels, clear errors, consistent navigation, page language |
| **Robust** | Works with assistive technology | Valid, semantic HTML; correct roles and states |

## Practical checklist

- [ ] `lang` attribute on `<html>`.
- [ ] Meaningful page `<title>`.
- [ ] One `<h1>`, headings in order.
- [ ] Landmarks: `header`, `nav`, `main`, `footer`.
- [ ] `alt` on every `<img>` (empty for decorative).
- [ ] Every form control has a label.
- [ ] Colour contrast at least **4.5:1** for normal text and **3:1** for large text and UI components (AA).
- [ ] Don't rely on colour alone ("fields in red are required").
- [ ] Everything works with the **keyboard** (Tab, Shift+Tab, Enter, Space, arrows, Esc).
- [ ] **Visible focus** indicator — never remove `outline` without a replacement.
- [ ] Captions for video; transcripts for audio.
- [ ] Respect `prefers-reduced-motion`.
- [ ] Touch targets at least 24×24 CSS px (44×44 is better).

## Keyboard & focus

- Natively focusable: links with `href`, buttons, form fields, `<summary>`.
- `tabindex="0"` — make a custom element focusable in normal order.
- `tabindex="-1"` — focusable by script (`el.focus()`) but not by Tab.
- **Avoid positive `tabindex`** (1, 2, 3…) — it breaks the natural order.
- **Skip link** — the first focusable item jumps past the navigation:

```html
<a class="skip-link" href="#main">Skip to main content</a>
...
<main id="main">
```

- **Modals**: move focus into the dialog, trap Tab inside, close on Esc, return focus to the button that opened it. The native `<dialog>` element with `showModal()` handles much of this.

## ARIA

**ARIA** (Accessible Rich Internet Applications) attributes change what assistive technology *announces*. They **don't** add behaviour — you still need the JavaScript and keyboard handling.

### The first rule of ARIA

> **Remember:** If a native HTML element does the job, **use it instead of ARIA**. `<button>` beats `<div role="button" tabindex="0">` plus key handlers.

"No ARIA is better than bad ARIA" — wrong roles actively mislead users.

### Roles, states and properties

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

### Visually hidden text

Text for screen readers only (not `display:none`, which hides it from everyone):

```css
.visually-hidden {
  position: absolute; width: 1px; height: 1px;
  padding: 0; margin: -1px; overflow: hidden;
  clip: rect(0 0 0 0); white-space: nowrap; border: 0;
}
```

## Testing accessibility

1. **Keyboard only** — unplug the mouse and use Tab/Enter/Space/Esc.
2. **Automated tools** — Lighthouse, axe DevTools, WAVE (catch ~30–40% of issues).
3. **Screen reader** — VoiceOver (Mac: Cmd+F5), NVDA (Windows, free).
4. **Zoom to 200–400%** and check nothing breaks or overlaps.
5. Check **contrast** with DevTools or a contrast checker.

## Quick recap

- Semantic HTML first; ARIA fills gaps and adds no behaviour.
- POUR; target WCAG AA; contrast 4.5:1 for text.
- Keyboard: everything reachable, visible focus, no positive tabindex, skip links.
- `aria-label` for icon buttons, `aria-live` for dynamic updates, `aria-hidden` for decoration.
