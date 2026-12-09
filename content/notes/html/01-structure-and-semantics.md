# Document Structure & Semantic HTML

> **Remember:** HTML describes **what content is**, not how it looks. Use the **right element for the job** and you get accessibility, SEO and keyboard support for free.

## Anatomy of an element

```html
<a href="/about" class="nav-link">About us</a>
<!-- ^tag ^attribute="value"       ^content  ^closing tag -->

<img src="logo.png" alt="Company logo" />   <!-- void element: no content, no closing tag -->
```

- **Elements** are made of tags, attributes and content.
- **Void elements** have no closing tag: `<img>`, `<br>`, `<hr>`, `<input>`, `<meta>`, `<link>`.
- **Attributes** add information: `id` (unique on the page), `class` (reusable), `data-*` (custom data), `hidden`, `title`, `lang`.
- HTML is **forgiving** — browsers fix mistakes silently, so validate with the W3C validator or your editor.

## The document skeleton

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Page title</title>
  <link rel="stylesheet" href="/styles.css" />
  <script src="/app.js" defer></script>
</head>
<body>
  <header>
    <nav>...</nav>
  </header>
  <main>
    <article>
      <h1>Main heading</h1>
      <section>...</section>
    </article>
    <aside>...</aside>
  </main>
  <footer>...</footer>
</body>
</html>
```

| Part | Why it matters |
|---|---|
| `<!DOCTYPE html>` | Puts the browser in **standards mode** (without it: "quirks mode") |
| `lang="en"` | Screen readers pick the right pronunciation; helps translation and SEO |
| `<meta charset="utf-8">` | Correct characters (emoji, accents) |
| `<meta name="viewport">` | Makes the page responsive on phones |
| `<head>` | Metadata — not displayed |
| `<body>` | Everything the user sees |

## Semantic layout elements

| Element | Use for |
|---|---|
| `<header>` | Introductory content for the page or a section (logo, title, nav) |
| `<nav>` | **Major** navigation blocks |
| `<main>` | The page's main, unique content — **only one** visible per page |
| `<article>` | Self-contained content that makes sense alone (post, product card, comment) |
| `<section>` | A thematic group of content, normally with a heading |
| `<aside>` | Related but secondary content (sidebar, callout) |
| `<footer>` | Closing content for the page or a section (copyright, links) |
| `<figure>` + `<figcaption>` | An image/diagram/code sample with a caption |
| `<address>` | Contact details |
| `<time datetime="2025-01-15">` | Machine-readable dates |

> **Tip:** `<div>` and `<span>` mean nothing. Use them only as styling hooks when no semantic element fits.

### `<article>` vs `<section>` vs `<div>`

- Could it be syndicated or make sense on its own? → `<article>`
- Is it a themed chunk of a bigger thing, with a heading? → `<section>`
- Just need a box for layout? → `<div>`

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

## Block vs inline

| Block elements | Inline elements |
|---|---|
| Start on a new line, take full width | Sit inside a line of text |
| `<div>`, `<p>`, `<h1>`–`<h6>`, `<ul>`, `<section>`, `<form>` | `<span>`, `<a>`, `<strong>`, `<em>`, `<code>`, `<img>` |

(This is really the default **CSS `display`** value — CSS can change it.)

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

## Global attributes worth knowing

```html
<div id="cart" class="panel open" data-user-id="42" hidden></div>
<p contenteditable="true">Edit me</p>
<button title="Save (Ctrl+S)" tabindex="0">Save</button>
<span lang="fr">bonjour</span>
```

`data-*` attributes are readable in JavaScript via `element.dataset.userId`.

## Quick recap

- Doctype + `lang` + charset + viewport in every page.
- Semantic layout: `header`, `nav`, `main`, `article`, `section`, `aside`, `footer`.
- One `h1`; don't skip heading levels.
- `strong`/`em` carry meaning; `b`/`i` are stylistic.
