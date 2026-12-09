# Reactivity: ref, reactive, computed & watch

> **Remember:** Use `ref()` for state, `computed()` for values **derived** from state, and `watch()` for **side effects** when state changes.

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

## `computed`

Derived values that are **cached** and only recalculated when their dependencies change.

```ts
const firstName = ref('Ann')
const lastName = ref('Lee')
const fullName = computed(() => `${firstName.value} ${lastName.value}`)

// Writable computed (less common)
const full = computed({
  get: () => `${firstName.value} ${lastName.value}`,
  set: (v) => { [firstName.value, lastName.value] = v.split(' ') },
})
```

| | `computed` | method |
|---|---|---|
| Cached? | Yes, until dependencies change | No, runs on every render |
| Side effects? | Should have **none** | Can |

## `watch` and `watchEffect`

```ts
// Watch a specific source
watch(searchTerm, async (newVal, oldVal) => {
  results.value = await search(newVal)
})

// Watch multiple sources or a getter
watch([page, () => filters.sort], ([p, sort]) => load(p, sort))

// Options
watch(user, saveDraft, { deep: true, immediate: true })

// Runs immediately and tracks whatever it reads automatically
watchEffect(() => {
  document.title = `${unread.value} unread`
})
```

| | `watch` | `watchEffect` |
|---|---|---|
| Sources | Explicit | Automatic (whatever it reads) |
| Runs immediately | No (unless `immediate: true`) | Yes |
| Old value available | Yes | No |

> **Tip:** If you're tempted to use a watcher to set another ref, you probably want a `computed` instead.

## Other reactivity helpers

| Helper | Purpose |
|---|---|
| `toRef(obj, 'key')` / `toRefs(obj)` | Turn reactive properties into refs (safe destructuring) |
| `readonly(obj)` | Read-only proxy |
| `shallowRef` / `shallowReactive` | Only track the top level (performance) |
| `isRef`, `unref` | Check / unwrap |
| `nextTick()` | Wait until the DOM has updated |

## Quick recap

- `ref` for everything (`.value` in script), `reactive` for objects if you prefer.
- `computed` = cached derived state, no side effects.
- `watch` = side effects on change.
- Don't destructure `reactive` without `toRefs`.
