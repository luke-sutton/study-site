# The Cascade & Specificity

> **Remember:** When rules conflict, the browser decides the winner by: **origin & `!important` → cascade layers → specificity → source order** (later wins). Some properties, mostly text ones, are **inherited** by children.

## The cascade in order

1. **Origin and importance**: browser defaults < your styles < your `!important` styles.
2. **Cascade layers** (`@layer`): later layers win.
3. **Specificity**: the more specific selector wins.
4. **Source order**: if everything else ties, the later rule wins.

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

### Inherited values lose to direct rules

Specificity only compares rules that **target the element itself**. An inherited value has no specificity at all, so **any** rule that matches the element beats it, however weak its selector.

```css
#main { color: red; }   /* targets the div */
p     { color: blue; }  /* targets the p */
```

```html
<div id="main"><p>Hello</p></div>
```

The paragraph is **blue**. `#main` is far more specific, but it only sets the `<div>`'s colour; the `<p>` would only inherit red if no rule set its colour directly. This is often why "my ID selector isn't working": a rule for the child itself (sometimes the browser's own styles, as with link colours) wins.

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
- Specificity: inline > ID > class/attribute/pseudo-class > element; compare (IDs, classes, elements).
- `:where()` adds zero specificity; `:is()`/`:not()`/`:has()` take their argument's.
- Text properties inherit; box properties don't; `inherit`/`initial`/`unset`/`revert`.
- Any rule that targets an element beats a value it inherits, whatever the specificity.
- Keep specificity low; avoid `!important`.
