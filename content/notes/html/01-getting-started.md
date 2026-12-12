# Getting Started

> **Remember:** HTML (HyperText Markup Language) describes the **structure and meaning** of a page using **elements** written as tags. Every page starts with the same skeleton: `<!DOCTYPE html>`, `<html lang>`, a `<head>` with metadata and a `<body>` with the content.

## What HTML is

HTML is the first of the three languages of the web:

| Language | Job |
|---|---|
| **HTML** | What the content **is**: headings, paragraphs, links, images, forms |
| **CSS** | How it **looks** |
| **JavaScript** | How it **behaves** |

HTML isn't a programming language: it has no logic or loops. It **marks up** content so browsers, search engines and screen readers know what each part is.

## Your first page

1. Create a folder and a file called `index.html` in your editor (VS Code, WebStorm…).
2. Paste this in:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>My first page</title>
</head>
<body>
  <h1>Hello, web!</h1>
  <p>This is my first <strong>HTML</strong> page.</p>
  <a href="https://developer.mozilla.org">Learn more on MDN</a>
</body>
</html>
```

3. Open the file in a browser (double-click it, or use a live-reload extension). Edit, save and refresh to see changes.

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

### Boolean attributes

Some attributes are on/off switches: `required`, `disabled`, `checked`, `selected`, `hidden`, `multiple`, `defer`. Their **presence** turns them on, whatever value you give:

```html
<input required />                 <!-- required -->
<input disabled="false" />         <!-- still disabled! -->
<input />                          <!-- not disabled: leave the attribute out -->
```

To switch one off in JavaScript, remove the attribute (`el.removeAttribute('disabled')`) or set the property (`el.disabled = false`).

### Nesting

Elements go inside other elements, and must close in the reverse order they opened:

```html
<p>This is <strong>very <em>important</em></strong>.</p>   <!-- ✅ -->
<p>This is <strong>very <em>important</strong></em>.</p>   <!-- ❌ overlapping -->
```

The outer element is the **parent**, the inner ones are its **children**. This tree is what the browser turns into the DOM.

### Comments

```html
<!-- Comments aren't shown on the page, but anyone can read them with View Source -->
```

## The document skeleton

The skeleton from the example above, part by part:

| Part | Why it matters |
|---|---|
| `<!DOCTYPE html>` | Puts the browser in **standards mode** (without it: "quirks mode") |
| `lang="en"` | Screen readers pick the right pronunciation; helps translation and SEO |
| `<meta charset="utf-8">` | Correct characters (emoji, accents) |
| `<meta name="viewport">` | Makes the page responsive on phones |
| `<head>` | Metadata — not displayed |
| `<body>` | Everything the user sees |

## Tools

- **DevTools** (F12 → Elements) shows the page's live structure. Right-click anything → **Inspect**.
- **View Source** (Ctrl+U / Cmd+Option+U) shows the original HTML.
- The **W3C validator** (validator.w3.org) and your editor's warnings catch mistakes the browser would silently fix.
- **MDN Web Docs** is the best reference for every element and attribute.

## Quick recap

- HTML = structure and meaning; CSS = looks; JavaScript = behaviour.
- Elements = opening tag + attributes + content + closing tag; void elements have no closing tag.
- Boolean attributes (`required`, `disabled`, `checked`) are on whenever they're present.
- Nest elements properly; parent/child relationships form a tree.
- Every page: doctype, `<html lang>`, `<head>` (charset, viewport, title) and `<body>`.
- Inspect with DevTools; validate with the W3C validator; look things up on MDN.
