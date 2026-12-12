# Computed & Watchers

> **Remember:** Use `computed` for values **derived** from other state: they're cached and recalculate only when their inputs change. Use `watch` / `watchEffect` for **side effects** when state changes, such as fetching data or saving to `localStorage`.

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

## Which one?

| Need | Use |
|---|---|
| A value calculated from state (totals, filtered lists, labels) | `computed` |
| Do something when state changes (fetch, save, log) | `watch` |
| A side effect that should track whatever it reads automatically | `watchEffect` |

> **Tip:** If you're writing a `watch` that only sets another ref, it should probably be a `computed`.

## Quick recap

- `computed` derives and caches; keep it free of side effects.
- `watch(source, callback)` runs on change; `immediate` and `deep` options.
- `watchEffect` tracks dependencies automatically.
