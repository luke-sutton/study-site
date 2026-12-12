# Selectors

> **Remember:** Selectors choose which elements a rule styles: by **type** (`p`), **class** (`.card`), **id** (`#hero`), **attribute** (`[type="email"]`), **relationship** (`nav a`, `ul > li`) or **state** (`:hover`, `:focus-visible`). Prefer simple class selectors.

## Basic selectors

| Selector | Matches |
|---|---|
| `*` | Everything |
| `p` | Every `<p>` (type selector) |
| `.card` | Elements with class `card` |
| `#hero` | The element with id `hero` |
| `[type="email"]` | Attribute equals |
| `[href^="https"]`, `[href$=".pdf"]`, `[class*="btn"]` | Starts with / ends with / contains |
| `a, button` | Either (selector list) |

## Combinators

| Combinator | Example | Matches |
|---|---|---|
| Descendant (space) | `nav a` | Any `a` inside `nav` |
| Child `>` | `ul > li` | `li` directly inside `ul` |
| Next sibling `+` | `h2 + p` | The `p` immediately after an `h2` |
| Subsequent siblings `~` | `h2 ~ p` | Every `p` after an `h2` with the same parent |

## Pseudo-classes (state or position)

```css
a:hover, a:focus-visible { text-decoration: underline; }
li:first-child, li:last-child, li:nth-child(2n) { }   /* 2n = even, 2n+1 = odd */
p:not(.intro) { }
input:checked, input:disabled, input:invalid, input:required { }
.card:has(img) { }        /* parent selector: cards that contain an image */
:is(h1, h2, h3) a { }     /* shorthand for a selector list */
:where(ul, ol) { }        /* same as :is but zero specificity */
```

`:focus-visible` shows focus styles for keyboard users but not mouse clicks.

## Pseudo-elements (part of an element)

```css
.required::after { content: " *"; color: red; }
p::first-line { font-weight: bold; }
input::placeholder { color: grey; }
::selection { background: yellow; }
li::marker { color: hotpink; }
```

Single colon = pseudo-class (`:hover`); double colon = pseudo-element (`::before`).

## Choosing selectors well

- Style with **classes**: `.btn`, `.card-title`. They're reusable and easy to override.
- Avoid styling with **ids**: they're too specific (see the next page).
- Avoid long chains like `body main .content ul li a`: they're fragile and slow to override.

## Quick recap

- Type, class, id, attribute and selector lists (`a, button`).
- Combinators: descendant (space), child `>`, next sibling `+`, later siblings `~`.
- Pseudo-classes for state and position: `:hover`, `:focus-visible`, `:nth-child()`, `:not()`, `:has()`.
- Pseudo-elements for parts: `::before`, `::after`, `::placeholder`, `::marker`.
- Mostly single classes; avoid ids and long chains.
