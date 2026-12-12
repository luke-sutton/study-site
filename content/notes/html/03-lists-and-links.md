# Lists & Links

> **Remember:** Use `<ul>` when order doesn't matter, `<ol>` when it does and `<dl>` for term/definition pairs. **Links go places, buttons do things.** Write link text that makes sense on its own.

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

## Quick recap

- `ul` / `ol` / `dl`; navigation menus are lists inside `<nav>`.
- `href` can be relative, absolute, `#id`, `mailto:` or `tel:`.
- `target="_blank"` with `rel="noopener noreferrer"`.
- Descriptive link text, never "click here".
- Links navigate; buttons act.
