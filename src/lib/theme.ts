import { ref, watch } from 'vue'

export type Theme = 'dark' | 'light'

// Dark is the default; only an explicit "light" choice is remembered as light.
export const theme = ref<Theme>(localStorage.getItem('theme') === 'light' ? 'light' : 'dark')

watch(
  theme,
  (t) => {
    document.documentElement.dataset.theme = t
    localStorage.setItem('theme', t)
  },
  { immediate: true },
)

export function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
}
