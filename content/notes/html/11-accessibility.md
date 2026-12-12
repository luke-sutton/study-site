# Accessibility

> **Remember:** Accessible sites work for **everyone**: keyboard users, screen-reader users, people with low vision, and anyone on a small screen in bright sunlight. Start with **semantic HTML**, keep everything keyboard-usable with visible focus, and test with real tools.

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

## Testing accessibility

1. **Keyboard only** — unplug the mouse and use Tab/Enter/Space/Esc.
2. **Automated tools** — Lighthouse, axe DevTools, WAVE (catch ~30–40% of issues).
3. **Screen reader** — VoiceOver (Mac: Cmd+F5), NVDA (Windows, free).
4. **Zoom to 200–400%** and check nothing breaks or overlaps.
5. Check **contrast** with DevTools or a contrast checker.

## Quick recap

- Accessibility helps permanent, temporary and situational needs.
- POUR; target WCAG 2.2 AA; contrast 4.5:1 for text.
- Keyboard: everything reachable, visible focus, no positive `tabindex`, skip links.
- Modals: focus in, trap Tab, Esc closes, return focus (`<dialog>` helps).
- Test with keyboard, axe/Lighthouse, a screen reader and 200% zoom.
