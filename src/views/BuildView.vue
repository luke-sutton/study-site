<script setup lang="ts">
// "Build an App": one guide page listing everything a complete web app needs, in the order to add it,
// with links into the notes. Content lives in content/build-a-web-app.md.
import { computed } from 'vue'
import { buildGuide } from '@/lib/content'
import { renderNote } from '@/lib/markdown'
import MarkdownBody from '@/components/MarkdownBody.vue'

const rendered = computed(() => renderNote(buildGuide.body))
// The contents list only needs the stage headings, not every sub-heading
const stages = computed(() => rendered.value.toc.filter((h) => h.depth === 2))
</script>

<template>
  <main class="page project-page build-page">
    <h1 class="note-title">{{ buildGuide.title }}</h1>
    <div class="note-body-wrap">
      <MarkdownBody :html="rendered.html" />
      <nav v-if="stages.length > 2" class="toc" aria-label="On this page">
        <div class="toc-title">On this page</div>
        <a v-for="h in stages" :key="h.id" :href="`#${h.id}`" :class="`toc-${h.depth}`">{{ h.text }}</a>
      </nav>
    </div>
  </main>
</template>
