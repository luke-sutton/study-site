# The Head, Scripts, SEO & Modern Elements

> **Remember:** The `<head>` tells browsers, search engines and social sites **about** the page. Script loading attributes decide whether JavaScript **blocks** the page from appearing.

## Common `<head>` contents

```html
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Running Shoes for Beginners | ShoeShop</title>
  <meta name="description" content="Compare 12 beginner-friendly running shoes..." />
  <link rel="canonical" href="https://shoeshop.com/guides/beginner-running-shoes" />

  <!-- Social previews (Open Graph / Twitter cards) -->
  <meta property="og:title" content="Running Shoes for Beginners" />
  <meta property="og:image" content="https://shoeshop.com/og/beginners.jpg" />
  <meta name="twitter:card" content="summary_large_image" />

  <!-- Icons & theme -->
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <link rel="manifest" href="/manifest.webmanifest" />
  <meta name="theme-color" content="#0f1117" />

  <!-- Performance hints -->
  <link rel="preconnect" href="https://fonts.example.com" />
  <link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin />

  <link rel="stylesheet" href="/styles.css" />
  <script src="/app.js" defer></script>
</head>
```

## Loading scripts

| Attribute | Downloads | Runs | Keeps order? | Use for |
|---|---|---|---|---|
| none | **Blocks** HTML parsing | Immediately | Yes | Rarely — avoid in `<head>` |
| `async` | In parallel | As soon as it arrives (pauses parsing) | **No** | Independent scripts (analytics) |
| `defer` | In parallel | After HTML is parsed, before `DOMContentLoaded` | **Yes** | Your app scripts |
| `type="module"` | In parallel | Deferred by default | Yes | Modern ES modules |

> **Tip:** Put scripts in the `<head>` with `defer`. That starts downloading early without blocking rendering.

CSS in `<link rel="stylesheet">` is **render-blocking** by design — the browser won't paint until it has the styles (otherwise you'd see a flash of unstyled content).

## Resource hints

| Hint | Meaning |
|---|---|
| `preconnect` | Open the connection (DNS + TCP + TLS) to another origin early |
| `dns-prefetch` | Just resolve DNS early |
| `preload` | Fetch this resource now; it's needed for the current page (fonts, hero image) |
| `prefetch` | Low priority — likely needed for the **next** page |
| `modulepreload` | Preload an ES module and its dependencies |

## SEO basics

Search engines read your HTML. Help them:

- A unique, descriptive `<title>` (≈ 50–60 characters) and `meta description` (≈ 150–160) per page.
- One `<h1>` and a logical heading outline.
- **Descriptive link text** and `alt` text.
- Real links (`<a href>`) so crawlers can follow them.
- `<link rel="canonical">` when the same content lives at several URLs.
- `robots.txt` (what crawlers may visit) and `sitemap.xml` (what exists).
- `<meta name="robots" content="noindex">` to keep a page out of results.
- **Structured data** (JSON-LD with schema.org) for rich results:

```html
<script type="application/ld+json">
{ "@context": "https://schema.org", "@type": "Product", "name": "Trail Runner 2", "offers": { "@type": "Offer", "price": "89.99", "priceCurrency": "GBP" } }
</script>
```

- Fast, mobile-friendly, HTTPS pages rank better (Core Web Vitals).

## Modern native elements

### `<dialog>`

```html
<dialog id="confirm">
  <form method="dialog">
    <p>Delete this item?</p>
    <button value="cancel">Cancel</button>
    <button value="ok">Delete</button>
  </form>
</dialog>
<script>
  document.getElementById('confirm').showModal()   // modal: traps focus, Esc closes, adds ::backdrop
</script>
```

### `<details>` and `<summary>`

A disclosure widget with **no JavaScript**:

```html
<details>
  <summary>Shipping information</summary>
  <p>We ship within 2 working days.</p>
</details>
```

### Popover API

```html
<button popovertarget="tips">Show tips</button>
<div id="tips" popover>Light-dismiss popover — closes on Esc or outside click.</div>
```

### `<template>` and `<slot>`

`<template>` holds markup that isn't rendered until JavaScript clones it. Together with `<slot>`, it's used by **Web Components** (custom elements with a shadow DOM).

## HTML in the browser: the DOM

The browser parses HTML into the **DOM** (Document Object Model) — a tree of objects that JavaScript can read and change. "View source" shows the original HTML; DevTools' Elements panel shows the **current DOM**.

## Quick recap

- Head: charset, viewport, title, description, canonical, Open Graph, icons.
- Scripts: `defer` for app code, `async` for independent scripts; CSS is render-blocking.
- `preconnect`, `preload`, `prefetch` hints.
- SEO: titles, headings, real links, alt text, canonical, sitemap, structured data.
- Native `<dialog>`, `<details>`, `popover` replace lots of custom JavaScript.
