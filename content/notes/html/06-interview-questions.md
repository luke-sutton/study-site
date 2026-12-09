# Interview Questions

> **Remember:** HTML questions are mostly about **semantics**, **accessibility**, **forms** and **how the page loads**.

### What is semantic HTML and why does it matter?
Using elements that describe their meaning (`<nav>`, `<main>`, `<article>`, `<button>`) instead of generic `<div>`s. It gives accessibility, SEO and keyboard support for free. → [Structure & Semantics](/notes/html/structure-and-semantics)

### What does `<!DOCTYPE html>` do?
Puts the browser in **standards mode** rather than quirks mode.

### `<section>` vs `<article>` vs `<div>`?
`<article>` is self-contained content that makes sense alone; `<section>` is a themed group with a heading; `<div>` has no meaning and is for styling only.

### Block vs inline elements?
Block elements start on a new line and take the full width (`<div>`, `<p>`); inline elements flow within text (`<span>`, `<a>`). This is really their default CSS `display`.

### `<button>` vs `<a>`?
Buttons **perform actions**; links **navigate** to a URL. Using the right one gives correct keyboard behaviour and screen-reader announcements.

### `async` vs `defer` on scripts?
Both download in parallel. `async` runs as soon as it arrives (order not guaranteed); `defer` runs after HTML parsing, in order. Use `defer` for app code. → [Head, Scripts & SEO](/notes/html/head-scripts-seo)

### Why is `alt` text important?
It describes images for screen-reader users and when images fail to load. Use `alt=""` for decorative images so they're skipped. → [Links, Media & Tables](/notes/html/links-media-tables)

### How do you make an accessible form?
A `<label>` for every input, the correct `type`, `fieldset`/`legend` for groups, clear error messages linked with `aria-describedby`, and keyboard support. → [Forms](/notes/html/forms)

### `disabled` vs `readonly`?
Both prevent editing, but `disabled` fields are **not submitted** and not focusable; `readonly` fields are submitted.

### What is ARIA and when should you use it?
Attributes that add accessibility information (roles, states, labels). The first rule: **use native HTML first**; ARIA adds meaning but no behaviour. → [Accessibility & ARIA](/notes/html/accessibility-and-aria)

### What are the WCAG principles?
**POUR**: Perceivable, Operable, Understandable, Robust. Most teams target level **AA** (e.g. 4.5:1 text contrast).

### How do responsive images work?
`srcset` + `sizes` let the browser pick the right resolution; `<picture>` + `<source>` provide modern formats or different crops.

### What helps SEO in HTML?
Unique `<title>` and meta description, one `<h1>` with logical headings, descriptive links and alt text, canonical URLs and structured data (JSON-LD).

## Quick recap

- Semantic elements; doctype; button vs link.
- `defer` vs `async`; alt text; labelled forms.
- ARIA only when needed; POUR / WCAG AA; responsive images; SEO basics.
