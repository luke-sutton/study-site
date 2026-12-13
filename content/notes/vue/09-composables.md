# Composables

> **Remember:** A **composable** is a function (named `useSomething`) that uses Vue's reactivity and lifecycle APIs to package **reusable stateful logic**, such as fetching data, tracking the mouse or reading `localStorage`. It's the Composition API's answer to sharing code between components.

## Writing a composable

A **composable** is a function that uses the Composition API to package reusable stateful logic. Name them `useSomething`.

```ts
// useMouse.ts
export function useMouse() {
  const x = ref(0), y = ref(0)
  const update = (e: MouseEvent) => { x.value = e.pageX; y.value = e.pageY }
  onMounted(() => window.addEventListener('mousemove', update))
  onUnmounted(() => window.removeEventListener('mousemove', update))
  return { x, y }
}

// In a component
const { x, y } = useMouse()
```

Composables replace Vue 2 **mixins**, which had unclear origins and naming collisions.

## Options API vs Composition API

```ts
// Options API
export default {
  data() { return { count: 0 } },
  computed: { double() { return this.count * 2 } },
  methods: { inc() { this.count++ } },
  mounted() { console.log('ready') },
}
```

| | Options API | Composition API |
|---|---|---|
| Organised by | Option type (data, methods…) | Logical concern |
| Reuse | Mixins | Composables |
| TypeScript | OK | Excellent |
| `this` | Yes | No |

Both are supported in Vue 3. `<script setup>` is the recommended Composition API syntax.

## Quick recap

- Composables are `useX()` functions that return refs and functions.
- Each component calling one gets its own state (unless state is defined outside the function).
- Use the Composition API with `<script setup>` for new code; the Options API still works.
