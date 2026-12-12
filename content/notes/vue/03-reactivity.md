# Reactivity

> **Remember:** Reactive state is what makes Vue update the page. Use `ref()` for any value (read and write it with `.value` in script, but not in templates) and `reactive()` for objects. Vue tracks which state each piece of UI reads and re-renders only what depends on what changed.

## `ref`

Wraps any value in a reactive object. Read/write with `.value` in script; templates unwrap it automatically.

```ts
import { ref } from 'vue'

const count = ref(0)
count.value++            // in <script>

// in <template>: {{ count }} — no .value needed
```

## `reactive`

Makes an **object** deeply reactive. No `.value`, but some gotchas.

```ts
import { reactive } from 'vue'

const state = reactive({ user: { name: 'Ann' }, items: [] as string[] })
state.user.name = 'Bo'   // reactive
state.items.push('x')    // reactive
```

> **Gotcha:** Destructuring a `reactive` object **loses reactivity**: `const { user } = state` gives a plain snapshot of the reference. Use `toRefs(state)` if you need to destructure. You also can't reassign the whole object (`state = reactive({...})` breaks the link).

| | `ref` | `reactive` |
|---|---|---|
| Works with | Any value (primitives too) | Objects/arrays/Maps/Sets only |
| Access | `.value` (in script) | Direct |
| Replace whole value | ✅ `x.value = newObj` | ❌ |
| Destructure | Fine | Loses reactivity (use `toRefs`) |

> **Tip:** The Vue docs recommend `ref()` as the primary way to declare state.

## How it works (simplified)

Vue 3 uses JavaScript **Proxies**. When an effect (rendering, a computed, a watcher) **reads** a reactive property, Vue **tracks** that dependency. When the property is **written**, Vue **triggers** every effect that depends on it.

Updates are **batched**: change state several times in one tick and the DOM updates once. Use `await nextTick()` to wait for the DOM update.

## Other reactivity helpers

| Helper | Purpose |
|---|---|
| `toRef(obj, 'key')` / `toRefs(obj)` | Turn reactive properties into refs (safe destructuring) |
| `readonly(obj)` | Read-only proxy |
| `shallowRef` / `shallowReactive` | Only track the top level (performance) |
| `isRef`, `unref` | Check / unwrap |
| `nextTick()` | Wait until the DOM has updated |

## Quick recap

- `ref()` for anything; `.value` in script, automatically unwrapped in templates.
- `reactive()` for objects; don't destructure it (use `toRefs`).
- Vue uses Proxies to track reads and trigger updates on writes.
- `shallowRef`, `readonly`, `toRef`/`toRefs`, `nextTick` for special cases.
