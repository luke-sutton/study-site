<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { theme, toggleTheme } from './lib/theme'

const sections = [
  { to: '/notes', label: 'Notes' },
  { to: '/quiz', label: 'Quiz' },
  { to: '/flashcards', label: 'Flashcards' },
  { to: '/challenges', label: 'Challenges' },
  { to: '/build', label: 'Build an App' },
]

// Phone dropdown: shows the current section, closes on navigation, outside tap or Escape
const route = useRoute()
const current = computed(() => sections.find((s) => route.path === s.to || route.path.startsWith(`${s.to}/`)))
const menuOpen = ref(false)
const menuEl = ref<HTMLElement | null>(null)
const menuButton = ref<HTMLButtonElement | null>(null)

watch(() => route.fullPath, () => (menuOpen.value = false))

function onDocumentClick(e: MouseEvent) {
  if (menuOpen.value && !menuEl.value?.contains(e.target as Node)) menuOpen.value = false
}
function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && menuOpen.value) {
    menuOpen.value = false
    menuButton.value?.focus()
  }
}
onMounted(() => {
  document.addEventListener('click', onDocumentClick)
  document.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick)
  document.removeEventListener('keydown', onKeydown)
})
</script>

<template>
  <header class="site-header">
    <div class="header-inner">
      <RouterLink to="/" class="brand">
        <img src="/favicon.svg" alt="" width="28" height="28" />
        <span>Dev Study</span>
      </RouterLink>
      <nav class="main-nav" aria-label="Main">
        <RouterLink v-for="item in sections" :key="item.to" :to="item.to" class="nav-link">{{ item.label }}</RouterLink>
      </nav>
      <nav ref="menuEl" class="mobile-nav" aria-label="Main">
        <button
          ref="menuButton"
          type="button"
          class="mobile-nav-toggle"
          aria-controls="mobile-nav-list"
          :aria-expanded="menuOpen"
          @click="menuOpen = !menuOpen"
        >
          <span>{{ current?.label ?? 'Menu' }}</span>
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
            <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
        <ul v-show="menuOpen" id="mobile-nav-list" class="mobile-nav-list">
          <li v-for="item in sections" :key="item.to">
            <RouterLink :to="item.to" class="mobile-nav-link" :aria-current="current?.to === item.to ? 'page' : undefined">
              {{ item.label }}
            </RouterLink>
          </li>
        </ul>
      </nav>
      <button
        class="theme-toggle"
        type="button"
        :aria-label="`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`"
        :title="`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`"
        @click="toggleTheme"
      >
        <svg v-if="theme === 'dark'" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2" />
          <path
            d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          />
        </svg>
        <svg v-else viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" />
        </svg>
      </button>
    </div>
  </header>
  <RouterView />
</template>
