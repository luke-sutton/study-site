# Getting Started

> **Remember:** CSS (Cascading Style Sheets) controls how HTML **looks**. A rule is a **selector** plus **declarations** (`property: value;`). Put your CSS in an external stylesheet linked from the `<head>`, and use DevTools to see which rules apply.

## What CSS does

HTML says what content **is**; CSS says how it **looks**: colours, fonts, spacing, layout and animation. One stylesheet can style every page of a site, so changing the design means changing one file.

## Anatomy of a rule

```css
/* selector    { property: value; } */
.card h2       { color: rebeccapurple; margin-block: 0 1rem; }
```

- The **selector** (`.card h2`) picks which elements to style.
- Each **declaration** is a `property: value` pair ending in `;`.
- Comments are written `/* like this */`.

## Adding CSS to a page

```html
<!-- 1. External stylesheet (best: cached and shared between pages) -->
<link rel="stylesheet" href="/styles.css" />

<!-- 2. A <style> block in the <head> (fine for small demos) -->
<style>
  body { font-family: system-ui, sans-serif; }
</style>

<!-- 3. Inline style attribute (avoid: hard to override and reuse) -->
<p style="color: red">Warning</p>
```

## Your first stylesheet

```html
<!-- index.html -->
<link rel="stylesheet" href="styles.css" />
<h1>Welcome</h1>
<p class="intro">This page has <a href="#">a link</a>.</p>
```

```css
/* styles.css */
body {
  font-family: system-ui, sans-serif;
  max-width: 40rem;
  margin: 2rem auto;
  line-height: 1.6;
}
h1 { color: #6a4cf5; }
.intro { font-size: 1.25rem; }
a:hover { text-decoration: none; }
```

## Browser default styles

Browsers add their own styles: headings are bold and big, links are blue and underlined, `body` has an 8px margin. Your CSS overrides them. Many projects start with a small **reset** to make defaults consistent:

```css
*, *::before, *::after { box-sizing: border-box; }
body { margin: 0; }
img { max-width: 100%; display: block; }
```

## Using DevTools

Right-click an element → **Inspect**. The **Styles** pane shows every rule that applies, with overridden declarations struck through. You can edit values live, toggle declarations and see the box model diagram. It's the fastest way to learn and debug CSS.

## When CSS doesn't work

- A typo in a property or value makes the browser **silently ignore** that declaration (DevTools shows it with a warning icon).
- A missing `;` breaks the **next** declaration.
- Another rule may be winning: see [The Cascade & Specificity](/notes/css/the-cascade-and-specificity).

## Quick recap

- CSS controls appearance; a rule = selector + `{ property: value; }`.
- Prefer an external stylesheet; avoid inline styles.
- Browsers have default styles; a small reset makes them consistent.
- DevTools' Styles pane shows which rules win and lets you experiment.
