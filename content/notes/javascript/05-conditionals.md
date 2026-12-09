# Conditionals

> **Remember:** `if / else if / else` for most decisions, the **ternary** `? :` for choosing between two values, and `switch` (or an object lookup) when comparing one value against many options.

## if / else if / else

```js
const score = 72

if (score >= 90) {
  console.log('A')
} else if (score >= 70) {
  console.log('B')
} else {
  console.log('C')
}
```

Conditions are **truthy/falsy**, not strictly boolean:

```js
if (items.length) { }      // runs when the array isn't empty
if (!user) { }             // runs when user is null/undefined/falsy
```

## Combining conditions

```js
if (age >= 18 && hasTicket) { }     // AND
if (isAdmin || isOwner) { }         // OR
if (!(a && b)) { }                  // NOT
```

## Ternary operator

```js
const label = age >= 18 ? 'adult' : 'minor'
const price = isMember ? 8 : isStudent ? 9 : 12   // nesting gets hard to read — use if/else
```

## switch

```js
switch (day) {
  case 'Sat':
  case 'Sun':                 // fall-through: several cases share code
    console.log('Weekend')
    break
  case 'Mon':
    console.log('Back to work')
    break
  default:
    console.log('Weekday')
}
```

- `switch` uses **strict equality** (`===`).
- Forgetting `break` makes execution **fall through** to the next case.

## Object lookup instead of switch

```js
const icons = { success: '✅', error: '❌', warning: '⚠️' }
const icon = icons[status] ?? 'ℹ️'
```

## Guard clauses (early return)

Flatten nested `if`s by returning early:

```js
function ship(order) {
  if (!order) return 'No order'
  if (!order.paid) return 'Not paid'
  if (order.items.length === 0) return 'Empty'
  return 'Shipping!'
}
```

## Short-circuit conditionals

```js
isLoggedIn && renderDashboard()     // only runs if truthy
const name = input || 'Guest'       // fallback on falsy
const qty = input ?? 1              // fallback on null/undefined only
```

## Quick recap

- `if / else if / else`; conditions use truthiness.
- Ternary for picking between two values.
- `switch` uses `===` and needs `break`.
- Object lookups and guard clauses keep code flat.
