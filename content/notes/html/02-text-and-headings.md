# Text & Headings

> **Remember:** Headings (`<h1>`–`<h6>`) form the page's outline: one `<h1>`, no skipped levels. Paragraphs go in `<p>`. Choose elements for **meaning** (`<strong>`, `<em>`, `<code>`), not for how they look; CSS handles the look.

## Paragraphs and whitespace

```html
<p>A paragraph of text.</p>
<p>Extra    spaces and
line breaks in the source    collapse into single spaces.</p>
```

Browsers collapse runs of whitespace. For a new paragraph use a new `<p>`; for a meaningful line break (an address, a poem) use `<br>`.

## Headings

```html
<h1>Recipes</h1>
  <h2>Breakfast</h2>
    <h3>Pancakes</h3>
  <h2>Dinner</h2>
```

- Use **one `<h1>`** per page for the main topic.
- **Don't skip levels** (h2 → h4). Screen-reader users navigate by headings like a table of contents.
- Pick heading levels by **structure**, not size — change size with CSS.

## Text-level semantics

| Element | Meaning |
|---|---|
| `<strong>` | Strong **importance** (bold by default) |
| `<em>` | **Stress** emphasis (italic by default) |
| `<b>` / `<i>` | Stylistic offset without extra importance (keywords, foreign words) |
| `<mark>` | Highlighted / relevant text |
| `<code>`, `<pre>`, `<kbd>` | Code, preformatted text, keyboard input |
| `<abbr title="…">` | Abbreviation |
| `<blockquote>`, `<q>`, `<cite>` | Quotations and sources |
| `<small>` | Side comments, fine print |
| `<del>`, `<ins>` | Removed / inserted text |
| `<br>` | A line break that matters (poems, addresses) — not for spacing |

## Block vs inline

| Block elements | Inline elements |
|---|---|
| Start on a new line, take full width | Sit inside a line of text |
| `<div>`, `<p>`, `<h1>`–`<h6>`, `<ul>`, `<section>`, `<form>` | `<span>`, `<a>`, `<strong>`, `<em>`, `<code>`, `<img>` |

(This is really the default **CSS `display`** value — CSS can change it.)

### The browser fixes invalid nesting

A `<p>` can only contain inline content. If you put a block such as a `<div>` inside one, the browser doesn't show an error: it quietly **closes the paragraph before the `<div>`** and leaves you with a different structure from the one you wrote.

```html
<!-- You write -->
<p>One<div>Two</div>Three</p>

<!-- The browser builds -->
<p>One</p><div>Two</div>Three<p></p>
```

That's two `<p>` elements, and `Three` isn't in a paragraph at all, so CSS such as `p { … }` won't style it as you expect. Use a `<div>` as the outer box when it needs to hold blocks, and check the **Elements** panel in DevTools to see what the browser actually built.

## Character entities

Some characters must be escaped in HTML text:

| Write | To show |
|---|---|
| `&lt;` | `<` |
| `&gt;` | `>` |
| `&amp;` | `&` |
| `&quot;` | `"` |
| `&nbsp;` | non-breaking space |
| `&copy;` | © |

## Quick recap

- One `<h1>`; headings in order; choose levels by structure, size with CSS.
- `<p>` for paragraphs; whitespace collapses; `<br>` only for meaningful breaks.
- `<strong>`/`<em>` carry meaning; `<b>`/`<i>` are stylistic.
- Block elements stack; inline elements flow in text.
- A `<div>` inside a `<p>` makes the browser close the paragraph early.
- Escape `<`, `>` and `&` as `&lt;`, `&gt;`, `&amp;`.
