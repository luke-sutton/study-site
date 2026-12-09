# How Browsers Work

> **Remember:** The browser turns HTML and CSS into pixels through the **critical rendering path**: DOM + CSSOM → render tree → layout → paint → composite. JavaScript runs on the **same main thread**, so long scripts freeze the page.

## The critical rendering path

1. **Parse HTML → DOM.** The Document Object Model is a tree of nodes.
2. **Parse CSS → CSSOM.** The CSS Object Model holds every style rule.
3. **Render tree.** Combine the two, keeping only visible nodes (`display: none` is dropped).
4. **Layout** (also called *reflow*). Work out each box's size and position.
5. **Paint.** Fill in pixels: text, colours, borders, shadows, images.
6. **Composite.** Draw the painted layers in the right order (often on the GPU).

```text
HTML ──► DOM ──┐
               ├──► Render tree ──► Layout ──► Paint ──► Composite ──► 🖥️
CSS ──► CSSOM ─┘
```

## What blocks rendering?

| Resource | Effect |
|---|---|
| CSS in `<head>` | **Render-blocking** — nothing paints until it arrives (avoids a flash of unstyled content) |
| `<script>` with no attribute | **Parser-blocking** — HTML parsing stops while it downloads and runs |
| `<script defer>` / `type="module"` | Downloads in parallel, runs after parsing |
| `<script async>` | Downloads in parallel, runs as soon as it arrives |
| Images | Don't block rendering (but can cause layout shift without dimensions) |
| Web fonts | Can hide text until loaded — use `font-display: swap` |

## Page lifecycle events

| Event | Fires when |
|---|---|
| `DOMContentLoaded` | HTML is fully parsed and deferred scripts have run (images may still be loading) |
| `load` | Everything — images, stylesheets, iframes — has loaded |
| `visibilitychange` | The tab is hidden or shown |
| `pagehide` / `beforeunload` | The user is leaving |

## The main thread

Parsing, style, layout, paint and **all your JavaScript** share one main thread. A task longer than **50 ms** is a **long task** — the page can't respond to clicks or typing until it finishes (bad **INP**).

Ways to keep it free:

- Break work into chunks (`await` between chunks, `scheduler.yield()`, `requestIdleCallback`).
- Move heavy computation to a **Web Worker** (separate thread, no DOM access).
- Use `requestAnimationFrame` for visual updates — runs just before the next paint.

## Reflow and repaint

- **Reflow / layout** — geometry changed (`width`, `font-size`, adding elements). Expensive; can affect the whole page.
- **Repaint** — appearance changed without geometry (`color`, `background`).
- **Composite only** — `transform` and `opacity` changes. Cheapest.

### Layout thrashing

Reading layout (`offsetHeight`, `getBoundingClientRect()`) right after writing styles forces the browser to recalculate layout immediately. Doing it in a loop is very slow:

```js
// ❌ read/write/read/write — forces layout every iteration
for (const el of items) el.style.width = box.offsetWidth + 'px'

// ✅ read once, then write
const w = box.offsetWidth
for (const el of items) el.style.width = w + 'px'
```

## Browser engines

| Engine | Browsers |
|---|---|
| **Blink** | Chrome, Edge, Opera, Brave |
| **WebKit** | Safari (and every browser on iOS) |
| **Gecko** | Firefox |

JavaScript engines: **V8** (Chrome, Node.js), **JavaScriptCore** (Safari), **SpiderMonkey** (Firefox). Check support for newer features on caniuse.com or MDN.

## Browser security model

- **Same-origin policy** — scripts can only read responses from their own origin unless the other origin allows it (CORS).
- **Sandboxing** — each site runs in a restricted process (*site isolation*), so one tab can't read another's memory.
- **Mixed content** — HTTPS pages block insecure (HTTP) scripts and warn on other HTTP resources.

## Storage the browser gives you

| | Lifetime | Approx. size | Sent to server? | Access |
|---|---|---|---|---|
| Cookies | Configurable | 4 KB each | **Yes**, every request | JS (unless `HttpOnly`) and server |
| `localStorage` | Until cleared | ~5 MB | No | JS, synchronous, strings only |
| `sessionStorage` | Until the tab closes | ~5 MB | No | JS |
| IndexedDB | Until cleared | Large | No | JS, asynchronous, structured data |
| Cache Storage | Until cleared | Large | No | Service workers |

## DevTools essentials

| Panel | Use it to |
|---|---|
| **Elements** | Inspect and edit the live DOM and CSS |
| **Console** | Run JS, see errors and logs |
| **Network** | See every request: status, headers, timing, size; throttle to "Slow 4G" |
| **Performance** | Record and find long tasks, layout and paint costs |
| **Application** | Inspect cookies, storage, service workers |
| **Lighthouse** | Audit performance, accessibility, SEO and best practices |

## Quick recap

- DOM + CSSOM → render tree → layout → paint → composite.
- CSS is render-blocking; plain scripts are parser-blocking; use `defer`.
- One main thread: avoid tasks over 50 ms; use Web Workers for heavy work.
- Animate `transform`/`opacity`; avoid layout thrashing.
- Blink, WebKit, Gecko; same-origin policy and site isolation.
