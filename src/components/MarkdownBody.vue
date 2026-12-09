<script setup lang="ts">
// Renders note/project HTML and adds behaviour to it:
// - internal links ("/notes/...", "/projects/...") navigate without a full reload
// - code tabs: picking a language switches every tab group on the page and is remembered
import { nextTick, ref, watch } from 'vue'
import { useRouter } from 'vue-router'

const props = defineProps<{ html: string }>()
const router = useRouter()
const el = ref<HTMLElement | null>(null)
const preferredLang = ref(localStorage.getItem('code-lang') ?? '')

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
  localStorage.setItem('code-lang', tab.dataset.lang)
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
