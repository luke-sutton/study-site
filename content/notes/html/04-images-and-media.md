# Images & Media

> **Remember:** Every meaningful image needs `alt` text (empty `alt=""` for decorative ones). Set `width` and `height` to avoid layout shift, lazy-load images below the fold, and use `srcset` or `<picture>` to serve the right file. Give video captions.

## Images

```html
<img src="cat.jpg" alt="Ginger cat asleep on a laptop" width="800" height="600" loading="lazy" />
<img src="divider.svg" alt="" />   <!-- decorative: empty alt so screen readers skip it -->
```

- **`alt`** describes the image's purpose. Empty `alt=""` for decorative images. Never leave `alt` out.
- **`width` / `height`** let the browser reserve space before the image loads → no layout shift (CLS).
- **`loading="lazy"`** defers off-screen images.
- **`decoding="async"`** lets the browser decode off the main thread.

### Responsive images

```html
<!-- Same image, different sizes: the browser picks the best file -->
<img
  src="hero-800.jpg"
  srcset="hero-400.jpg 400w, hero-800.jpg 800w, hero-1600.jpg 1600w"
  sizes="(max-width: 600px) 100vw, 50vw"
  alt="Mountain at sunrise" />

<!-- Different formats or crops: <picture> -->
<picture>
  <source srcset="hero.avif" type="image/avif" />
  <source srcset="hero.webp" type="image/webp" />
  <source media="(max-width: 600px)" srcset="hero-square.jpg" />
  <img src="hero.jpg" alt="Mountain at sunrise" />
</picture>
```

| Need | Use |
|---|---|
| Same picture at different resolutions | `srcset` + `sizes` |
| Modern formats with a fallback | `<picture>` + `<source type>` |
| Different crop for small screens ("art direction") | `<picture>` + `<source media>` |

Image formats: **AVIF/WebP** (modern, small), **JPEG** (photos), **PNG** (transparency, sharp edges), **SVG** (vector icons/logos — scales perfectly), **GIF** (avoid; use video).

## Audio & video

```html
<video controls width="640" poster="thumb.jpg" preload="metadata">
  <source src="intro.webm" type="video/webm" />
  <source src="intro.mp4" type="video/mp4" />
  <track kind="captions" src="intro.en.vtt" srclang="en" label="English" default />
  Your browser doesn't support video.
</video>

<audio controls src="podcast.mp3"></audio>
```

- Provide **captions** (`<track>`) for accessibility.

### Autoplaying video

Browsers block video that starts playing **with sound**, so `autoplay` only works when the video is also `muted`. On iPhones, add `playsinline` too, or the video tries to open full screen instead of playing in the page.

```html
<video autoplay muted loop playsinline src="hero.mp4"></video>
```

Use autoplay for silent background clips only, and give longer videos `controls` so people can pause them.

## iframes

```html
<iframe src="https://www.youtube.com/embed/xyz" title="Product demo video"
        loading="lazy" allowfullscreen sandbox="allow-scripts allow-same-origin"></iframe>
```

Give every iframe a `title`. `sandbox` restricts what embedded content can do.

## Quick recap

- Always `alt` (empty for decorative); set `width`/`height`; `loading="lazy"` below the fold.
- `srcset`/`sizes` for resolutions; `<picture>` for formats and art direction.
- AVIF/WebP for photos, SVG for icons and logos.
- `<video>` with several `<source>`s and `<track>` captions; autoplay needs `muted`.
- Every iframe needs a `title`; `sandbox` limits it.
