# Lists, Links, Images, Media & Tables

> **Remember:** **Links go places, buttons do things.** Every meaningful image needs `alt` text. Tables are for **tabular data**, never page layout.

## Lists

```html
<ul>                       <!-- unordered: order doesn't matter -->
  <li>Milk</li>
  <li>Eggs</li>
</ul>

<ol start="3" reversed>    <!-- ordered: steps, rankings -->
  <li>Preheat oven</li>
</ol>

<dl>                       <!-- description list: term/definition pairs -->
  <dt>HTML</dt>
  <dd>HyperText Markup Language</dd>
</dl>
```

Navigation menus are usually a `<ul>` inside a `<nav>`.

## Links

```html
<a href="/about">Relative link</a>
<a href="https://example.com">Absolute link</a>
<a href="#pricing">Jump to the element with id="pricing"</a>
<a href="mailto:hi@example.com">Email us</a>
<a href="tel:+441234567890">Call us</a>
<a href="/report.pdf" download>Download the report</a>
<a href="https://other.site" target="_blank" rel="noopener noreferrer">Opens in a new tab</a>
```

- `target="_blank"` opens a new tab. Modern browsers imply `rel="noopener"`, but adding it is a good habit — it stops the new page accessing `window.opener`.
- Use **descriptive link text** ("Read the pricing guide"), not "click here" — screen-reader users often list all links out of context.
- `rel="nofollow"` / `rel="sponsored"` tell search engines not to pass ranking credit.

### Link or button?

| Use `<a href>` when… | Use `<button>` when… |
|---|---|
| It navigates to a URL | It performs an action (submit, open menu, delete) |
| Users might want to open it in a new tab | It changes something on the current page |

A `<div onclick>` is neither focusable nor keyboard-operable without lots of extra work. Use the real element.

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
- Autoplay only works when `muted`: `<video autoplay muted loop playsinline>`.

## iframes

```html
<iframe src="https://www.youtube.com/embed/xyz" title="Product demo video"
        loading="lazy" allowfullscreen sandbox="allow-scripts allow-same-origin"></iframe>
```

Give every iframe a `title`. `sandbox` restricts what embedded content can do.

## Tables

```html
<table>
  <caption>Quarterly sales</caption>
  <thead>
    <tr>
      <th scope="col">Region</th>
      <th scope="col">Q1</th>
      <th scope="col">Q2</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">North</th>
      <td>£12k</td>
      <td>£15k</td>
    </tr>
    <tr>
      <th scope="row">South</th>
      <td colspan="2">No data</td>
    </tr>
  </tbody>
  <tfoot>...</tfoot>
</table>
```

- `<th>` for headers, `<td>` for data. `scope="col"` / `scope="row"` tell screen readers what each header labels.
- `<caption>` is the table's title.
- `colspan` / `rowspan` merge cells.
- **Never use tables for layout** — use CSS Grid/Flexbox.

## Quick recap

- `ul` / `ol` / `dl` lists; nav menus are lists.
- Links navigate; buttons act. Descriptive link text.
- Always `alt` (empty for decorative), set `width`/`height`, lazy-load below the fold.
- `srcset`/`sizes` for resolution, `<picture>` for formats/art direction.
- Tables only for data: `caption`, `th` with `scope`.
