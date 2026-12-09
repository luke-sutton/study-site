# Selectors, the Cascade & Specificity

> **Remember:** When rules conflict, the browser decides the winner by: **origin & `!important` → cascade layers → specificity → source order** (later wins).

## Anatomy of a rule

```css
/* selector    { property: value; } */
.card h2       { color: rebeccapurple; margin-block: 0 1rem; }
```

Three ways to add CSS: an external stylesheet (`<link rel="stylesheet">` — best), a `<style>` block, or an inline `style=""` attribute (avoid).

## Selectors

| Selector | Matches |
|---|---|
| `*` | Everything |
| `p` | Every `<p>` (type selector) |
| `.card` | Elements with class `card` |
| `#hero` | The element with id `hero` |
| `[type="email"]` | Attribute equals |
| `[href^="https"]`, `[href$=".pdf"]`, `[class*="btn"]` | Starts with / ends with / contains |
| `a, button` | Either (selector list) |

### Combinators

| Combinator | Example | Matches |
|---|---|---|
| Descendant (space) | `nav a` | Any `a` inside `nav` |
| Child `>` | `ul > li` | `li` directly inside `ul` |
| Next sibling `+` | `h2 + p` | The `p` immediately after an `h2` |
| Subsequent siblings `~` | `h2 ~ p` | Every `p` after an `h2` with the same parent |

### Pseudo-classes (state or position)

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

### Pseudo-elements (part of an element)

```css
.required::after { content: " *"; color: red; }
p::first-line { font-weight: bold; }
input::placeholder { color: grey; }
::selection { background: yellow; }
li::marker { color: hotpink; }
```

Single colon = pseudo-class (`:hover`); double colon = pseudo-element (`::before`).

## Specificity

Think of it as three numbers **(IDs, classes, elements)** compared left to right:

| Selector | Specificity |
|---|---|
| `p` | (0, 0, 1) |
| `.card` | (0, 1, 0) |
| `.card p` | (0, 1, 1) |
| `nav a:hover` | (0, 1, 2) |
| `#main .card p` | (1, 1, 1) |
| `style="..."` | beats all selectors |
| `!important` | beats normal declarations |

- Classes, attributes and pseudo-classes all count as the middle number.
- Elements and pseudo-elements count as the last number.
- `*` and `:where()` add nothing. `:is()`, `:not()` and `:has()` take the specificity of their most specific argument.
- One ID beats **any** number of classes.

> **Tip:** Keep specificity low and flat (mostly single classes). Avoid IDs for styling and avoid `!important` except for utility classes — they make overrides painful.

## Source order

If specificity ties, **the rule that comes later wins**.

## Inheritance

Some properties are **inherited** by children (mostly text-related): `color`, `font-*`, `line-height`, `text-align`, `visibility`, `cursor`. Most layout properties are **not** (`margin`, `padding`, `border`, `width`, `background`).

```css
.child { color: inherit; border: inherit; }   /* force inheritance */
.reset { all: unset; }                        /* wipe everything */
```

Keywords: `inherit`, `initial` (spec default), `unset` (inherit if inheritable, else initial), `revert` (browser default).

## Cascade layers

`@layer` lets you control which groups of styles win, **regardless of specificity**:

```css
@layer reset, base, components, utilities;   /* later layers win */

@layer components { .btn { padding: 1rem; } }
@layer utilities  { .p-0 { padding: 0; } }   /* wins even with equal specificity */
```

Unlayered styles beat all layered styles.

## Quick recap

- Cascade: importance → layers → specificity → order.
- Specificity: inline > ID > class/attribute/pseudo-class > element.
- Text properties inherit; box properties don't.
- Use `:focus-visible`, `:has()`, `:is()`/`:where()`; keep specificity low.
