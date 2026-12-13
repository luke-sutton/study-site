# Web Performance

> **Remember:** Measure first, then **load less**, **load smarter** and **render smarter**. Google's **Core Web Vitals** (LCP, INP, CLS) measure what users feel.

## Measuring

- **Lighthouse** (in DevTools) audits a page and suggests fixes.
- **DevTools Network** tab with throttling ("Slow 4G") shows what a phone on a poor connection sees.
- **DevTools Performance** tab finds long tasks and layout work.
- **Real user monitoring** (e.g. the `web-vitals` library) measures real visitors, which matters more than your fast laptop.

## Core Web Vitals

| Metric | Measures | Good |
|---|---|---|
| **LCP** — Largest Contentful Paint | Loading: when the main content appears | ≤ 2.5 s |
| **INP** — Interaction to Next Paint | Responsiveness to input | ≤ 200 ms |
| **CLS** — Cumulative Layout Shift | Visual stability (things jumping) | ≤ 0.1 |

## Performance techniques

**Load less**

- Minify and compress (gzip / **Brotli**).
- Code-split and lazy-load routes and components.
- Tree-shake unused code.
- Modern image formats (**WebP**, **AVIF**), responsive images (`srcset`), `loading="lazy"`.

**Load smarter**

- Cache aggressively with fingerprinted filenames (`app.3f9a.js` + `max-age=1y, immutable`).
- Use a **CDN**.
- `<link rel="preload">` critical assets, `preconnect` to third-party origins.
- `defer` scripts; inline critical CSS.

**Render smarter**

- Set `width`/`height` (or `aspect-ratio`) on images to prevent CLS.
- Avoid long JS tasks (> 50 ms) — break them up.
- Virtualise long lists; debounce expensive handlers.
- Avoid **layout thrashing** (reading layout then writing styles in a loop).

### Don't lazy-load the LCP image

`loading="lazy"` tells the browser to wait until an image is near the viewport before fetching it, and to find that out it has to lay the page out first. That's great for images further down, but it **delays** images that are visible straight away. If the lazy image is the page's largest element (usually the **hero image**), LCP gets slower.

```html
<!-- Hero: load straight away, and give it priority -->
<img src="hero.avif" alt="…" width="1200" height="600" fetchpriority="high" />

<!-- Further down the page: lazy is fine -->
<img src="gallery-1.avif" alt="…" width="400" height="300" loading="lazy" />
```

For an LCP image that's set in CSS or found late, add `<link rel="preload" as="image" href="hero.avif">` in the `<head>`.

## Workers

- **Service Worker** — a script that sits between the page and the network: offline support, caching, push notifications (the core of a **PWA**).
- **Web Worker** — run heavy JS off the main thread.

## Quick recap

- Measure with Lighthouse, throttled DevTools and real-user data.
- Core Web Vitals: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1.
- Ship less JS, compress, cache with fingerprints, lazy-load (but never the LCP hero image), use a CDN.
- Size images to avoid layout shift; keep the main thread free.
