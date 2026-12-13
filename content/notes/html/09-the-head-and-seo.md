# The Head & SEO

> **Remember:** The `<head>` tells browsers, search engines and social sites **about** the page: its title, description, icons and preview image. Good SEO starts with good HTML: a unique title, one `<h1>`, real links, alt text and fast pages.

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

| Tag | Purpose |
|---|---|
| `<title>` | Shown in the tab, bookmarks and search results |
| `meta description` | Often used as the search result snippet |
| `link rel="canonical"` | The preferred URL when content appears at several URLs |
| Open Graph / Twitter tags | Title, description and image for link previews in social apps and chat |
| Icons, manifest, theme colour | Tab icon, home-screen icon, browser UI colour |

## SEO basics

Search engines read your HTML. Help them:

- A unique, descriptive `<title>` (≈ 50–60 characters) and `meta description` (≈ 150–160) per page.
- One `<h1>` and a logical heading outline.
- **Descriptive link text** and `alt` text.
- Real links (`<a href>`) so crawlers can follow them.
- `<link rel="canonical">` when the same content lives at several URLs.
- `robots.txt` (what crawlers may visit) and `sitemap.xml` (what exists).
- `<meta name="robots" content="noindex">` to keep a page out of results (see below).
- **Structured data** (JSON-LD with schema.org) for rich results:

```html
<script type="application/ld+json">
{ "@context": "https://schema.org", "@type": "Product", "name": "Trail Runner 2", "offers": { "@type": "Offer", "price": "89.99", "priceCurrency": "GBP" } }
</script>
```

- Fast, mobile-friendly, HTTPS pages rank better (Core Web Vitals).

### Keeping a page out of search results

Put this in the `<head>` of a page that shouldn't appear in search results, such as a thank-you page, a search results page or a test copy of the site:

```html
<meta name="robots" content="noindex" />
```

Crawlers may still visit the page, but they leave it out of results. This is different from `robots.txt`, which stops crawlers **visiting** URLs. Don't block a `noindex` page in `robots.txt` too: the crawler would never fetch it, so it would never see the `noindex`.

## Quick recap

- Head: charset, viewport, title, description, canonical, Open Graph, icons.
- Unique title and description per page.
- One `<h1>`, logical headings, real `<a href>` links, descriptive text and `alt`.
- `robots.txt`, `sitemap.xml`, `noindex`, JSON-LD structured data.
- Fast, mobile-friendly HTTPS pages rank better.
