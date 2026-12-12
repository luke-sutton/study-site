# Scripts & the DOM

> **Remember:** Load your JavaScript with `<script defer>` (or `type="module"`) so it doesn't block the page. The browser turns HTML into the **DOM**, a tree of objects that JavaScript reads and changes. CSS is render-blocking on purpose.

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

## HTML in the browser: the DOM

The browser parses HTML into the **DOM** (Document Object Model) — a tree of objects that JavaScript can read and change. "View source" shows the original HTML; DevTools' Elements panel shows the **current DOM**.

```html
<button id="greet">Say hello</button>
<p id="output"></p>
<script type="module">
  const output = document.querySelector('#output')
  document.querySelector('#greet').addEventListener('click', () => {
    output.textContent = 'Hello!'      // textContent, not innerHTML, for plain text
  })
</script>
```

More in [The DOM & Events](/notes/javascript/dom-and-events) and [How Browsers Work](/notes/web-fundamentals/how-browsers-work).

## Quick recap

- No attribute = blocks parsing; `defer` = run in order after parsing; `async` = run when ready.
- `type="module"` is deferred by default.
- `preconnect`, `preload`, `prefetch` start important downloads early.
- The DOM is the live tree JavaScript works with; DevTools shows it.
