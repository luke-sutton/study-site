# Page Layout & Semantic Elements

> **Remember:** HTML describes **what content is**, not how it looks. Use landmark elements (`<header>`, `<nav>`, `<main>`, `<footer>`) and `<article>`/`<section>` for structure. You get accessibility, SEO and keyboard support for free. Use `<div>` only when nothing else fits.

## Why semantics matter

- **Screen readers** let users jump between landmarks and headings.
- **Search engines** understand which part is the main content.
- **Developers** can read the structure at a glance.
- **Browsers** give elements built-in behaviour (a `<button>` is focusable and works with the keyboard).

## A typical page layout

```html
<body>
  <header>
    <a href="/">ShoeShop</a>
    <nav aria-label="Main">
      <ul>
        <li><a href="/men">Men</a></li>
        <li><a href="/women">Women</a></li>
      </ul>
    </nav>
  </header>
  <main>
    <article>
      <h1>Beginner running shoes</h1>
      <section>
        <h2>What to look for</h2>
        <p>…</p>
      </section>
    </article>
    <aside>Related guides…</aside>
  </main>
  <footer>© 2025 ShoeShop</footer>
</body>
```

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

## Global attributes worth knowing

```html
<div id="cart" class="panel open" data-user-id="42" hidden></div>
<p contenteditable="true">Edit me</p>
<button title="Save (Ctrl+S)" tabindex="0">Save</button>
<span lang="fr">bonjour</span>
```

`data-*` attributes are readable in JavaScript via `element.dataset.userId`.

### Ids must be unique

An `id` must appear **once** per page; a `class` can be shared by any number of elements. The browser won't complain about a repeated `id`, but things quietly break:

- `document.getElementById('total')` returns only the **first** match.
- `<label for="…">`, `#fragment` links and `aria-describedby` point at the first match only.

```html
<span id="total">£10</span>
<span id="total">£25</span>
<script>
  document.getElementById('total').textContent // "£10"
</script>
```

Use a `class` (or a `data-*` attribute) when several elements need the same hook.

## Quick recap

- Landmarks: `header`, `nav`, `main` (one), `aside`, `footer`.
- `article` stands alone; `section` is a themed part with a heading; `div` is just a box.
- `figure`/`figcaption`, `time datetime`, `address` add meaning.
- Global attributes: `id`, `class`, `data-*` (read via `dataset`), `hidden`, `lang`, `title`.
- An `id` must be unique; `getElementById` returns only the first match.
