<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { projects, levelNames, type Project } from '@/lib/content'
import { renderNote } from '@/lib/markdown'
import MarkdownBody from '@/components/MarkdownBody.vue'

const route = useRoute()
const slug = computed(() => (route.params.slug as string) || '')
const project = computed(() => projects.find((p) => p.slug === slug.value))
const rendered = computed(() => (project.value ? renderNote(project.value.body) : null))

const index = computed(() => (project.value ? projects.indexOf(project.value) : -1))
const prev = computed(() => (index.value > 0 ? projects[index.value - 1] : undefined))
const next = computed(() => (index.value >= 0 ? projects[index.value + 1] : undefined))

// Projects grouped by level for the overview page
const groups = computed(() =>
  ([1, 2, 3, 4] as Project['level'][])
    .map((level) => ({ level, name: levelNames[level], items: projects.filter((p) => p.level === level) }))
    .filter((g) => g.items.length),
)
const levelBlurb: Record<Project['level'], string> = {
  1: 'Small, front-end projects. Practise HTML, CSS, JavaScript and working with APIs.',
  2: 'Your first back ends, databases, frameworks and tests.',
  3: 'Full-stack apps with authentication, real-time features and payments.',
  4: 'Production-style systems: multiple services, messaging, CI/CD and monitoring.',
}
const pad = (n: number) => String(n).padStart(2, '0')
</script>

<template>
  <!-- A single project -->
  <div v-if="project && rendered" class="page project-page">
    <div class="crumbs"><RouterLink to="/projects">Projects</RouterLink> /</div>
    <h1 class="note-title project-title" :class="`lvl-${project.level}`">{{ project.title }}</h1>
    <div class="project-meta">
      <span class="level-pill" :class="`lvl-${project.level}`">{{ levelNames[project.level] }}</span>
      <span v-if="project.time" class="muted small">⏱ {{ project.time }}</span>
      <span v-for="s in project.stack" :key="s" class="tag">{{ s }}</span>
    </div>
    <div class="note-body-wrap">
      <MarkdownBody :html="rendered.html" />
      <nav v-if="rendered.toc.length > 2" class="toc" aria-label="On this page">
        <div class="toc-title">On this page</div>
        <a v-for="h in rendered.toc" :key="h.id" :href="`#${h.id}`" :class="`toc-${h.depth}`">{{ h.text }}</a>
      </nav>
    </div>
    <div class="pager">
      <RouterLink v-if="prev" :to="`/projects/${prev.slug}`" class="pager-link">
        <span class="muted small">← Easier</span>{{ prev.title }}
      </RouterLink>
      <span v-else></span>
      <RouterLink v-if="next" :to="`/projects/${next.slug}`" class="pager-link next">
        <span class="muted small">Harder →</span>{{ next.title }}
      </RouterLink>
    </div>
  </div>

  <!-- All projects -->
  <main v-else class="page projects">
    <section class="hero">
      <h1>Projects</h1>
      <p class="lead">
        Build things to make the notes stick. Projects get harder as you go down the page; each one breaks the work into
        steps, links to the notes you'll need, and ends with stretch goals and interview talking points.
      </p>
    </section>

    <section v-for="g in groups" :key="g.level" class="project-group">
      <div class="project-group-head">
        <h2><span class="level-pill" :class="`lvl-${g.level}`">{{ g.name }}</span></h2>
        <p class="muted small">{{ levelBlurb[g.level] }}</p>
      </div>
      <div class="topic-grid">
        <RouterLink
          v-for="p in g.items"
          :key="p.slug"
          :to="`/projects/${p.slug}`"
          class="topic-card link project-card"
          :class="`lvl-${p.level}`"
        >
          <div class="project-card-top">
            <span class="topic-badge">{{ pad(p.order) }}</span>
            <span v-if="p.time" class="muted small">⏱ {{ p.time }}</span>
          </div>
          <h2>{{ p.title }}</h2>
          <p>{{ p.summary }}</p>
          <div class="project-stack">
            <span v-for="s in p.stack" :key="s" class="tag">{{ s }}</span>
          </div>
        </RouterLink>
      </div>
    </section>
  </main>
</template>
