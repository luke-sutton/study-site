<script lang="ts">
import { ref } from 'vue'
// The code-tab language last picked, shared by every page during this visit (not saved: resets on reload)
const preferredLang = ref('')
</script>

<script setup lang="ts">
// Renders note/guide HTML and adds behaviour to it:
// - internal links ("/notes/...", "/build") navigate without a full reload
// - code tabs: picking a language switches every tab group on the page, and on later pages this visit
import { nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'

const props = defineProps<{ html: string }>()
const router = useRouter()
const el = ref<HTMLElement | null>(null)

function applyCodeLang(lang: string) {
  el.value?.querySelectorAll<HTMLElement>('.code-tabs').forEach((group) => {
    if (!group.querySelector(`.code-tab[data-lang="${lang}"]`)) return
    group.querySelectorAll('.code-tab').forEach((t) => t.classList.toggle('active', (t as HTMLElement).dataset.lang === lang))
    group.querySelectorAll('pre.code').forEach((p) => p.classList.toggle('active', (p as HTMLElement).dataset.lang === lang))
  })
}

function onClick(e: MouseEvent) {
  const link = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="/"]')
  if (link && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
    e.preventDefault()
    router.push(link.getAttribute('href')!)
    return
  }
  const tab = (e.target as HTMLElement).closest<HTMLElement>('.code-tab')
  if (!tab?.dataset.lang) return
  preferredLang.value = tab.dataset.lang
  applyCodeLang(tab.dataset.lang)
}

watch(
  () => props.html,
  () => nextTick(() => preferredLang.value && applyCodeLang(preferredLang.value)),
  { immediate: true },
)
</script>

<template>
  <div ref="el" class="prose" v-html="html" @click="onClick"></div>
</template>
